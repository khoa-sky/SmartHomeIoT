<#
.SYNOPSIS
  OPS-003: Compare a source PostgreSQL database with a restored target database.

.DESCRIPTION
  Compares row counts, duplicate-ID groups, all four stats counters, the persisted
  latest-telemetry JSON hash, full-table MD5 checksums (UTC-normalised timestamps),
  and the latest reading/log row. Exit code 0 = 100% match, 1 = mismatch/failure.

.EXAMPLE
  ./verify-postgres-backup-restore.ps1 -SourceDatabase smarthome_migration_test `
    -TargetDatabase smarthome_restore_test -HostName 127.0.0.1 -Port 55441 `
    -Username smarthome -Password $env:PGPASSWORD -OutputJson ./verify.json
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)][string]$SourceDatabase,
    [Parameter(Mandatory = $true)][string]$TargetDatabase,
    [string]$HostName = '127.0.0.1',
    [int]$Port = 5432,
    [string]$Username = 'smarthome',
    [string]$Password = $env:PGPASSWORD,
    [string]$PgBin = 'C:\Program Files\PostgreSQL\18\bin',
    [ValidateSet('Local', 'Docker', 'Compose')][string]$Mode = 'Local',
    [string]$DockerContainer = 'smarthome-plan-postgres-5433',
    [string]$ComposeFile = 'compose.postgres.yml',
    [string]$ComposeService = 'postgres',
    [string]$OutputJson
)

$ErrorActionPreference = 'Continue'
if (Get-Variable PSNativeCommandUseErrorActionPreference -ErrorAction SilentlyContinue) {
    $PSNativeCommandUseErrorActionPreference = $false
}

$sql = @'
SELECT json_build_object(
  'readingsRows', (SELECT count(*) FROM "Readings"),
  'logsRows', (SELECT count(*) FROM "Logs"),
  'duplicateReadingIdGroups', (SELECT count(*) FROM (SELECT "Id" FROM "Readings" GROUP BY "Id" HAVING count(*) > 1) d),
  'duplicateLogIdGroups', (SELECT count(*) FROM (SELECT "Id" FROM "Logs" GROUP BY "Id" HAVING count(*) > 1) d),
  'pump', (SELECT "TotalPumpRuns" FROM "State" WHERE "Id" = 1),
  'pir', (SELECT "TotalPirDetections" FROM "State" WHERE "Id" = 1),
  'rain', (SELECT "TotalRainEvents" FROM "State" WHERE "Id" = 1),
  'fire', (SELECT "TotalFireAlerts" FROM "State" WHERE "Id" = 1),
  'readingsChecksum', (SELECT md5(coalesce(string_agg(concat_ws('|', "Id",
      to_char("Timestamp" AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
      "Temp"::text, "Hum"::text, "Soil"::text, "Flame"::text,
      "FireAlert"::text, "Rain"::text, "PumpOn"::text), chr(10) ORDER BY "Id"), '')) FROM "Readings"),
  'logsChecksum', (SELECT md5(coalesce(string_agg(concat_ws('|', "Id",
      to_char("Timestamp" AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
      "Category", "Source", "Message"), chr(10) ORDER BY "Id"), '')) FROM "Logs"),
  'telemetryHash', (SELECT md5("LatestTelemetryJson"::text) FROM "State" WHERE "Id" = 1),
  'latestReading', (SELECT row_to_json(x)::text FROM (SELECT "Id", "Timestamp", "Temp", "Hum", "Soil", "Flame",
      "FireAlert", "Rain", "PumpOn" FROM "Readings" ORDER BY "Id" DESC LIMIT 1) x),
  'latestLog', (SELECT row_to_json(x)::text FROM (SELECT "Id", "Timestamp", "Category", "Source", "Message"
      FROM "Logs" ORDER BY "Id" DESC LIMIT 1) x)
);
'@

function Resolve-PgTool([string]$Name) {
    $candidate = Join-Path $PgBin ($Name + '.exe')
    if (Test-Path -LiteralPath $candidate) { return $candidate }
    $command = Get-Command $Name -ErrorAction SilentlyContinue
    if ($command) { return $command.Source }
    throw "Cannot find $Name. Set -PgBin to the PostgreSQL bin directory."
}

function Invoke-PsqlJson([string]$Database) {
    switch ($Mode) {
        'Local' {
            if ([string]::IsNullOrWhiteSpace($Password)) { throw 'Local mode needs -Password or PGPASSWORD.' }
            $psql = Resolve-PgTool 'psql'
            $previous = $env:PGPASSWORD
            try {
                $env:PGPASSWORD = $Password
                $output = $sql | & $psql -h $HostName -p $Port -U $Username -d $Database -t -A -v ON_ERROR_STOP=1 -f -
                if ($LASTEXITCODE -ne 0) { throw "psql failed for database '$Database' (exit $LASTEXITCODE)." }
            }
            finally {
                $env:PGPASSWORD = $previous
            }
        }
        'Docker' {
            $output = $sql | & docker exec -i -e "PGPASSWORD=$Password" $DockerContainer psql -U $Username -d $Database -t -A -v ON_ERROR_STOP=1 -f -
            if ($LASTEXITCODE -ne 0) { throw "psql inside container failed for database '$Database' (exit $LASTEXITCODE)." }
        }
        'Compose' {
            $output = $sql | & docker compose -f $ComposeFile exec -T -e "PGPASSWORD=$Password" $ComposeService psql -U $Username -d $Database -t -A -v ON_ERROR_STOP=1 -f -
            if ($LASTEXITCODE -ne 0) { throw "psql inside compose service failed for database '$Database' (exit $LASTEXITCODE)." }
        }
    }

    $text = ($output | Where-Object { $null -ne $_ -and $_.Trim().Length -gt 0 }) -join "`n"
    if ([string]::IsNullOrWhiteSpace($text)) { throw "No verification output for database '$Database'." }
    return ($text | ConvertFrom-Json)
}

try {
    $source = Invoke-PsqlJson $SourceDatabase
    $target = Invoke-PsqlJson $TargetDatabase

    $fields = @(
        'readingsRows', 'logsRows',
        'duplicateReadingIdGroups', 'duplicateLogIdGroups',
        'pump', 'pir', 'rain', 'fire',
        'readingsChecksum', 'logsChecksum', 'telemetryHash',
        'latestReading', 'latestLog'
    )

    $rows = @()
    $allMatch = $true
    foreach ($field in $fields) {
        $sourceValue = [string]$source.$field
        $targetValue = [string]$target.$field
        $match = $sourceValue -eq $targetValue
        if (-not $match) { $allMatch = $false }
        $rows += [pscustomobject]@{
            Field = $field
            Source = $sourceValue
            Target = $targetValue
            Match = $match
        }
    }

    $rows | Format-Table -AutoSize -Wrap | Out-String -Width 240 | Write-Host

    if ($OutputJson) {
        $payload = [pscustomobject]@{
            generatedAtUtc = [DateTime]::UtcNow.ToString('o')
            sourceDatabase = $SourceDatabase
            targetDatabase = $TargetDatabase
            mode = $Mode
            allMatch = $allMatch
            comparisons = $rows
        }
        $full = [System.IO.Path]::GetFullPath($OutputJson)
        New-Item -ItemType Directory -Force -Path (Split-Path -Parent $full) | Out-Null
        $payload | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath $full -Encoding UTF8
        Write-Host "[OPS-003] Verification JSON: $full"
    }

    if ($allMatch) {
        Write-Host "[OPS-003] VERIFY_OK: source and restored database match 100% ($($fields.Count) checks)."
        exit 0
    }

    Write-Host "[OPS-003] VERIFY_FAILED: at least one comparison differs."
    exit 1
}
catch {
    Write-Error "[OPS-003] VERIFY_FAILED: $($_.Exception.Message)"
    exit 1
}

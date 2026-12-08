<#
.SYNOPSIS
  OPS-003: Back up a PostgreSQL database with pg_dump (custom format) and write a SHA256 checksum.

.DESCRIPTION
  Supports three execution modes:
    Local   - uses pg_dump.exe from -PgBin (default C:\Program Files\PostgreSQL\18\bin)
    Docker  - runs pg_dump inside an existing container, then docker cp's the archive out
    Compose - runs pg_dump inside a docker compose service, then docker compose cp's the archive out

  The dump is validated with `pg_restore --list` before success is reported.

.EXAMPLE
  ./backup-postgres.ps1 -Database smarthome_migration_test -HostName 127.0.0.1 -Port 55441 `
    -Username smarthome -Password $env:PGPASSWORD -OutputDirectory ./backups

.EXAMPLE
  ./backup-postgres.ps1 -Database smarthome -Mode Compose -ComposeFile ../../compose.postgres.yml `
    -OutputDirectory ./backups -Password $env:POSTGRES_PASSWORD
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)][string]$Database,
    [string]$HostName = '127.0.0.1',
    [int]$Port = 5432,
    [string]$Username = 'smarthome',
    [string]$Password = $env:PGPASSWORD,
    [Parameter(Mandatory = $true)][string]$OutputDirectory,
    [string]$PgBin = 'C:\Program Files\PostgreSQL\18\bin',
    [ValidateSet('Local', 'Docker', 'Compose')][string]$Mode = 'Local',
    [string]$DockerContainer = 'smarthome-plan-postgres-5433',
    [string]$ComposeFile = 'compose.postgres.yml',
    [string]$ComposeService = 'postgres',
    [int]$CompressLevel = 9
)

# Ops scripts are often run through remoting/job hosts where native stderr becomes an
# ErrorRecord. Continue here and check every native exit code explicitly below.
$ErrorActionPreference = 'Continue'
# Keep native stderr (pg_dump/pg_restore verbose notices) from becoming terminating errors,
# while still checking every native exit code explicitly.
if (Get-Variable PSNativeCommandUseErrorActionPreference -ErrorAction SilentlyContinue) {
    $PSNativeCommandUseErrorActionPreference = $false
}

function Resolve-PgTool([string]$Name) {
    $candidate = Join-Path $PgBin ($Name + '.exe')
    if (Test-Path -LiteralPath $candidate) { return $candidate }
    $command = Get-Command $Name -ErrorAction SilentlyContinue
    if ($command) { return $command.Source }
    throw "Cannot find $Name. Set -PgBin to the PostgreSQL bin directory."
}

function Invoke-WithPassword([string]$PasswordValue, [scriptblock]$Action) {
    $previous = $env:PGPASSWORD
    try {
        $env:PGPASSWORD = $PasswordValue
        & $Action
    }
    finally {
        $env:PGPASSWORD = $previous
    }
}

function Invoke-Docker([string[]]$Arguments) {
    & docker @Arguments
    if ($LASTEXITCODE -ne 0) { throw "docker $($Arguments -join ' ') failed with exit code $LASTEXITCODE." }
}

function Invoke-Compose([string[]]$Arguments) {
    & docker compose -f $ComposeFile @Arguments
    if ($LASTEXITCODE -ne 0) { throw "docker compose $($Arguments -join ' ') failed with exit code $LASTEXITCODE." }
}

try {
    if ([string]::IsNullOrWhiteSpace($Database)) { throw 'Database is required.' }
    if ($Mode -eq 'Local' -and [string]::IsNullOrWhiteSpace($Password)) {
        throw 'Local mode needs -Password or PGPASSWORD. Use -Mode Docker/Compose to authenticate inside a container.'
    }

    $outputFull = [System.IO.Path]::GetFullPath($OutputDirectory)
    New-Item -ItemType Directory -Force -Path $outputFull | Out-Null

    $stamp = [DateTime]::UtcNow.ToString('yyyyMMddTHHmmssZ')
    $fileName = "$Database`_$stamp.dump"
    $outputPath = Join-Path $outputFull $fileName

    if (Test-Path -LiteralPath $outputPath) { throw "Refusing to overwrite existing dump: $outputPath" }

    Write-Host "[OPS-003] Mode=$Mode Database=$Database Target=$outputPath"

    switch ($Mode) {
        'Local' {
            $pgDump = Resolve-PgTool 'pg_dump'
            $pgRestore = Resolve-PgTool 'pg_restore'
            Invoke-WithPassword $Password {
                & $pgDump --format=custom --compress=$CompressLevel --no-owner --no-privileges `
                    --file=$outputPath --host=$HostName --port=$Port --username=$Username --dbname=$Database
            }
            if ($LASTEXITCODE -ne 0) { throw "pg_dump failed with exit code $LASTEXITCODE." }
            & $pgRestore --list $outputPath | Out-Null
            if ($LASTEXITCODE -ne 0) { throw "pg_restore --list rejected the dump (exit $LASTEXITCODE)." }
        }
        'Docker' {
            $running = (& docker inspect -f '{{.State.Running}}' $DockerContainer 2>$null)
            if ($LASTEXITCODE -ne 0 -or $running.Trim() -ne 'true') {
                throw "Docker container '$DockerContainer' is not running (or Docker is unavailable)."
            }
            $containerPath = "/tmp/$fileName"
            Invoke-Docker @('exec', '-e', "PGPASSWORD=$Password", $DockerContainer,
                'pg_dump', '--format=custom', "--compress=$CompressLevel", '--no-owner', '--no-privileges',
                '--username', $Username, '--dbname', $Database, '--file', $containerPath)
            try {
                Invoke-Docker @('exec', '-e', "PGPASSWORD=$Password", $DockerContainer,
                    'pg_restore', '--list', $containerPath)
                Invoke-Docker @('cp', "$DockerContainer`:$containerPath", $outputPath)
            }
            finally {
                & docker exec $DockerContainer rm -f $containerPath 2>$null | Out-Null
            }
        }
        'Compose' {
            $containerPath = "/tmp/$fileName"
            Invoke-Compose @('exec', '-T', '-e', "PGPASSWORD=$Password", $ComposeService,
                'pg_dump', '--format=custom', "--compress=$CompressLevel", '--no-owner', '--no-privileges',
                '--username', $Username, '--dbname', $Database, '--file', $containerPath)
            try {
                Invoke-Compose @('exec', '-T', '-e', "PGPASSWORD=$Password", $ComposeService,
                    'pg_restore', '--list', $containerPath)
                Invoke-Compose @('cp', "$ComposeService`:$containerPath", $outputPath)
            }
            finally {
                & docker compose -f $ComposeFile exec -T $ComposeService rm -f $containerPath 2>$null | Out-Null
            }
        }
    }

    if (-not (Test-Path -LiteralPath $outputPath)) { throw 'pg_dump did not produce the expected archive.' }
    $info = Get-Item -LiteralPath $outputPath
    if ($info.Length -le 0) { throw 'Backup archive is empty.' }

    $sha256 = [System.Security.Cryptography.SHA256]::Create()
    try {
        $fs = [System.IO.File]::OpenRead($outputPath)
        try {
            $hash = ([System.BitConverter]::ToString($sha256.ComputeHash($fs)) -replace '-', '').ToLowerInvariant()
        }
        finally {
            $fs.Dispose()
        }
    }
    finally {
        $sha256.Dispose()
    }
    $checksumPath = "$outputPath.sha256"
    [System.IO.File]::WriteAllText($checksumPath, "$hash  $fileName`n", [System.Text.UTF8Encoding]::new($false))

    Write-Host "[OPS-003] BACKUP_OK $outputPath"
    Write-Host "[OPS-003] SIZE_BYTES $($info.Length)"
    Write-Host "[OPS-003] SHA256 $hash"
    Write-Host "[OPS-003] CHECKSUM_FILE $checksumPath"
    exit 0
}
catch {
    Write-Error "[OPS-003] BACKUP_FAILED: $($_.Exception.Message)"
    exit 1
}

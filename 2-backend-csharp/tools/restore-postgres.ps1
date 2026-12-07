<#
.SYNOPSIS
  OPS-003: Restore a pg_dump custom-format archive into a PostgreSQL database.

.DESCRIPTION
  Safety defaults:
    * Verifies <archive>.sha256 when present.
    * Refuses to restore into a non-empty public schema unless -AllowNonEmpty is supplied.
    * Uses --exit-on-error so a partial restore fails loudly.

  Modes: Local (pg_restore.exe), Docker (existing container), Compose (docker compose service).

.EXAMPLE
  ./restore-postgres.ps1 -Database smarthome_restore_test -InputFile ./backups/smarthome_migration_test_20261204.dump `
    -HostName 127.0.0.1 -Port 55441 -Username smarthome -Password $env:PGPASSWORD
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)][string]$Database,
    [Parameter(Mandatory = $true)][string]$InputFile,
    [string]$HostName = '127.0.0.1',
    [int]$Port = 5432,
    [string]$Username = 'smarthome',
    [string]$Password = $env:PGPASSWORD,
    [string]$PgBin = 'C:\Program Files\PostgreSQL\18\bin',
    [ValidateSet('Local', 'Docker', 'Compose')][string]$Mode = 'Local',
    [string]$DockerContainer = 'smarthome-plan-postgres-5433',
    [string]$ComposeFile = 'compose.postgres.yml',
    [string]$ComposeService = 'postgres',
    [switch]$AllowNonEmpty,
    [switch]$SkipChecksum,
    [switch]$CleanBeforeRestore = $true
)

$ErrorActionPreference = 'Continue'
# Native stderr (pg_restore --clean notices) must not become a terminating PowerShell error.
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

function Assert-Checksum([string]$Path) {
    if ($SkipChecksum) { return }
    $checksumPath = "$Path.sha256"
    if (-not (Test-Path -LiteralPath $checksumPath)) {
        Write-Warning "No checksum file at $checksumPath; continuing without archive integrity proof."
        return
    }
    $expected = ((Get-Content -LiteralPath $checksumPath -TotalCount 1) -split '\s+')[0].ToLowerInvariant()
    $sha256 = [System.Security.Cryptography.SHA256]::Create()
    try {
        $fs = [System.IO.File]::OpenRead($Path)
        try {
            $actual = ([System.BitConverter]::ToString($sha256.ComputeHash($fs)) -replace '-', '').ToLowerInvariant()
        }
        finally {
            $fs.Dispose()
        }
    }
    finally {
        $sha256.Dispose()
    }
    if ($expected -ne $actual) {
        throw "SHA256 mismatch: expected $expected, actual $actual."
    }
    Write-Host "[OPS-003] SHA256 verified: $actual"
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
    $inputPath = [System.IO.Path]::GetFullPath($InputFile)
    if (-not (Test-Path -LiteralPath $inputPath)) { throw "Archive not found: $inputPath" }
    Assert-Checksum $inputPath

    Write-Host "[OPS-003] Mode=$Mode Database=$Database Archive=$inputPath"

    $publicTableCount = $null
    switch ($Mode) {
        'Local' {
            if ([string]::IsNullOrWhiteSpace($Password)) {
                throw 'Local mode needs -Password or PGPASSWORD.'
            }
            $psql = Resolve-PgTool 'psql'
            $pgRestore = Resolve-PgTool 'pg_restore'
            $publicTableCount = Invoke-WithPassword $Password {
                & $psql -h $HostName -p $Port -U $Username -d $Database -t -A -v ON_ERROR_STOP=1 `
                    -c "SELECT count(*) FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE';"
            }
            if ($LASTEXITCODE -ne 0) { throw "psql connectivity check failed with exit code $LASTEXITCODE." }

            if ([int]$publicTableCount -gt 0 -and -not $AllowNonEmpty) {
                throw "Target database '$Database' already has $publicTableCount public tables. Re-run with -AllowNonEmpty after confirming it is not production data."
            }

            $restoreArgs = @('--no-owner', '--no-privileges', '--exit-on-error')
            if ($CleanBeforeRestore) { $restoreArgs += @('--clean', '--if-exists') }
            $restoreArgs += @('--host', $HostName, '--port', $Port, '--username', $Username, '--dbname', $Database, $inputPath)

            Invoke-WithPassword $Password { & $pgRestore @restoreArgs }
            if ($LASTEXITCODE -ne 0) { throw "pg_restore failed with exit code $LASTEXITCODE." }
        }
        'Docker' {
            $running = (& docker inspect -f '{{.State.Running}}' $DockerContainer 2>$null)
            if ($LASTEXITCODE -ne 0 -or $running.Trim() -ne 'true') {
                throw "Docker container '$DockerContainer' is not running (or Docker is unavailable)."
            }
            $containerPath = "/tmp/restore-$([Guid]::NewGuid().ToString('N')).dump"
            Invoke-Docker @('cp', $inputPath, "$DockerContainer`:$containerPath")
            try {
                $countText = & docker exec -e "PGPASSWORD=$Password" $DockerContainer psql -U $Username -d $Database -t -A -v ON_ERROR_STOP=1 `
                    -c "SELECT count(*) FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE';"
                if ($LASTEXITCODE -ne 0) { throw 'psql connectivity check inside the container failed.' }
                if ([int]$countText -gt 0 -and -not $AllowNonEmpty) {
                    throw "Target database '$Database' already has $countText public tables. Re-run with -AllowNonEmpty only for an intentional overwrite."
                }

                $restoreArgs = @('exec', '-e', "PGPASSWORD=$Password", $DockerContainer,
                    'pg_restore', '--no-owner', '--no-privileges', '--exit-on-error')
                if ($CleanBeforeRestore) { $restoreArgs += @('--clean', '--if-exists') }
                $restoreArgs += @('-U', $Username, '-d', $Database, $containerPath)
                Invoke-Docker $restoreArgs
            }
            finally {
                & docker exec $DockerContainer rm -f $containerPath 2>$null | Out-Null
            }
        }
        'Compose' {
            $containerPath = "/tmp/restore-$([Guid]::NewGuid().ToString('N')).dump"
            Invoke-Compose @('cp', $inputPath, "$ComposeService`:$containerPath")
            try {
                $countText = & docker compose -f $ComposeFile exec -T -e "PGPASSWORD=$Password" $ComposeService psql -U $Username -d $Database -t -A -v ON_ERROR_STOP=1 `
                    -c "SELECT count(*) FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE';"
                if ($LASTEXITCODE -ne 0) { throw 'psql connectivity check inside the compose service failed.' }
                if ([int]$countText -gt 0 -and -not $AllowNonEmpty) {
                    throw "Target database '$Database' already has $countText public tables. Re-run with -AllowNonEmpty only for an intentional overwrite."
                }

                $restoreArgs = @('exec', '-T', '-e', "PGPASSWORD=$Password", $ComposeService,
                    'pg_restore', '--no-owner', '--no-privileges', '--exit-on-error')
                if ($CleanBeforeRestore) { $restoreArgs += @('--clean', '--if-exists') }
                $restoreArgs += @('-U', $Username, '-d', $Database, $containerPath)
                Invoke-Compose $restoreArgs
            }
            finally {
                & docker compose -f $ComposeFile exec -T $ComposeService rm -f $containerPath 2>$null | Out-Null
            }
        }
    }

    Write-Host "[OPS-003] RESTORE_OK Database=$Database Archive=$inputPath"
    exit 0
}
catch {
    Write-Error "[OPS-003] RESTORE_FAILED: $($_.Exception.Message)"
    exit 1
}

# OPS-003: PostgreSQL backup and restore

Scripts in this folder implement verified backup/restore for the SmartHome
PostgreSQL database:

| Script | Purpose |
| --- | --- |
| `backup-postgres.ps1` / `backup-postgres.sh` | `pg_dump` custom-format archive + SHA256 sidecar, validated with `pg_restore --list`. |
| `restore-postgres.ps1` / `restore-postgres.sh` | Checksum check, non-empty-target guard, `pg_restore --clean --if-exists --exit-on-error`. |
| `verify-postgres-backup-restore.ps1` | Compares source and restored DB: row counts, duplicate IDs, counters, full-table checksums, latest sample rows. |

Both backup and restore support three modes:

* **Local** - `pg_dump.exe` / `pg_restore.exe` / `psql.exe` from `-PgBin`
  (default `C:\Program Files\PostgreSQL\18\bin`).
* **Docker** - runs the tools inside an existing container (default
  `smarthome-plan-postgres-5433`), then `docker cp` / `docker exec`.
* **Compose** - runs the tools inside a `docker compose` service (default file
  `compose.postgres.yml`, service `postgres`), using `docker compose cp`.

Docker is **not installed on the verification host**, so Local mode was executed
end-to-end; Docker/Compose branches were reviewed but not executed here.

## Why custom format

`pg_dump --format=custom` is compressed, supports `pg_restore --clean --if-exists`,
and can be listed without restoring. Every archive gets `<archive>.sha256`, which
restore verifies before touching the target.

## Safety behavior

* Restore refuses a target whose `public` schema has tables unless
  `-AllowNonEmpty` (`ALLOW_NONEMPTY=1` in bash) is supplied.
* `--exit-on-error` prevents a silently partial restore.
* `--no-owner --no-privileges` keeps the archive portable between roles.
* `--clean --if-exists` drops objects contained in the archive only; it is safe
  for re-running an isolated restore test, not a substitute for production
  change control.
* No script starts the API, MQTT worker or any hosted service.
* `PGPASSWORD` is set only for the child process and restored afterwards.

## Examples (isolated local PostgreSQL 18)

```powershell
$env:PGPASSWORD = 'SmartHomeDevOnly2026'

# 1. Backup after DB-003 migration
2-backend-csharp/tools/backup-postgres.ps1 `
  -Database smarthome_migration_test -HostName 127.0.0.1 -Port 55441 `
  -Username smarthome -OutputDirectory 2-backend-csharp/evidence-backend-data/backups

# 2. Restore into the pre-created empty target
$dump = Get-ChildItem 2-backend-csharp/evidence-backend-data/backups/smarthome_migration_test_*.dump |
  Sort-Object LastWriteTime -Descending | Select-Object -First 1
2-backend-csharp/tools/restore-postgres.ps1 `
  -Database smarthome_restore_test -InputFile $dump.FullName `
  -HostName 127.0.0.1 -Port 55441 -Username smarthome

# 3. Prove the restore matches 100%
2-backend-csharp/tools/verify-postgres-backup-restore.ps1 `
  -SourceDatabase smarthome_migration_test -TargetDatabase smarthome_restore_test `
  -HostName 127.0.0.1 -Port 55441 -Username smarthome `
  -OutputJson 2-backend-csharp/evidence-backend-data/ops003-verify.json
```

Linux/macOS equivalent:

```bash
export PGPASSWORD='...'
MODE=local DATABASE=smarthome_migration_test OUT_DIR=./backups \
  ./backup-postgres.sh
MODE=local DATABASE=smarthome_restore_test INPUT_FILE=./backups/<file>.dump \
  ./restore-postgres.sh
```

Docker Compose mode (when Docker is available):

```powershell
2-backend-csharp/tools/backup-postgres.ps1 -Database smarthome -Mode Compose `
  -ComposeFile compose.postgres.yml -ComposeService postgres `
  -OutputDirectory ./backups -Password $env:POSTGRES_PASSWORD
```

## Verification details

`verify-postgres-backup-restore.ps1` compares 13 values and exits `0` only when all
match:

* `Readings` and `Logs` row counts.
* Duplicate reading/log ID groups (must be `0`).
* `State.TotalPumpRuns`, `TotalPirDetections`, `TotalRainEvents`, `TotalFireAlerts`.
* MD5 of the full readings table and full logs table, with timestamps normalized
  to UTC and microseconds (stable across session time zones).
* MD5 of `State.LatestTelemetryJson`.
* Latest reading and latest log row JSON.

## Limits

* Verified on synthetic DB-003 data only (7 readings, 6 logs, counters 7/12/3/2),
  PostgreSQL 18.6, Windows PowerShell 5.1, local mode.
* No Docker/Compose execution on this host; no production data, cloud bucket,
  encryption-at-rest, retention scheduling or PITR/WAL archiving is included.
* Archives contain data in pg_dump custom format; store them according to the
  project's data-handling rules and never commit them to Git.

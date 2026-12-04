# Backend Data Evidence Report (DB-003 / OPS-003)

## Scope
- Workspace: `C:/Users/Admin/orca/workspaces/SmartHomeIoT/backend-data`
- Branch/head at capture: `team/backend-data` @ `15d50d5f4274fcd0497fb644e0e6f0cdea297438`
- Evidence folder: `2-backend-csharp/evidence-backend-data/`
- This report finalizes evidence only. No source code was edited, no destructive DB command was rerun, and no git commit/push/merge was performed.

## Tool versions / environment
- OS: Microsoft Windows 11 Home Single Language 10.0.26300 (x64)
- PowerShell: 5.1.26100.9818
- .NET SDK: 10.0.402 (runtime 10.0.13)
- PostgreSQL client/server tools: `psql`/`pg_dump`/`pg_restore` 18.6
- PostgreSQL server: `PostgreSQL 18.6 on x86_64-windows, compiled by msvc-19.44.35229, 64-bit`
- Docker: not available on host (`docker` command not recognized; expected failure logged).

## DB-003 (Legacy JSON -> PostgreSQL migration)
- Tool: `SmartHome.LegacyMigration` v1.0.0 (`2-backend-csharp/SmartHome.LegacyMigration/`).
- Source fixture (synthetic): `2-backend-csharp/SmartHome.LegacyMigration/Fixtures/legacy-smarthome-store.synthetic.json` (4073 bytes, SHA256 `1d94115f45c875289d63fd3fa212a696d3a9ec3cb84a18c1eb203b9114cb8934`).
- Target (local): `Host=127.0.0.1;Port=55441;Database=smarthome_migration_test;Username=smarthome` (PostgreSQL 18.6).

### Dry-run (`db003-dry-run-report.json`, passed)
- Raw/valid/rejected/duplicate-removed: readings `16/7/8/1`, logs `14/6/5/3`.
- All source elements accounted for; no DB rows written (`dryRun=true`, target counts 0/0). Backup of source JSON created and SHA256-verified.

### Real migration run 1 (`db003-migration-run1-report.json`, passed)
- Imported: 7 readings + 6 logs (new), counters/state applied.
- Target counters matched source exactly: `pump=7, pir=12, rain=3, fire=2`.
- Checks passed: backup verified, no missing/mismatched readings/logs, no duplicate target IDs, row counts match ledger, transaction committed.
- Warning (expected): latest telemetry snapshot source = `derived-from-newest-valid-reading`.

### Re-run / idempotency (`db003-migration-rerun-report.json`, passed)
- Imported: 0 new readings/logs; `alreadyImportedReadings=7`, `alreadyImportedLogs=6`, state already applied.
- No missing/mismatched/duplicate rows; counters still match (`7/12/3/2`). Transaction committed.

### SQL verification (`logs/db003-sql-verification.log`)
- `readings=7, logs=6, duplicate_reading_id_groups=0, duplicate_log_id_groups=0, ledger_rows=14`.
- `SystemStates` singleton preserved counters (`7/12/3/2`) and latest telemetry JSON (latest reading 2026-12-03T08:10:00Z, pumpOn=true).
- Ledger contains 13 record mappings + 1 `state/counters` row for the same source fingerprint.

## OPS-003 (Backup / restore / verify)
- Scripts: `2-backend-csharp/tools/backup-postgres.ps1`, `restore-postgres.ps1`, `verify-postgres-backup-restore.ps1` (+ `.sh` equivalents).
- Source DB: `smarthome_migration_test` (local PG 18.6). Backup artifact: `evidence-backend-data/backups/smarthome_migration_test_20261204T134500Z.dump` (8666 bytes).
- Backup SHA256: `6ec12ef429f16706eef0ee68aea53c910c9e72ec1dce83bb46d47f4d6e7299be` (recorded in `.dump.sha256` and verified before restore).

### Backup (`logs/ops003-backup.log`)
- `pg_dump -Fc` completed (`BACKUP_OK`), checksum file written.

### Restore (`logs/ops003-restore.log`)
- Fresh target DB `smarthome_restore_test` created and restored from verified dump (`RESTORE_OK`). No production DB touched.

### Verify (`ops003-verify.json`, `logs/ops003-verify.log`)
- `allMatch=true` across 13 checks: row counts (7/6), duplicate ID groups (0/0), counters (`pump/pir/rain/fire = 7/12/3/2`), readings checksum, logs checksum, telemetry hash, latest reading row, latest log row.
- Result: `VERIFY_OK: source and restored database match 100% (13 checks).`

### Safety / negative checks
- Restore safety refusal (`logs/ops003-restore-safety-refusal.log`): restoring into non-empty `smarthome_restore_test` (5 public tables) was refused without `-AllowNonEmpty` (expected exit 1).
- Docker-unavailable proof (`logs/ops003-docker-unavailable.log`): `-Mode Docker` failed because `docker` is not installed (expected exit 1).

## Regression checks (final)
- `dotnet build SmartHome.Api/SmartHome.Api.csproj -c Debug`: **0 Warning(s), 0 Error(s)** (`logs/regression-build-final.log`; also `logs/baseline-build.log` passed 0/0).
- `dotnet test SmartHome.Api.Tests/SmartHome.Api.Tests.csproj -c Debug`: **Passed 38, Failed 0, Skipped 0, Total 38** (`logs/regression-api-tests.log`).
- `dotnet test SmartHome.Postgres.Tests/SmartHome.Postgres.Tests.csproj -c Debug`: **Passed 16, Failed 0, Skipped 0, Total 16** (`logs/regression-postgres-tests.log`).
- Note: `logs/baseline-api-tests.log` captured an earlier transient build failure (`CS2012` file locked by `VBCSCompiler`, exit 1); the final regression build/test logs above are the passing results.

## Explicit limits / non-claims
- **Synthetic JSON only**: migration evidence uses the synthetic fixture under `SmartHome.LegacyMigration/Fixtures/`; no real production legacy export was migrated.
- **Local PostgreSQL 18.6 only**: backup/restore/verify ran against local Windows PG 18.6 on `127.0.0.1:55441` (`smarthome_migration_test` -> `smarthome_restore_test`).
- **No Docker on host**: Docker mode was not executed successfully; only the expected "docker not recognized" failure was captured.
- **No destructive rerun**: existing DBs/artifacts were not dropped/recreated by this finalization step; evidence was read and summarized only.
- **Not a production/scale claim**: results prove the local synthetic migration + local backup/restore/verify path and the recorded automated tests; they do not claim production data migration or full-system runtime acceptance.

## Evidence index (key files)
- DB-003: `db003-dry-run-report.json`, `db003-migration-run1-report.json`, `db003-migration-rerun-report.json`, `logs/db003-*.log`, `logs/build-legacy-migration-tool.log`
- OPS-003: `ops003-verify.json`, `logs/ops003-backup.log`, `logs/ops003-restore.log`, `logs/ops003-verify.log`, `logs/ops003-restore-safety-refusal.log`, `logs/ops003-docker-unavailable.log`, `backups/smarthome_migration_test_20261204T134500Z.dump(.sha256)`
- Regression/env: `logs/environment.log`, `logs/regression-build-final.log`, `logs/regression-api-tests.log`, `logs/regression-postgres-tests.log`, `logs/git-diff-check.log`
- Change scope snapshot: `git status --short` shows only the expected backend-data modified/created paths (see `logs/git-diff-check.log`).

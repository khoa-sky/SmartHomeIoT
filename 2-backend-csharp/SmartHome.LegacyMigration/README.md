# DB-003: Legacy JSON -> PostgreSQL migration tool

`SmartHome.LegacyMigration` is a standalone console tool that imports a legacy
`JsonSmartHomeStore` document into the PostgreSQL schema used by `SmartHome.Api`.
It does not start the API, MQTT worker, REST endpoints or SignalR hub, so existing
contracts are untouched.

## What it does

1. **Backs up first** - copies the source to
   `<name>.pre-migration-<utc>.bak` (or `--backup-dir`) and verifies the SHA256
   before reading the JSON.
2. **Parses both legacy layouts** - `Readings`/`SensorReadings` and
   `Logs`/`EventLogs`, plus top-level or nested (`State`/`Counters`) counters and
   optional `LatestTelemetry`/`LatestTelemetryJson`.
3. **Filters malformed records** - non-objects, invalid/missing positive IDs,
   unparseable or implausible timestamps (before 2000 or more than one day in the
   future), non-finite numbers, and out-of-range values:
   `temp` -40..125 °C, `hum` 0..100 %, `soil` 0..100, `flame` 0..4095.
   Empty/oversized log category, source or message are rejected too. Missing
   booleans default to `false`; numeric strings and `"true"`/`"false"`/`0`/`1`
   are accepted for older writers.
4. **Deduplicates legacy IDs** - duplicate reading or log IDs keep the record with
   the newest timestamp (later source position wins ties). This removes the
   duplicate `EventLog` IDs that caused the legacy half of API-001.
5. **Imports idempotently** - every imported legacy ID and the state row is
   recorded in `LegacyMigrationLedger` (primary key `RecordKind`, `SourceKey`).
   Re-running the same file inserts `0` rows and never adds counters again.
   Rows and ledger entries commit in one transaction.
6. **Verifies before commit** - every imported reading and log is re-read by
   target ID and compared field by field. Target duplicate-ID groups must be 0.
   On the first import, the four stats counters must equal the legacy values
   exactly. The tool fails (exit 1) instead of committing on a mismatch.

Latest telemetry: the legacy `DiskModel` did not persist it. If the file contains
`LatestTelemetry`/`LatestTelemetryJson`, it is stored once. Otherwise the newest
valid reading is used to build a complete 15-field `TelemetryDto` snapshot (other
state fields use DTO defaults), with `online=false` and a UTC timestamp.

Legacy IDs are stored as ledger source keys, while PostgreSQL assigns new
identity IDs. This avoids primary-key collisions and sequence corruption; the
ledger maps source -> target for verification and re-runs.

## Usage

```powershell
dotnet run --project 2-backend-csharp/SmartHome.LegacyMigration -- `
  --source 2-backend-csharp/SmartHome.LegacyMigration/Fixtures/legacy-smarthome-store.synthetic.json `
  --connection 'Host=127.0.0.1;Port=55441;Database=smarthome_migration_test;Username=smarthome;Password=...' `
  --backup-dir 2-backend-csharp/evidence-backend-data/backups `
  --expected-database smarthome_migration_test `
  --report-json 2-backend-csharp/evidence-backend-data/db003-migration-run1-report.json
```

Options:

| Option | Purpose |
| --- | --- |
| `-s`, `--source <path>` | Legacy JSON file (required). |
| `-c`, `--connection <cs>` | PostgreSQL connection. Falls back to `ConnectionStrings__SmartHome` or `SMARTHOME_POSTGRES_CONNECTION`. |
| `--backup-dir <dir>` | Backup directory (default: source directory). |
| `--report-json <path>` | Write the full report as JSON. |
| `--expected-database <db>` | Refuse if the connection points elsewhere. |
| `--dry-run` | Parse/filter/back up only; no database writes. |
| `--allow-remote-host` | Permit a non-loopback host (off by default). |

Exit codes: `0` pass, `1` integrity failure, `2` usage, `3` invalid legacy JSON,
`4` runtime/database error.

Safety guards: the tool refuses `postgres`, `template0`, `template1` and
non-loopback hosts by default. It never deletes rows and never applies legacy
counters after the first successful state import (so application counters are not
rolled back). Run it against a dedicated migration/test database.

## Idempotency scope and limits

* The ledger is keyed by legacy ID, not by file content. Re-running the same
  legacy store is safe. Importing a *different* store whose IDs overlap the same
  target database will be skipped for those IDs; use a fresh database for a
  different source store.
* `LatestTelemetryJson` is applied only with the first state import.
* The tool does not handle destructive schema changes; it applies the existing
  checked-in EF migration with `Database.Migrate()`.
* Tested with synthetic data only, PostgreSQL 18.6 on 127.0.0.1:55441. It has not
  been run against production/user data.

## Tests

`SmartHome.Postgres.Tests/LegacyMigrationTests.cs` covers filtering, alias keys,
timestamp/type coercion, duplicate resolution, malformed JSON, full import,
field-by-field verification, exact counters and a second idempotent run against
`smarthome_repository_tests`.

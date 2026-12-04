# PostgreSQL local storage and isolated tests

Production DI reads `Storage:Provider` (`Postgres` or explicit rollback `Json`) and
`ConnectionStrings:SmartHome`. The checked-in local default is localhost:5433,
database/user `smarthome`; supply its password through environment configuration,
for example `ConnectionStrings__SmartHome`. No real JSON store is imported.
Missing connection configuration or a database/migration failure aborts startup
before MQTT hosted services start. No PostgreSQL-to-JSON fallback exists.

The singleton repository creates/disposes a DbContext per operation through
IDbContextFactory. Startup applies the checked-in EF migration. PostgreSQL assigns
bigint IDs; timestamps and the stored telemetry LastUpdated are UTC. A new database
contains no synthetic readings/logs. On restart the last sampled telemetry is
restored with Online=false until a fresh packet arrives.

Existing counter setters stage changes. The next AddLog or AddReading commits
those deltas in the same transaction as the row and, for a reading, its complete
telemetry snapshot. A failed transaction keeps pending deltas for retry. A crash
before that write loses only the uncommitted changes. Public counter++ remains a
read/set operation: the current singleton MQTT writer is supported; concurrent
counter++ calls on one instance are not an atomic public API. SQL adds committed
deltas rather than replacing another repository's durable totals.

GetReadings returns the requested newest samples in ascending ID order; GetLogs
returns descending IDs and supports case-insensitive category filtering. Summary
keeps the existing last-500-samples window. PostgreSQL rows are retained; there is
no automatic deletion policy in this change. JSON rollback preserves the prior
500-item behavior and fixes new log ID allocation using the maximum existing ID.
Switching providers does not copy data between them.

## Run the isolated test suite

The suite refuses non-loopback hosts and any database name other than
`smarthome_repository_tests`. It truncates only Readings/Logs and resets State in
that test database. Do not point it at data you want to keep. It never starts the
API host or MQTT worker and never sends commands.

```powershell
docker run -d --name smarthome-plan-pg-test-20261202 `
  -e POSTGRES_USER=smarthome_test -e POSTGRES_PASSWORD=local_test_only `
  -e POSTGRES_DB=smarthome_repository_tests `
  -p 127.0.0.1:55439:5432 postgres:18
$env:SMARTHOME_POSTGRES_TEST_CONNECTION = 'Host=127.0.0.1;Port=55439;Database=smarthome_repository_tests;Username=smarthome_test;Password=local_test_only'
dotnet test 2-backend-csharp/SmartHome.Postgres.Tests/SmartHome.Postgres.Tests.csproj
```

Use the existing named test container on reruns (`docker start` if stopped).
Do not remove existing containers or volumes to rerun the suite. The JSON rollback
test uses only a unique temporary directory and cleans up that directory.

Tests cover initial/idempotent migration, >500 distinct monotonic log IDs,
concurrent writers with separate factories, ordered detached UTC readings,
last-500 summary semantics, counter+log rollback/retry, reading+snapshot+counter
rollback/retry, additive counter commits, explicit provider validation, database
failure without fallback, and explicit JSON rollback. The process-restart test
starts this test assembly twice as separate console processes, checks all 15
telemetry fields and counters/history, and verifies IDs continue increasing.

For a database restart check, run the write probe on an empty test database,
restart only this test container, then run the read probe:

```powershell
$probe = '2-backend-csharp/SmartHome.Postgres.Tests/bin/Debug/net10.0/SmartHome.Postgres.Tests.dll'
dotnet $probe --probe-write
docker restart smarthome-plan-pg-test-20261202
# Wait for pg_isready before the read probe.
dotnet $probe --probe-read
```

The write probe first resets only the guarded test database, then writes its fixture.
The read probe expects just that fixture; it never resets the database.


## Verified outcome (2026-12-02)

- API build: passed, 0 warnings and 0 errors.
- Full PostgreSQL suite: 12 passed, 0 failed (50.9 seconds).
- Final strengthened process-restart test (including both log and reading IDs):
  1 passed, 0 failed (10.6 seconds).
- Manual write / restart PostgreSQL container / read probe: passed.
- EF migration model drift check: no pending model changes.
- NuGet audit including transitive packages: no known vulnerable packages reported.
- git diff --check: passed (Git only reports its LF-to-CRLF normalization notice).
- Test container smarthome-plan-pg-test-20261202: stopped after verification;
  container/database storage retained. Existing volumes were not removed.
- No Controllers, Services, DTOs, clients, or plan-server tests changed.
- No application MQTT worker was started; no commit, push, merge, or deployment.
- Last observed five-hour quota: 35% used, baseline 11% (+24 points), below
  the 56% watchdog stop and 61% user cap.

No implementation blocker remains. Before running the actual API, supply a usable
local PostgreSQL connection (including its password) via
ConnectionStrings__SmartHome. Tests use the separate local database above.

## DB-003 legacy migration coverage (2026-12-04)

`LegacyMigrationTests.cs` adds 4 tests (parser/filtering/dedup + full import,
re-run idempotency, exact counters, field-by-field verification):

* `SyntheticFixtureFiltersGarbageAndDeduplicatesLegacyIds`
* `AliasFixtureReadsSensorReadingsEventLogsNestedCountersAndLatestTelemetry`
* `InvalidJsonAndNonObjectRootAreRejected`
* `SyntheticFixtureImportsIdempotentlyAndPreservesCounters`

The fixture files live in `../SmartHome.LegacyMigration/Fixtures/` and are linked
into this project's output. The import test truncates only `Readings`/`Logs`,
resets `State`, drops `LegacyMigrationLedger`, and restores a clean state in
`finally`. Test parallelization is disabled assembly-wide because the migration
and repository suites share one guarded test database.

Verified on 2026-12-04: 16/16 passed (12 existing + 4 new) against PostgreSQL
18.6 on 127.0.0.1:55441, database `smarthome_repository_tests`.

# Runbook — Machine A / OPS-001 — Local PostgreSQL `127.0.0.1:5433`

Date: 2026-12-04. Checkout: `C:\Users\khoaA\orca\workspaces\SmartHomeIoT\plan-deployment` (branch `khoa-sky/plan-deployment`). Docker Desktop 29.8.2 / Compose v5.6.0.

## Scope

Only `compose.postgres.yml`, `.env.example`, `docs/LOCAL_POSTGRESQL.md` and this evidence directory were touched. No backend/client source, no other checkout, no commit/push/merge/deploy.

Guardrails honoured: image stays `postgres:16-alpine`; native PostgreSQL on `5432` untouched; separate test DB `postgres:18` container `smarthome-plan-pg-test-20261202` on `127.0.0.1:55439` untouched; legacy volume `plan-deployment_smart-home-postgres-data` untouched; no `down -v`; no Windows service used; no production secret hardcoded (password comes from `POSTGRES_PASSWORD`; only a dev-only sample in `.env.example`).

## Files changed

- `compose.postgres.yml`: container `smarthome-plan-postgres-5433`, image `postgres:16-alpine`, env `POSTGRES_USER=smarthome`, `POSTGRES_DB=smarthome`, `POSTGRES_PASSWORD=${POSTGRES_PASSWORD:?...}`, bind `127.0.0.1:5433:5432`, volume `smarthome-plan-pg-5433-data`, healthcheck `psql ... -tAc "SELECT 1" | grep -qx 1`.
- `.env.example`: `POSTGRES_PASSWORD=SmartHomeDevOnly2026` (dev sample), `Storage__Provider=Postgres`, `ConnectionStrings__SmartHome=Host=127.0.0.1;Port=5433;Database=smarthome;Username=smarthome;Password=SmartHomeDevOnly2026`, MQTT topics unchanged.
- `docs/LOCAL_POSTGRESQL.md`: updated connection info, up/config/healthcheck/restart/persistence/down instructions and warnings.

## Reproduce (PowerShell)

```powershell
Set-Location 'C:\Users\khoaA\orca\workspaces\SmartHomeIoT\plan-deployment'
$env:POSTGRES_PASSWORD = 'SmartHomeDevOnly2026'      # dev-only sample, never a production secret
docker compose -f compose.postgres.yml config --quiet
docker compose -f compose.postgres.yml config
docker compose -f compose.postgres.yml up -d
docker compose -f compose.postgres.yml ps
docker inspect smarthome-plan-postgres-5433 --format '{{json .State.Health}}'
docker compose -f compose.postgres.yml exec -T postgres psql -U smarthome -d smarthome -v ON_ERROR_STOP=1 -c 'SELECT 1'
docker compose -f compose.postgres.yml exec -T postgres psql -U smarthome -d smarthome -v ON_ERROR_STOP=1 -c 'SELECT current_database(), current_user, version()'
docker compose -f compose.postgres.yml exec -T postgres psql -U smarthome -d smarthome -v ON_ERROR_STOP=1 -c 'CREATE TABLE smarthome_ops_probe_20261204 (id serial PRIMARY KEY, marker text NOT NULL); INSERT INTO smarthome_ops_probe_20261204 (marker) VALUES (current_timestamp::text);'
docker compose -f compose.postgres.yml restart postgres
docker compose -f compose.postgres.yml exec -T postgres psql -U smarthome -d smarthome -v ON_ERROR_STOP=1 -c 'SELECT 1'
docker compose -f compose.postgres.yml exec -T postgres psql -U smarthome -d smarthome -v ON_ERROR_STOP=1 -c 'SELECT count(*) AS rows_after_restart FROM smarthome_ops_probe_20261204;'
docker compose -f compose.postgres.yml exec -T postgres psql -U smarthome -d smarthome -v ON_ERROR_STOP=1 -c 'DROP TABLE smarthome_ops_probe_20261204;'
docker compose -f compose.postgres.yml down                 # NO -v
docker volume inspect plan-deployment_smarthome-plan-pg-5433-data --format '{{.Name}} | {{.Mountpoint}}'

# Backend env: dotnet does NOT read .env automatically
$env:Storage__Provider = 'Postgres'
$env:ConnectionStrings__SmartHome = 'Host=127.0.0.1;Port=5433;Database=smarthome;Username=smarthome;Password=SmartHomeDevOnly2026'
```

## Verification matrix (actual run, see raw-commands.log)

| Step | Exit code | Result |
| :--- | :---: | :--- |
| `docker compose version` | 0 | v5.6.0 |
| `compose config --quiet` / `compose config` | 0 / 0 | `127.0.0.1:5433->5432`, image `postgres:16-alpine`, named volume resolved |
| `compose up -d` | 0 | container `smarthome-plan-postgres-5433` started |
| `compose ps` | 0 | `127.0.0.1:5433->5432/tcp`, health starting → healthy after 2 polls |
| `docker inspect .State.Health` | 0 | `Status=healthy`, `FailingStreak=0`, last probe `ExitCode=0` |
| `psql SELECT 1` (in container) | 0 | `1` |
| version / db / user query | 0 | `smarthome\|smarthome\|PostgreSQL 16.16 ... Alpine` |
| create `testtable` + insert | 0 | `CREATE TABLE`, `INSERT 0 1` |
| `compose restart postgres` | 0 | restarted, healthy after 3 polls |
| `psql SELECT 1` after restart | 0 | `1` |
| `SELECT count(*) FROM testtable` after restart | 0 | `1` row — data persisted |
| drop private test table | 0 | `DROP TABLE` (only self-created test data) |
| `compose down` (no `-v`) | 0 | container/network removed, volume retained |
| volume / legacy volume / DB18 / native 5432 checks | 0 | new volume exists; old volume `CreatedAt=2026-12-02T16:07:44Z` unchanged; DB18 still `exited` with `55439`; native 5432 still 2 listening sockets |

Note: the three `Get-FileHash` errors at the end of the raw log are non-fatal shell limitations; fingerprints were recomputed with .NET SHA256, verified against `SHA256SUMS.txt` (`MATCH_SHA256SUMS=True`, `EXIT_CODE=0`) and appended as STEP 20 in the raw log. Those hashes are the **runtime revision** of the files. `compose.postgres.yml` and `.env.example` are unchanged since then; `docs/LOCAL_POSTGRESQL.md` was later revised (PowerShell-safe quoting, dedicated probe table, backend env vars), so its fingerprint was recomputed and recorded as the new docs revision in `SHA256SUMS.txt` and in the raw log. The runtime evidence log is NOT rewritten to pretend the revised commands were executed.

Scope of the `psql SELECT 1` checks: they validate the PostgreSQL container/database layer only. They are **not** a backend API connection test; no REST API, SignalR or application code was called or changed. API-005 belongs to the coordinator on `plan-server`.

Correction applied after coordinator review: the historical runtime run and the verification matrix above really used generic `testtable` and `-e PGPASSWORD=...`; that history is preserved unchanged in `raw-commands.log`. The "Reproduce" block and `docs/LOCAL_POSTGRESQL.md` are a **post-review documentation revision only** — the commands with `docker compose exec -T postgres psql -U smarthome -d smarthome -v ON_ERROR_STOP=1 -c 'SQL'` (single-quoted PowerShell string), table `smarthome_ops_probe_20261204`, `CREATE` without `IF NOT EXISTS`, and `DROP` limited to that exact probe table have **not been run again**.

## Final state

Container stopped/removed by design; volume `plan-deployment_smarthome-plan-pg-5433-data` retained. Coordinator subsequently ran 12/12 PostgreSQL tests on Compose 16 / `5433` and finished with `down` keeping the volume; the separate test database `smarthome_repository_tests` remains in that volume. Machine A did not rerun any container after the review.

# Stage 6 read-only review (broker/db/web) — 2026-12-08

## Scope / constraints
- Read-only review only (no app/deploy/VPS changes, no merge). Inspected worktrees: `stage6-broker` (`1bea091`, clean), `stage6-db` (`0e15abc`, clean), `stage6-web` (`33d2214`, clean), integration `stage6-integration-20261207` (`86fa99d`).
- Read first: `AGENTS.md`, `docs/TEAM_WORKFLOW_AND_GIT_RULES.md`, `docs/MQTT_API_CONTRACT.md`, `docs/GRAPHIFY.md`; Graphify queried (`MqttWorkerService`/repo/telemetry, frontend apiClient auth/URL) and conclusions re-checked against source.
- Did not touch other worktrees (including dirty mobile); no login to VPS; no deploy.

## Commits reviewed (diff vs `99722d8`)
- `1bea091` (broker, Khoa Đinh): `deploy: add TLS Mosquitto broker with per-role ACL` — adds Mosquitto TLS 8883 service, ACL template, cert/passwd setup scripts, smoke-test scripts, deploy docs/env updates (`deploy/*` only).
- `0e15abc` (db/backend, Khoa Đinh): `fix(backend): prevent MQTT read-loop stream cancellation and harden PG backup/restore checksums` — `MqttWorkerService` read-loop fix, new `MqttWorkerIngestTests`, streaming SHA256 in backup/restore PowerShell tools.
- `33d2214` (web, Khoa Đinh): `fix(web): handle 401 auth fallback, public HTTPS access URL, and add Stage 6 HTTPS/WSS browser evidence` — `apiClient` 401/probe handling + `getWebAccessUrl`, App/SettingsView URL fix, 5 new unit tests, web-owned local HTTPS mock/browser evidence under `3-frontend-react/evidence-https-login/`.

## Fast checks rerun (this review)
| Check | Command (worktree) | Result |
|---|---|---|
| DB MQTT ingest regression | `dotnet test SmartHome.Api.Tests/SmartHome.Api.Tests.csproj --filter FullyQualifiedName~MqttWorkerIngestTests` (`stage6-db/2-backend-csharp`, .NET `10.0.402`) | PASS (2/2). Warnings only: `NU1900` vulnerability feed unreachable (offline/network), no test failure. |
| Web unit tests | `npm test` (`stage6-web/3-frontend-react`, Node `v24.19.0`, npm `11.17.0`) | PASS (24/24). |
| Broker compose config | `docker compose --env-file deploy/.env.example -f deploy/compose.yml config --quiet` (`stage6-broker`) | PASS (exit 0; full `config` rendered). |
| Merge simulation (no commit) | temp detached worktrees from `86fa99d`; tried merges individually and as octopus (`1bea091 0e15abc 33d2214`) | PASS / no textual conflicts (`Automatic merge went well`). |

Not rerun (limits): no real Mosquitto/TLS broker startup, no `mqtt-smoke-test` container run, no real PostgreSQL backup/restore execution, no ASP.NET runtime, no browser harness (`evidence-https-login/browser-check.mjs`) rerun, no VPS/4G/device. Web's own evidence reports 16/16 browser checks on local mock HTTPS (reported by that commit, not re-verified here).

## Findings

### Broker / deploy (`1bea091`) — acceptable with operational caveats
- Good: TLS-only listener `8883` (`mosquitto.conf`), `allow_anonymous false`, password file + ACL template rendered by setup scripts; per-role split (`backend` read telemetry/write command, `device` write telemetry/read command) matches MQTT contract directions. No plaintext 1883 exposed.
- Good: compose wires API to internal `mosquitto` over TLS with mounted CA (`SSL_CERT_FILE`), secrets via env/`generated/` (gitignored), persistent `mosquitto_data` volume, Postgres/API not published.
- Caution (security/ops): `deploy/.env.example` still contains placeholder host/password/topic values (expected) — real deploy must replace all `REPLACE_*` and use non-public topic; setup scripts refuse placeholder passwords but operator discipline still required. Certs are self-signed private CA (fine) but CA rotation requires device reflash (documented). `setup-mosquitto.sh` sets broad `644` on key files when non-root (documented); run as root on VPS. Smoke test scripts validate ACL/TLS matrix but require Docker and were not executed here.
- No contract drift: telemetry/command topic names remain configurable; 15-field/5-command payload contract unchanged.

### DB/backend (`0e15abc`) — fixes real bug; low regression risk
- Good fix: MQTT read loop no longer cancels `SslStream.ReadAsync` with a short poll token; it keeps one pending read and uses `Task.Delay` only as keepalive timer, flushes ping, and reads payload with `ReadExactlyAsync` only when `remLen>0`. This matches the reported TLS-stream-abort symptom and is covered by new test `ReadMqttLoop_IngestsSynthetic15FieldTelemetry_AfterIdlePollWindow` (passes).
- Good: `ProcessIncomingTelemetryAsync` still validates 15-field contract fields before persisting/broadcasting; parse/processing errors logged at Warning (not silently debug-only). New ingest test confirms persisted reading/count/online state.
- Good: backup/restore scripts compute SHA256 by streaming (`File.OpenRead` + `SHA256.ComputeHash(stream)`) instead of loading whole file; checksum verified on restore when present.
- Caveat: tests run only against fake TCP broker / temp SQLite fixture; no real EMQX/TLS broker, no real Postgres backup/restore, no SignalR client. NU1900 vulnerability-audit warning due offline package index (not a code failure).

### Web (`33d2214`) — fixes public HTTPS auth fallback; evidence is local-mock only
- Good fix: `authorizedFetch` now treats any 401 as unauthorized (clears stale/missing token + dispatches `smarthome:unauthorized`), and `fetchServerRootInfo()` uses it; App unauthorized handler clears token and forces `authRequired=true`; probe null no longer clobbers an auth decision. This addresses the reported "stuck empty dashboard / no login when probe is degraded" case.
- Good fix: `getWebAccessUrl()` returns current origin on public/non-loopback hosts and keeps LAN-dev `http://<lanIp>:5173` for loopback; Settings/App use it (removes hardcoded HTTP dev URL on public HTTPS). Unit tests cover 401/no-token/probe/login-failure and URL cases (24/24 pass).
- Security/contract: no MQTT/topic/telemetry/command contract change; token remains memory-only (existing MOB-002 limit). No secret added.
- Caveat: commit includes web-owned evidence claiming 16/16 local mock HTTPS browser checks; I did not rerun browser harness. Mock is not real ASP.NET/Caddy/VPS cert chain; real HTTPS/WSS cert trust, auth-disabled mode, and device end-to-end remain unverified.

## Integration conflicts / risks
- **Text conflicts:** none detected by merge-tree / merge simulations; changed file sets are disjoint (`deploy/*` vs backend service+tests+tools vs frontend src/tests+evidence).
- **Semantic/order risk (low):** broker deploy and backend MQTT TLS settings must agree (`MQTT_INTERNAL_HOST`, CA mount, port 8883, credentials/topic). Web assumes same-origin `/api` and `/hubs/smarthome` behind HTTPS proxy and Bearer auth behavior already present on integration base. No API shape/contract rename detected.
- **Residual gaps before "done":** run broker smoke test with Docker (`deploy/scripts/mqtt-smoke-test.*`) after `setup-mosquitto` on a clean env; run backend full test suite + real Postgres backup/restore drill; rerun web build/tests and browser harness from merged tree; then stage on real VPS/domain/broker and only then claim 4G/E2E pass (per AGENTS/workflow).

## Exact merge recommendation
1. **Merge `stage6-broker` (`1bea091`) first** into integration/mainline candidate: deploy/ops surface only, establishes TLS broker/ACL contract and env keys other components rely on.
2. **Merge `stage6-db` (`0e15abc`) second**: backend MQTT ingest reliability + backup/restore integrity; rerun backend tests (`dotnet test` full suite) on merged tree.
3. **Merge `stage6-web` (`33d2214`) third**: frontend auth/URL fixes; rerun `npm test` + `npm run build` on merged tree.
4. After all three merged: run broker smoke test (Docker), full backend tests, web tests/build, then deploy-stage verification (HTTPS/WSS login, MQTT TLS publish/subscribe, Postgres backup/restore drill) before any public/E2E claim. Do **not** count this review as runtime/device acceptance.

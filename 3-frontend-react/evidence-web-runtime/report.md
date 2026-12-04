# Web runtime verification & client bugfix — `3-frontend-react`

## 1. Identity and scope

| Item | Value |
| --- | --- |
| Task | Web runtime verification & client bugfix (worker `team/web-runtime`) |
| Worktree | `C:/Users/Admin/orca/workspaces/SmartHomeIoT/web-runtime` |
| Branch / HEAD | `team/web-runtime` / `15d50d5f4274fcd0497fb644e0e6f0cdea297438` (unchanged: no commit, push or merge) |
| Base | `origin/khoa-sky/team-integration-20261204` per `docs/TEAM_WORKFLOW_AND_GIT_RULES.md` |
| Environment | Windows (win32), Node `v24.21.0`, npm `11.19.0`, Microsoft Edge headless `158.0.4370.45` |
| Backend under test | `http://127.0.0.1:5199` — isolated ASP.NET Core app, PostgreSQL `smarthome_ui_test` on `55442`, MQTT loopback `127.0.0.1:1` |
| Configured client env | `VITE_API_BASE_URL=http://127.0.0.1:5199` |

Mandatory reading completed before any edit: `AGENTS.md`, `docs/TEAM_WORKFLOW_AND_GIT_RULES.md`, `docs/MQTT_API_CONTRACT.md`, and the three skills under `.agents/skills/` (`frontend-design`, `web-design-guidelines` incl. `references/command.md`, `vercel-react-best-practices`).

`git status --porcelain` contains only paths under `3-frontend-react/`. No file in `1-firmware-esp32/`, `2-backend-csharp/`, `4-mobile-react-native/`, `docs/progress/data.js` or `docs/progress/index.html` was touched. The 15 Telemetry field names, 5 command groups, REST paths and SignalR event names are unchanged.

## 2. Commands and exit codes

Raw stdout/stderr is in `logs/`. `env.txt` holds the Node/npm versions.

| # | Command (cwd) | Exit | Result / log |
| --- | --- | --- | --- |
| 1 | `node --version`, `npm --version` | 0 | `v24.21.0`, `11.19.0` — `logs/env.txt` |
| 2 | `npm ci` (repo root — wrong cwd, no lockfile there) | 1 | `EUSAGE`; preserved as `logs/npm-ci-wrong-cwd.log` |
| 3 | `npm ci` (second attempt with misrouted log path) | 1 | Log path error only; superseded by #4 (no raw log, noted here for honesty) |
| 4 | `npm ci` (`3-frontend-react`) | 0 | 151 packages added; `logs/npm-ci.log` |
| 5 | `npm test` (baseline) | 0 | **15 pass / 0 fail**, `logs/npm-test-baseline.log` |
| 6 | `npm run build` (baseline) | 0 | Build OK, `logs/npm-build-baseline.log` |
| 7 | `VITE_API_BASE_URL=http://127.0.0.1:5199 node evidence-web-runtime/runtime-check.mjs` | 0 | **22 pass / 0 fail**, `logs/runtime-checks.log`, `logs/runtime-results.json` |
| 8 | `node evidence-web-runtime/browser-check.mjs` (iterations) | 1→1→1→0 | Harness-only failures then **16 pass / 0 fail**; `logs/browser-checks.log` (last 16/16 run) |
| 9 | Same script with added second-fire scenario, **before fix** | 1 | **17 pass / 1 fail** — genuine bug reproduced, `logs/fire-recurrence-before-fix.log` |
| 10 | `npm test` (after fix) | 0 | **18 pass / 0 fail**, `logs/npm-test-after-fix.log` |
| 11 | `npm run build` (after fix) | 0 | Build OK, `logs/npm-build-after-fix.log` |
| 12 | Same browser script, **after fix** | 0 | **18 pass / 0 fail**, `logs/browser-checks-after-fix.log`, `logs/browser-results.json` |
| 13 | `npm test` (FINAL) | 0 | **18 pass / 0 fail**, `logs/npm-test-final.log` |
| 14 | `npm run build` (FINAL) | 0 | Build OK, `logs/npm-build-final.log` |

`npm ci` reports 2 advisories (1 moderate, 1 high); dependency upgrades are out of this task's scope. Vite/Rollup emits two benign `/*#__PURE__*/` annotation warnings from `@microsoft/signalr/dist/esm/Utils.js`; both builds still exit 0.

## 3. Runtime verification results

### REST + SignalR against the live test backend (22/22)
- `GET /` → `status=RUNNING`; `GET /api/device/status` → all **15** Telemetry fields plus `online=false`, `lastUpdated`.
- `GET /api/device/connection` → `brokerConnected=false`, `127.0.0.1:1` (isolated/no broker).
- `GET /api/analytics/summary`, `GET /api/analytics/history?limit=30`, `GET /api/analytics/logs?category=ALL&limit=120` all return 200 with client-expected shapes.
- `GET /api/analytics/export-csv` → 200, `Content-Type: text/csv; charset=utf-8`, `Content-Disposition: attachment`, 445 bytes, UTF-8 BOM `EF BB BF`, Vietnamese header intact.
- `POST /hubs/smarthome/negotiate?negotiateVersion=1` → 200 with `connectionId` and WebSockets/SSE/LongPolling transports.
- Real `@microsoft/signalr` client using the app's `createHubConnection()` connected to `http://127.0.0.1:5199/hubs/smarthome`, stopped cleanly, and reconnected with a fresh instance.
- `POST /api/device/command` `LIGHT:ON` → `{success:true, brokerDelivered:false, latestState:...}` (expected warning path with MQTT down); invalid command → 400 `{success:false,error:...}` (client error path).
- Dedup helpers validated with real snapshot shapes: duplicate realtime event returns the same array reference; snapshot + in-flight realtime and reconnect snapshots contain no duplicate IDs.

### Browser UI (Edge headless over CDP, 18/18 after fix)
Loading placeholder before delayed telemetry; telemetry render; Analytics navigation; CSV link `http://127.0.0.1:5199/api/analytics/export-csv`; initial snapshot 3 unique rows; refresh/reconnect-style snapshot adds only the new row (4, then still 4 on repeat, no duplicate messages); fire alert `role=alertdialog` renders with IO34 details and can be acknowledged; command toggle dispatches and shows the MQTT-disconnected warning toast; hub offline badge `MQTT Offline`; automatic reconnect returns to `Standby MQTT`; second fire episode reopens the alert after acknowledgement (regression test).

## 4. Genuine bug found, fixed, and covered by tests

**Symptom (before fix, `logs/fire-recurrence-before-fix.log`, 17/18):** after the operator acknowledged a fire alert, a fire-clear followed by a **new** fire episode never re-opened the emergency modal/browser alarm when telemetry arrived via the REST polling fallback (1.8 s) or while the SignalR hub was disconnected.

**Cause:** `fireDismissed` was reset only inside the SignalR `ReceiveTelemetry` handler (`App.jsx`), so the polling fallback path could leave the acknowledgement stuck forever — a safety-relevant false negative.

**Fix (following the 3 skills):**
- New pure helper `src/utils/fireAlert.js`: `nextFireDismissed(fireAlert, dismissed)` and `shouldShowFireAlert(fireAlert, dismissed)` — acknowledgement scoped to one episode; safe state clears it.
- `src/App.jsx`: removed the SignalR-only reset and added one narrow `useEffect([telemetry.fireAlert])` that resets via functional `setState` regardless of update source; modal and browser beep now use `shouldShowFireAlert(...)` (single source of truth, stable deps, accessible `role=alertdialog` preserved).
- New unit tests `tests/fireAlert.test.js` (3 tests) including the full episode 1 → safe → episode 2 sequence.

**After fix:** final `npm test` 18/18, final build exit 0, browser 18/18 including the new-fire regression.

## 5. Files changed / created

| File | Change | SHA-256 |
| --- | --- | --- |
| `3-frontend-react/src/App.jsx` | modified | `1c90c19e81786a127af1677a82817d78602322d746b74a1159e3b2016efa4844` |
| `3-frontend-react/src/utils/fireAlert.js` | new | `1d3cbe71e0d1be0d9b1bff6bd3d93c93de3e0b10c471edb07ea2c115f5661ed4` |
| `3-frontend-react/tests/fireAlert.test.js` | new | `db494420a75350e9db141e34a0e2f454f74883dd6e84db5a94669950a0e888ab` |
| `3-frontend-react/evidence-web-runtime/runtime-check.mjs` | new | `421d4f22f6789de4a0ccce10f3109294f933063f22018091a54528e6ac5c4549` |
| `3-frontend-react/evidence-web-runtime/browser-check.mjs` | new | `a7bb129a7e4b66a7af072fc2ab1dc32af69998757df42b71b025f9bf830ea50f` |
| `3-frontend-react/evidence-web-runtime/report.md` | new | see `sha256.txt` for all evidence hashes |

Full hash list (including every raw log and JSON result): `sha256.txt`.

## 6. Evidence map

- `report.md` — this report.
- `sha256.txt` — SHA-256 of all modified/created files and evidence artifacts.
- `runtime-check.mjs`, `browser-check.mjs` — reproducible verification scripts (no backend/DB writes).
- `logs/env.txt` — Node/npm versions.
- `logs/npm-ci.log`, `logs/npm-ci-wrong-cwd.log` — install logs and the wrong-cwd failure.
- `logs/npm-test-baseline.log`, `logs/npm-build-baseline.log` — baseline checks.
- `logs/runtime-checks.log`, `logs/runtime-results.json` — REST/SignalR/CSV/command/dedup results and raw payload details.
- `logs/browser-checks.log`, `logs/fire-recurrence-before-fix.log`, `logs/browser-checks-after-fix.log`, `logs/browser-results.json` — UI state checks, pre-fix failure, post-fix pass.
- `logs/npm-test-after-fix.log`, `logs/npm-build-after-fix.log`, `logs/npm-test-final.log`, `logs/npm-build-final.log` — final checks.

## 7. Explicit limits and classification

- **Verified on this machine, isolated environment:** REST, SignalR negotiate/connect/reconnect, CSV download and client URL resolution, command UX, dedup logic, and UI state rendering. MQTT is loopback `127.0.0.1:1`; **no physical ESP32, no real broker, no MQTT traffic** was involved. Backend reported `brokerConnected=false`.
- SignalR delivered **0** telemetry/log events during the 3.5 s live observation window; the test DB had **0** event logs and **0** history points at check time. Therefore realtime row rendering/dedup was exercised with controlled synthetic payloads injected into the browser before app load; REST and hub transport themselves were verified against the live backend.
- Loading-delay, synthetic-log, fire-episode and hub-offline/reconnect UI scenarios are **browser-level simulations** (pre-load `fetch`/`WebSocket` overrides via CDP), not hardware or network-outage tests. DOM assertions were used; no screenshots were reviewed.
- Vite dev server was used with `VITE_API_BASE_URL=http://127.0.0.1:5199` (client called the backend cross-origin; backend CORS allows all origins). Production build passes with same-origin default, as before.
- Status: **code + tests pass on branch `team/web-runtime`**; no commit, push, merge, deploy or master integration was performed. Physical-device E2E acceptance and full-project integration remain **not verified** (`reported` only) and are owned by the coordinator.

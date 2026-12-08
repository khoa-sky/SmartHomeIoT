# Stage 6 remote HTTPS/WSS login & endpoint URL review — `3-frontend-react`

## 1. Identity and scope

| Item | Value |
| --- | --- |
| Task | Review remote HTTPS/WSS login and endpoint URL behavior; add regression tests / fix defects blocking public-domain use without hardware; local mock API evidence |
| Worktree | `C:/Users/khoaA/orca/workspaces/SmartHomeIoT/stage6-web` |
| Branch / base HEAD | `khoa-sky/stage6-web` / `99722d8bc37167e31cc91a230135d6f771ec0a44` ("Prepare Stage 6 secure remote access and deployment") |
| Environment | Windows (win32), Node `v24.19.0`, npm `11.17.0`, Microsoft Edge headless `158.0.4370.61` via CDP `:9225` |
| API under test | Local mock HTTPS API `https://localhost:8443` (`evidence-https-login/mock-https-api.mjs`) serving the production `dist/` build, self-signed .NET dev certificate exported to OS temp (`smarthome-stage6-mock.pfx`, password `stage6-mock-dev` — never committed) |

Mandatory reading completed before any edit: `AGENTS.md`, `docs/TEAM_WORKFLOW_AND_GIT_RULES.md`, `docs/MQTT_API_CONTRACT.md`, `docs/GRAPHIFY.md` (+ one Graphify query, findings re-verified against source), and the three skills under `.agents/skills/` (`frontend-design`, `web-design-guidelines` incl. `references/command.md`, `vercel-react-best-practices`).

All changed paths are under `3-frontend-react/`. No backend, firmware, mobile, `docs/progress/`, deploy or VPS files were touched; no merge/push performed. The 15 Telemetry fields, 5 command groups, REST paths and SignalR event names are unchanged.

## 2. Commands and exit codes

Raw logs are in `results/`.

| # | Command (cwd `3-frontend-react`) | Exit | Result / log |
| --- | --- | --- | --- |
| 1 | `npm ci` | 0 | 151 packages; esbuild postinstall skipped by allow-scripts (build unaffected) |
| 2 | `npm test` (baseline) | 0 | **19 pass / 0 fail** |
| 3 | `npm run build` (baseline) | 0 | Build OK — this dist was the **pre-fix** harness target |
| 4 | `RESULTS_FILE=...prefix.json BUILD_LABEL='pre-fix baseline dist @ 99722d8' node evidence-https-login/browser-check.mjs` | 1 | **14 pass / 2 fail** — `results/browser-results-prefix.json` (defect reproduced, see §4) |
| 5 | `npm test` (after fix) | 0 | **24 pass / 0 fail** — `results/npm-test.log` |
| 6 | `npm run build` (after fix) | 0 | Build OK (`dist/assets/index-BgdXnla3.js` — same bundle the post-fix harness tested) — `results/npm-build.log` |
| 7 | `RESULTS_FILE=...postfix.json BUILD_LABEL='post-fix build @ working tree' node evidence-https-login/browser-check.mjs` | 0 | **16 pass / 0 fail** — `results/browser-results-postfix.json` |

Honesty notes on run #4: of its two FAILs, **one is the real defect** (probe-HTML → no login); the other ("Wrong password shows an inline login error") was a **harness matcher bug** — the mock returns `Sai tên đăng nhập hoặc mật khẩu` while the matcher only accepted `Đăng nhập thất bại`. The matcher was corrected before run #7; the app's inline error was correct in both runs (visible in run #7 detail). A first attempt of run #7 hung with no output after check 13; the harness was hardened (CDP/HTTP timeouts, CDP-close rejection, auto-dismiss of JS dialogs, STEP markers) and the repeat completed 16/16 — cause of the single hang not fully diagnosed, no functional difference observed between the two attempts.

## 3. Review findings that were verified OK (no change needed)

- **WSS upgrade:** SignalR `WebSocketTransport` rewrites `^http` → `ws`, so an HTTPS page always dials `wss://`. Verified live: negotiate `POST https://localhost:8443/hubs/smarthome/negotiate` → WebSocket created `wss://localhost:8443/hubs/smarthome?id=...&access_token=...` → mock handshake OK → `ReceiveTelemetry temp=31.7` pushed and rendered (16/16 run, checks 7-11).
- **Mixed content:** `normalizeApiBaseUrl` upgrades remote `http://` bases to `https://` and collapses leftover `localhost:5000`/same-host `:5000` to same-origin on HTTPS pages; unit-tested. Harness check: zero `http://localhost:8443`/`http://127.0.0.1:8443` requests from the HTTPS page.
- **Login flow over HTTPS:** same-origin `POST /api/auth/login`, Bearer attached to protected REST (`/api/device/status`, `/api/analytics/export-csv`), inline wrong-password error, dashboard reached.
- **Token expiry → relogin:** revoking the token server-side returns the app to the login screen (401 → unauthorized event → token cleared).

## 4. Defects found and fixed

### Defect A (blocker): public-domain login screen never appears when the auth probe is degraded

**Reproduction (run #4, pre-fix, `results/browser-results-prefix.json`, check "Auth probe returning SPA HTML still reaches login after API 401s" → FAIL `stuck without a login screen (defect)`):** when `GET /api/system/info` answers with the SPA HTML fallback instead of JSON (reverse-proxy misroute / non-ASP.NET static host — the typical bare public-domain setup), `fetchServerRootInfo()` returns `null`, App sets `authRequired=false`, and the dashboard mounts empty. Every later protected call returns 401, but:

1. `authorizedFetch` only dispatched `smarthome:unauthorized` when `res.status === 401 && accessToken && ...` — with **no stored token the event never fired**, and
2. the App's unauthorized listener only cleared the token — it never re-evaluated `authRequired`.

Result: the operator on `https://public-domain` was stuck on an empty dashboard with no way to log in — blocking use without local hardware.

**Fix:**
- `src/services/apiClient.js` — `authorizedFetch` now dispatches on **any 401** (token already empty in the no-token case) and always clears the token first.
- `src/services/apiClient.js` — `fetchServerRootInfo()` now goes through `authorizedFetch`, so a 401 probe also triggers the fallback path.
- `src/App.jsx` — the `smarthome:unauthorized` handler now also does `setAuthRequired(true)` (login becomes authoritative after any 401).
- `src/App.jsx` — probe `.then` only overwrites `authRequired` when a real root object arrives; on `null` it keeps the previous decision via functional `setAuthRequired((prev) => (prev === null ? false : prev))`, so a later 401 decision is not clobbered by a slow/failed probe.

**After fix (run #7):** check passes with `login reached (dashboard-first=true)` — the page may briefly show the dashboard while the probe is degraded, but the first API 401 now bounces the operator to the login screen.

### Defect C: hardcoded `http://{lanIp}:5173` on public HTTPS deployments

**Where:** `src/App.jsx` (network modal) and `src/components/SettingsView.jsx` (web access card) printed `http://<lan-ip>:5173` unconditionally — wrong scheme/host/port on a public HTTPS domain.

**Fix:** new pure helper `getWebAccessUrl(lanIp, location)` in `src/services/apiClient.js`:
- non-loopback host → current `location.origin` (keeps the real `https://` and port the user is browsing from);
- loopback host (`localhost`/`127.0.0.1`/`::1`) → `http://<lanIp>:5173` (Vite dev server on the LAN, same as before).

Both display sites now call the helper. The LAN backend row `http://{lanIp}:5000` (for the mobile app) is intentionally unchanged.

**Covered by unit tests** in `tests/apiClient.test.js` (5 new tests, 19 → 24 total): 401 dispatch with/without stored token, login-401 does **not** dispatch, `fetchServerRootInfo` 401 → `null` + dispatch, `getWebAccessUrl` public/loopback/LAN cases.

## 5. Files changed / created

| File | Change |
| --- | --- |
| `3-frontend-react/src/services/apiClient.js` | modified — 401 dispatch without token; probe via `authorizedFetch`; new `getWebAccessUrl` |
| `3-frontend-react/src/App.jsx` | modified — unauthorized handler sets `authRequired=true`; probe null-guard; modal URL via `getWebAccessUrl` |
| `3-frontend-react/src/components/SettingsView.jsx` | modified — web access URL via `getWebAccessUrl` |
| `3-frontend-react/tests/apiClient.test.js` | modified — 5 regression tests added |
| `3-frontend-react/evidence-https-login/mock-https-api.mjs` | new — local HTTPS mock (static dist, SPA fallback, json/html probe modes, login/status/hub/negotiate/CSV endpoints, minimal SignalR WS server, `/__control`) |
| `3-frontend-react/evidence-https-login/browser-check.mjs` | new — Edge-headless CDP harness (16 checks, JSON results, timeouts, dialog auto-dismiss) |
| `3-frontend-react/evidence-https-login/report.md` | new — this report |
| `3-frontend-react/evidence-https-login/sha256.txt` | new — SHA-256 of all files above plus results |
| `3-frontend-react/evidence-https-login/results/*` | new — `browser-results-prefix.json`, `browser-results-postfix.json`, `npm-test.log`, `npm-build.log` |

Full hash list: `sha256.txt`.

## 6. Evidence map

- `report.md` — this report.
- `sha256.txt` — SHA-256 of every changed/created file and result artifact.
- `mock-https-api.mjs`, `browser-check.mjs` — reproducible scripts (local only, no backend/VPS writes).
- `results/browser-results-prefix.json` — pre-fix run: **14/16**, defect A reproduced.
- `results/browser-results-postfix.json` — post-fix run: **16/16**, all checks green.
- `results/npm-test.log`, `results/npm-build.log` — final 24/24 tests and build on the exact source under commit.

Reproduce: `npm ci && npm test && npm run build`, export the PFX to `%TEMP%\smarthome-stage6-mock.pfx` (or `dotnet dev-certs https -ep <path> -p stage6-mock-dev`), then `node evidence-https-login/browser-check.mjs`.

## 7. Explicit limits and classification

- **Local mock, not the real backend:** the mock mirrors `docs/MQTT_API_CONTRACT.md` endpoint shapes and implements JSON/HTML probe modes, but it is not the ASP.NET Core app, has no real auth-disabled mode (`authRequired:false` was not exercised), and `operator`/`Stage6!pass` are mock-only credentials.
- **Certificate trust not verified:** the mock uses a self-signed certificate and Edge was launched with `--ignore-certificate-errors --allow-insecure-localhost`. Certificate chaining/CA trust for a real public domain (Let's Encrypt etc.) remains **not verified**.
- **Probe-HTML behavior:** on a degraded probe the user briefly sees the dashboard before the first 401 redirects to login (`dashboard-first=true`); eliminating the flash entirely would require a stricter probe contract (e.g., treating HTML as "unknown" and requiring login first) — left as-is to avoid locking out legitimately auth-disabled deployments.
- **No hardware, no VPS:** no ESP32, no MQTT broker, no physical LAN phone, no production server was touched. The LAN phone URL is unit-tested only; device-level acceptance and full-project integration remain **not verified** (`reported` only) and are owned by the coordinator.
- **Status:** code + 24 tests + build + 16/16 browser checks pass on branch `khoa-sky/stage6-web`; commit performed on this branch only, no push/merge/deploy.

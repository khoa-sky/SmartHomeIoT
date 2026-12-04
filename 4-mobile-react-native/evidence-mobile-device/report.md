# Mobile Runtime Verification Report — SmartHomeIoT (`4-mobile-react-native`)

> Task spec: "Mobile runtime verification, helper tests, and Android/iOS export (4-mobile-react-native)"
> Worktree: `C:/Users/Admin/orca/workspaces/SmartHomeIoT/mobile-device` (local machine checkout)
> Branch: `team/mobile-device` @ `15d50d5`
> Task IDs in tracker: `MOB-001` (đồng bộ URL/không trùng log/biểu đồ — phần nền của run này)
> Backend under test: `http://127.0.0.1:5199` (isolated PostgreSQL `smarthome_ui_test` :55442, MQTT loopback `127.0.0.1:1`)

---

## 1. Environment findings (honest, recorded, NOT faked)

| Check | Result | Evidence |
|---|---|---|
| `adb` / `adb.exe` on host | **NOT FOUND** | `adb: The term 'adb' is not recognized...` (raw log `07-device-environment.log`) |
| Android SDK (`ANDROID_HOME` / `ANDROID_SDK_ROOT` / `ANDROID_HOME_ANDROID` / `ANDROID_SDK`) | **ALL EMPTY / NOT SET** | raw log `07` |
| Candidate Android SDK roots (`C:\Users\Admin\AppData\Local\Android\Sdk`, `C:\Android\Sdk`, …) | **ALL NOT EXISTING** | raw log `07` |
| `emulator`, `avdmanager`, `sdkmanager` | **NOT FOUND** | raw log `07` |
| Android `platforms` / `system-images` | **NOT INSTALLED** (cannot verify further — no SDK) | raw log `07` |
| Xcode / `xcrun` / `xcodebuild` / iOS simulator | **NOT FOUND** | raw log `07` (host is Windows `win32`; iOS simulator not installable/runnable here) |
| Physical device (adb-connected) | **BLOCKED — cannot check** | no `adb` binary on host |
| Java runtime | FOUND `java.exe` 21.0.8.0 (required by Gradle builds when SDK is later present) | raw log `07` |
| Node / npm / npx | FOUND `node.exe` 24.21.0.0, `npm.ps1` 11.19.0, `npx.ps1` | raw log `08-versions.log` |

**Honest blockers recorded for this run:**
- Android runtime verification (emulator **or** physical device): **BLOCKED** — no Android SDK/platform-tools/emulator on this host, no `adb`.
- iOS runtime verification: **BLOCKED** — no Xcode/iOS simulator on this Windows host.
- Physical phone runtime testing: **BLOCKED** — no adb to enumerate/attach devices.

No device or emulator acceptance was claimed or simulated anywhere.

## 2. Baseline checks (exit codes captured)

| Step | Command | Exit code | Result |
|---|---|---|---|
| Dependency install | `npm ci` (in `4-mobile-react-native`) | `0` | OK — 489 packages added / 490 audited (log `00-npm-ci.log`) |
| Helper unit tests | `npm test` → `node --test "__tests__/*.test.mjs"` | `0` | **PASS — 18/18 tests, 0 fail** (log `02-npm-test.log`) |
| JS bundle export (Android) | `npx expo export --platform android --output-dir evidence-mobile-device/export-android` | `0` | **PASS** (log `03-expo-export-android.log`) |
| JS bundle export (iOS) | `npx expo export --platform ios --output-dir evidence-mobile-device/export-ios` | `0` | **PASS** (log `04-expo-export-ios.log`) |

npm audit note (non-blocking for this run): 4 vulnerabilities reported (3 moderate, 1 critical) after `npm ci`.

Versions (`08-versions.log`): node `v24.21.0`, npm `11.19.0`, `npx expo --version` `58.1.23`, local `expo` package `58.0.26`, local bin `58.1.21`, `react-native` `0.88.1`, `react` `19.3.0`.

## 3. Runtime verification against live test backend `http://127.0.0.1:5199`

### 3.1 REST endpoints (all via mobile-side helper layer logic, executed with real HTTP against the backend)

| Endpoint | Result |
|---|---|
| `GET /` (root info) | **HTTP 200** |
| `GET /api/device/status` | **HTTP 200** — 15-field `Telemetry` shape present (`temp, hum, soil, flame, fireAlert, pir, pirLocked, rain, servoAngle, servoMode, lightOn, redLedOn, pumpOn, pumpLocked, pumpCount`) + `online`, `lastUpdated` |
| `GET /api/device/connection` | **HTTP 200** — broker info (`brokerConnected:false`, isolated broker `127.0.0.1:1`, topics `smarthome/test-ui-20261204/...`) |
| `GET /api/analytics/summary` | **HTTP 200** — summary fields incl. `maxTemp/minTemp/avgTemp/avgHum/avgSoil/totalPumpRuns/estimatedWaterMl/totalPirDetections/totalRainEvents/totalFireAlerts` |
| `GET /api/analytics/history?limit=50` | **HTTP 200** — `[]` (no samples yet in isolated DB) |
| `GET /api/analytics/history?limit=30` | **HTTP 200** — `[]` |
| `GET /api/analytics/logs?category=ALL&limit=100` | **HTTP 200** — event logs (`id, timestamp, category, source, message`) |
| `GET /api/analytics/export-csv` | **HTTP 200** — `content-type: text/csv; charset=utf-8`, **UTF-8 BOM** present, Vietnamese header + data rows (19 lines in captured response) |
| `DELETE /api/analytics/logs` | **HTTP 405** — backend on integration branch not yet exposes DELETE; mobile handles via `{ supported: false }` fallback (documented in `mobileApi.js`) |

Raw REST + SignalR verification log: `evidence-mobile-device/raw-logs/05-rest-signarl-verification.log`.

### 3.2 SignalR hub (`http://127.0.0.1:5199/hubs/smarthome`)

- `POST /hubs/smarthome/negotiate?negotiateVersion=1` → **HTTP 200** with `connectionId`, `connectionToken`, `availableTransports` (`WebSockets: Text/Binary`, `ServerSentEvents: Text`, `LongPolling: Text/Binary`).
- Actual client (Node `@microsoft/signalr`, same builder config as app: `withUrl(..., { withCredentials: false }).withAutomaticReconnect([0,1500,3000,5000 }).configureLogging(LogLevel.None/ Debug in check)`) → `SIGNALR_CONNECTED`, WebSocket transport selected, server handshake complete, clean stop afterwards.
  - Raw log: `evidence-mobile-device/raw-logs/06-signalr-runtime-check.log` (connection succeeded against live backend, then stopped cleanly).
- Reconnect handling: app registers `onreconnecting` / `onreconnected` / `onclose` and schedules retry via `reconnectTick` after ~3.5–4s; automatic reconnect intervals `[0, 1500, 3000, 5000]` configured in `App.js`. **Runtime drop-test not executable here (no device); transport-level connect verified live.**

### 3.3 URL normalization (mobile helpers vs test backend)

Using the real helper modules (`serverUrl.js`, `mobileApi.js`) with the live test backend:

| Input | Resolved base / signalr / CSV |
|---|---|
| `http://127.0.0.1:5199` | base `http://127.0.0.1:5199`, hub `http://127.0.0.1:5199/hubs/smarthome`, csv `http://127.0.0.1:5199/api/analytics/export-csv` |
| `http://127.0.0.1:5199/` | base `http://127.0.0.1:5199`, hub `http://127.0.0.1:5199/hubs/smarthome`, csv `http://127.0.0.1:5199/api/analytics/export-csv` |
| `127.0.0.1:5199` | base `http://127.0.0.1:5199`, … |
| `localhost:5199` | base `http://localhost:5199`, … |
| `192.168.1.104` (LAN) | base `http://192.168.1.104:5000`, hub `/hubs/smarthome`, csv `/api/analytics/export-csv` (LAN default port 5000 applied) |
| `https://smarthome.example.com` | base `https://smarthome.example.com`, … (public → https) |

Raw URL-resolution log: `evidence-mobile-device/raw-logs/09-mobile-url-resolution.log`.

## 4. Logic verification — dedup / chart 30-50 / CSV / vibration-fire-alert

| Logic | Verdict | How verified |
|---|---|---|
| Log deduplication (`mergeEventLogs`, id + content keys, newest-wins) | **PASS** | unit tests: `eventDedup.test.mjs` — 5/5 pass |
| History dedup / same-second REST+SignalR collapse (`mergeHistorySamples`, sort asc, keep last N) | **PASS** | unit tests — `t:<epochSec>` key collapse, 50-sample cap, sort |
| Chart 30/50 point limit | **PASS** | unit tests — `mergeHistorySamples(...,50)` keeps 50; `visibleHistory.slice(-sampleLimit)` with switcher 30/50; 30/50 slices verified in tests |
| CSV export URL/handling | **PASS (URL) / live 200 (backend)** | helper `getMobileExportCsvUrl` → `/api/analytics/export-csv`; live backend returned `text/csv` + UTF-8 BOM |
| Vibration / fire-alert logic | **PASS (static + code-level)** | `App.js` fire-vibration effect (pattern `[0,450,220,450]`, retrigger interval 1600ms, cancel on dismiss/disable); `FireAlertModal` visibility/dismiss/toggle-vibration; sticky strip when dismissed; Settings row for toggle. Live device vibration **BLOCKED** (no device). |

**Genuine client-side bug reproduction:** **NONE** found during this run. All helper unit tests pass, URL resolution verified, backend responses conform to the 15-field `Telemetry` / 5-command contract, dedup/chart/limits logic covered by passing unit tests. **No source files were modified** in this task → no fix + test update was required.

## 5. Explicitly distinguished outcomes

| Artifact | Status |
|---|---|
| **JS / Hermes JS bundle export** (Android) | ✅ **PASS** — `evidence-mobile-device/export-android/_expo/static/js/android/AppEntry-a64525a725c3ba04ea842b46bcb2b8bb.hbc` (1.7 MB) + `metadata.json` + `assets\<hash>.jpg` |
| **JS / Hermes JS bundle export** (iOS) | ✅ **PASS** — `evidence-mobile-device/export-ios/_expo/static/js/ios/AppEntry-3215a92b52c92a8ddd520d833c544d7d.hbc` (1.7 MB) + `metadata.json` + `assets\<hash>.jpg` |
| **Installable APK/IPA** | ⛔ **NOT BUILT** — no EAS build, no Gradle assemble, no Xcode build ran in this session. The `.hbc` files are **JS bundles**, not installable APKs/IPAs. |
| **Android emulator** | ⛔ **BLOCKED** — no Android SDK/platform-tools/emulator on host. |
| **Physical phone (Android/iOS)** | ⛔ **BLOCKED** — no adb / no connected device. |

Note: a project-local `4-mobile-react-native/dist/` exists from earlier work but is git-ignored; this run wrote exports into `evidence-mobile-device/export-android` and `evidence-mobile-device/export-ios`.

## 6. Evidence files

- `evidence-mobile-device/report.md` (this file)
- `evidence-mobile-device/sha256.txt`
- `evidence-mobile-device/raw-logs/00-npm-ci.log`
- `evidence-mobile-device/raw-logs/01-rest-endpoints.log`
- `evidence-mobile-device/raw-logs/02-npm-test.log`
- `evidence-mobile-device/raw-logs/03-expo-export-android.log`
- `evidence-mobile-device/raw-logs/04-expo-export-ios.log`
- `evidence-mobile-device/raw-logs/05-rest-signarl-verification.log`
- `evidence-mobile-device/raw-logs/06-signalr-runtime-check.log`
- `evidence-mobile-device/raw-logs/07-device-environment.log`
- `evidence-mobile-device/raw-logs/08-versions.log`
- `evidence-mobile-device/raw-logs/09-mobile-url-resolution.log`
- `evidence-mobile-device/export-android/` (bundle + metadata + asset)
- `evidence-mobile-device/export-ios/` (bundle + metadata + asset)

## 7. Blockers / limits (honest)

1. No Android SDK / adb / emulator / physical device on host → runtime on device **not** executed (blocked).
2. No Xcode / iOS simulator on Windows host → iOS runtime **not** executed (blocked).
3. Live SignalR runtime connect executed via the same JS client stack against the C# backend — **connect OK**; device-side auto-reconnect drop test still pending device availability.
4. npm audit: 3 moderate + 1 critical findings (informational for this verification run).
5. Backend still reports `brokerConnected:false` / ESP32 offline in isolated test env (MQTT loopback :1) — hardware-side flow not executed in this session.

## 8. Conclusion

- `npm test`: **18/18 PASS** (exit 0).
- Expo export Android + iOS: **exit 0**, Hermes JS bundles produced (hashes recorded in `sha256.txt`).
- REST (7 endpoints) + SignalR negotiate/WS connect + URL normalization: **PASS** against `http://127.0.0.1:5199`.
- Dedup / chart 30-50 / CSV / vibration-fire-alert: **PASS** via unit + static + live checks; **no genuine client bug reproduced**.
- **APK/IPA / emulator / physical phone**: **BLOCKED** by host environment — not claimed, not faked.

---

*Report generated during task execution on 2026-12-04. No git commit / push / merge performed.*

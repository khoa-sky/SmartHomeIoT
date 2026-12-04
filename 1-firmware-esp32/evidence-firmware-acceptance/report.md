# FW-002 Firmware Acceptance — Static Audit & Test-Pack Report

## 1) Metadata

- **Task:** FW-002 firmware acceptance preparation, static contract audit, and hardware blocker report
- **Date:** 2026-12-04
- **Workspace:** `C:\Users\Admin\orca\workspaces\SmartHomeIoT\firmware-acceptance`
- **Branch:** `team/firmware-acceptance`
- **HEAD:** `15d50d5f4274fcd0497fb644e0e6f0cdea297438`
- **Scope guardrails respected:**
  - Edited only under `1-firmware-esp32/` (evidence files). No other source dirs touched.
  - No `git commit`, no `git push`, no `git merge`.
  - No MQTT commands sent to any real hardware or public broker.
  - No firmware source code modified; no unverified hardware constants/pins/timing changed.
  - No hardware test marked as passed.

## 2) Environment & toolchain check (real)

Raw log: `1-firmware-esp32/evidence-firmware-acceptance/env-check.log`

| Check | Result |
|---|---|
| COM/serial ports (`[System.IO.Ports.SerialPort]::GetPortNames()`) | **None detected** |
| `arduino-cli` | **NOT FOUND** |
| `pio` / `platformio` | **NOT FOUND** |
| `esptool.py` | **NOT FOUND** |
| `python` | FOUND — `Python 3.14.5` (`C:\Users\Admin\AppData\Local\Programs\Python\Python314\python.exe`) |
| `pip` | FOUND — `pip 26.1.1` |
| `git` | FOUND — `git version 2.55.0.windows.5` |
| Python packages (esptool/platformio/pyserial) | **None matching** |
| OS / shell | Microsoft Windows NT 10.0.26300.0 / PowerShell 5.1.26100.9818 |

## 3) Static contract audit (real, source-based)

Audit artifact: `1-firmware-esp32/evidence-firmware-acceptance/audit-matrix.md`

### 3.1 Telemetry (15/15 fields) — PASS (static)

Verified against `SmartHome_ESP32_WiFi_MQTT.ino` `guiTelemetryMqtt()` (lines ~594-610) and contract `docs/MQTT_API_CONTRACT.md`:

`temp, hum, soil, flame, fireAlert, pir, pirLocked, rain, servoAngle, servoMode, lightOn, redLedOn, pumpOn, pumpLocked, pumpCount`

- All 15 keys present with exact contract names.
- Types/formats match contract intent (numeric/bool/string as specified). Minor note: `hum` serialized with `%.0f` (numeric, no decimal digits) — not a contract name/type violation.
- Publish topic matches: `smarthome/khoa2026/telemetry`.
- Publish behavior matches: every ~1000 ms + immediate publish on state change (`canGuiCapNhatNgay`).

### 3.2 Commands (5/5 groups) — PASS (static)

Verified in `xuLyLenhMqtt()` (lines ~470-536), topic `smarthome/khoa2026/command`:

| Command | Values verified | Static result |
|---|---|---|
| `LIGHT` | `ON`, `OFF`, `TOGGLE` | PASS |
| `PIR_LOCK` | `LOCK`, `UNLOCK`, `TOGGLE` | PASS |
| `SERVO` | `AUTO`, `OUT`, `IN` | PASS |
| `PUMP` | `START`, `STOP`, `UNLOCK` | PASS |
| `ALARM_TEST` | `ON`, `OFF` | PASS |

Behavior notes (no code change): `PUMP START` also clears lock/resets count when locked/at max (superset of contract); command parser is case-insensitive and tolerates boolean tokens for some commands.

### 3.3 Autonomous / offline-first / safety logic — PASS (static)

| Safety rule | Static evidence | Result |
|---|---|---|
| Fire blocks pump start | `PUMP START` guarded by `!coLua` (line ~509); auto-start guarded by `!coLua` (line ~343) | PASS (static) |
| Fire stops running pump | `BOM_CHAY` state: `if (coLua || timeout) tatBom()` (line ~346) | PASS (static) |
| Dry soil auto-water | `<30%` confirmed 3 samples (`SO_LAN_DAT_KHO_XAC_NHAN=3`), auto-start when not locked/fire (lines ~43-46,301-314,343) | PASS (static) |
| Pump 2.5s / rest 12s / lock after 5 | `TG_BOM_CHAY=2500`, `TG_BOM_NGHI=12000`, `SO_LAN_TUOI_TOI_DA=5` (lines ~47-49,316-357) | PASS (static) |
| Rain auto-retract servo (165°) | Rain confirmed 3 reads -> `coMua=true`; AUTO mode sets `GOC_THU_DO=165` when raining, `GOC_PHOI_DO=15` when dry (lines ~51-53,245-267) | PASS (static) |
| Physical button IO25 short/long press | Short `<1200ms` toggles light (and 5s PIR suppress on OFF); long `>=1200ms` toggles PIR lock with beep (lines ~54,207-236) | PASS (static) |
| Offline-first (Wi-Fi down) | Loop runs local control regardless of network; `capNhatWiFiVaMqtt()` is non-blocking, returns early on Wi-Fi loss, throttles reconnect 5s, CONNACK timeout 4s, PINGREQ 15s (lines ~611-676,730-733,746-769) | PASS (static) |

## 4) Discrepancies / risks (reported, no fixes applied)

1. `hum` uses `%.0f` formatting (integer-looking float). Minor serialization style difference.
2. `PUMP START` also unlocks/resets count (superset). Confirm intended behavior during hardware test.
3. Offline firmware variant (`SmartHome_ESP32_Offline.ino`) has no MQTT telemetry/command path (by design) — not FW-002 runtime target.
4. Blocking `delay()` used for buzzer/boot/LCD-recovery feedback (short, but pauses loop). Observe during runtime.
5. Wi-Fi credentials are placeholders in source — runtime MQTT test requires a local test configuration (out of scope; not modified).
6. No TLS (port 1883 plaintext) — documented future item, not a current contract mismatch.

No unverified hardware constants, pin mappings, or timing values were changed.

## 5) FW-002 test pack prepared (ready to execute)

Artifact: `1-firmware-esp32/evidence-firmware-acceptance/fw002-test-pack.md`

Contents delivered:
- Pre-flight checklist (board/COM/flash/tool/firmware SHA256/Wi-Fi/MQTTX).
- MQTTX setup (broker, port, topics, MQTT 3.1.1).
- JSON payloads for **all 5 command groups** (all contract values): LIGHT (3), PIR_LOCK (3), SERVO (3), PUMP (3), ALARM_TEST (2).
- JSON payloads for **6 telemetry scenarios**: D1 normal, D2 PIR motion, D3 PIR locked, D4 rain/servo retract, D5A dry soil pumping 1/5, D5B pump locked 5/5, D6 fire emergency.
- Serial monitor checklist (S1-S8).
- FW-002 runtime case matrix (FW2-01..FW2-15) covering telemetry shape, all commands, fire-pump safety, soil cycle/lock/recovery, rain servo, button short/long, offline-first, reconnect.
- Detailed offline-first test steps.
- Empty Pass/Fail/Log recording template + incident log + sign-off summary.

## 6) Explicit blockers (runtime not executed)

- **No COM/serial port detected** — no physical ESP32 board connected/visible.
- **No firmware flash toolchain** — `arduino-cli`, `pio`/`platformio`, `esptool.py` not installed.
- **No physical Vietduino ESP32 + sensors/actuators** available in this environment.
- **Wi-Fi credentials are placeholders** in firmware source; cannot validate real MQTT connect without local config (not changed per scope).
- **No MQTT runtime verification performed** (no broker interaction from this audit session).

**Runtime acceptance status:** NOT RUN / BLOCKED. Static audit does not substitute for physical FW-002 pass.

## 7) Evidence index

| File | Purpose |
|---|---|
| `1-firmware-esp32/evidence-firmware-acceptance/env-check.log` | Raw environment/toolchain/COM check log |
| `1-firmware-esp32/evidence-firmware-acceptance/firmware-sha256.txt` | SHA256 manifest for audited files and evidence artifacts |
| `1-firmware-esp32/evidence-firmware-acceptance/audit-matrix.md` | Static telemetry/command/safety audit matrix with code line evidence |
| `1-firmware-esp32/evidence-firmware-acceptance/fw002-test-pack.md` | Ready-to-execute FW-002 test pack + recording templates |
| `1-firmware-esp32/evidence-firmware-acceptance/report.md` | This report |

## 8) Final verdict

- **Static contract audit:** PASS (15/15 telemetry fields, 5/5 command groups, safety/offline-first logic present in code).
- **Hardware/runtime FW-002 acceptance:** **BLOCKED / NOT EXECUTED** (no board, no COM port, no flash toolchain, no real Wi-Fi credentials).
- **Next action (for hardware owner):** connect Vietduino ESP32, flash `SmartHome_ESP32_WiFi_MQTT.ino`, configure real 2.4GHz Wi-Fi, run `fw002-test-pack.md` cases FW2-01..FW2-15, and record Pass/Fail evidence before claiming FW-002 pass.

# Firmware Stage 6 - TLS Configuration & Compile-Ready Evidence

## 1. Metadata

- **Task:** Prepare ESP32 firmware configuration for broker TLS on a public VPS; re-check the 15 telemetry fields and 5 commands against the MQTT contract; verify the certificate/credentials provisioning path; compile with the available toolchain; add a safe COM/hardware handoff checklist.
- **Branch:** `khoa-sky/stage6-firmware-ready`
- **Base commit:** `99722d8` (Prepare Stage 6 secure remote access and deployment)
- **Worktree:** `stage6-firmware-ready`
- **Date:** 2026-12-08 (local +07:00)
- **Scope:** `1-firmware-esp32/` plus firmware-specific hardware/MQTT docs only.
- **Commit SHA:** recorded by the dispatcher in the completion message (this report is part of that same change set; use `git log -1 --format=%H`).

### Guardrails respected

- No `deploy/`, `2-backend-csharp/`, `3-frontend-react/`, `4-mobile-react-native/` and no `docs/progress/` edits.
- No real credentials, broker CA, or IP address written or committed.
- No firmware behavior, pinout, 15-field payload, or 5-command payload changed.
- No firmware flashed, no COM port opened for upload, no MQTT connection made, **no physical/hardware acceptance claimed**.

## 2. Environment & toolchain (real, this machine)

Raw log: `1-firmware-esp32/evidence-firmware-ready-stage6/env-check.txt`

| Check | Result |
|---|---|
| OS / PowerShell | Windows NT 10.0.26300.0 / PowerShell 5.1.26100.9818 |
| `arduino-cli` | **1.6.0** (installed via `winget --id ArduinoSA.CLI`; it was missing on this machine) |
| ESP32 core | `esp32:esp32 3.3.12` (already installed under `%LOCALAPPDATA%\Arduino15`) |
| FQBN | `esp32:esp32:esp32` (ESP32 Dev Module / Vietduino ESP32 N16) |
| Libraries | `DHT20 0.3.3`, `LiquidCrystal I2C 1.1.2` |
| COM ports | COM3, COM4 detected; **device identity not verified**, no upload attempted |

> Note: toolchain (gcc/esptool) and core were preinstalled; only the `arduino-cli` frontend was added so the existing core could be driven. No other project tools were changed.

## 3. What was found

1. **TLS is already implemented in firmware** (added in base commit `99722d8`), but `docs/FIRMWARE_ACCEPTANCE_CHECKLIST.md` still described TLS as an unimplemented "future" item. That section was corrected.
2. **Telemetry: 15/15 fields** match `docs/MQTT_API_CONTRACT.md` exactly: `temp, hum, soil, flame, fireAlert, pir, pirLocked, rain, servoAngle, servoMode, lightOn, redLedOn, pumpOn, pumpLocked, pumpCount`.
3. **Commands: 5/5 groups** match the contract with every `value`: `LIGHT (ON/OFF/TOGGLE)`, `PIR_LOCK (LOCK/UNLOCK/TOGGLE)`, `SERVO (AUTO/OUT/IN)`, `PUMP (START/STOP/UNLOCK)`, `ALARM_TEST (ON/OFF)`.
4. **TLS provisioning path** is coherent: `#include <WiFiClientSecure.h>`, `SMARTHOME_MQTT_USE_TLS`, `SMARTHOME_MQTT_CA_CERT`, `secureClient.setCACert(...)`, `secureClient.connect(...)`, NTP gate (`configTime`, `time(nullptr)`), and a guard that refuses TLS when CA is empty or user/password missing.
5. **Secret hygiene**: `secrets.h` is absent from checkout and Git-ignored; `secrets.example.h` holds only placeholders; no IPv4 literal in firmware or example.
6. Default build (no `secrets.h`) stays plaintext `broker.emqx.io:1883` for local testing only; public-VPS deployment must use `secrets.h` with TLS `8883`. This is documented in the handoff checklist.

## 4. Reproducible checks (exact commands)

From repo root:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\1-firmware-esp32\verify_firmware_contract.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File .\1-firmware-esp32\compile_firmware.ps1 -TlsProbe
```

Observed results (captured logs):

| Check | Result | Log |
|---|---|---|
| Static MQTT/TLS contract check | `STATIC_CONTRACT_CHECK=PASS (53 checks)`, exit 0 | `static-contract-check.log` |
| Compile, plaintext fallback | `COMPILE_PLAINTEXT=PASS` — 1,034,687 B (78%) flash, 49,476 B (15%) RAM | `compile-check.log` |
| Compile, TLS probe (placeholder `secrets.h`) | `COMPILE_TLS_PROBE=PASS` — 1,049,693 B (80%) flash, 49,812 B (15%) RAM | `compile-check.log` |

The TLS probe copies the sketch to a temp folder and adds a placeholder `secrets.h` there (TLS on, port 8883, fake CA) — it never writes a secret into the repository.

## 5. Exact remaining device steps (not executed here)

1. Stand up a private MQTT broker with TLS `8883`, auth on, anonymous off, and two ACL-scoped accounts (device vs backend) — see `HANDOFF_CHECKLIST.md` section 2.
2. Obtain the broker root CA PEM.
3. Locally: `Copy-Item secrets.example.h secrets.h`, then fill Wi-Fi 2.4 GHz, broker hostname (no IP), port `8883`, device user/password, CA PEM, `USE_TLS true`.
4. Confirm `git check-ignore` sees `secrets.h`; keep it out of Git.
5. Run both scripts above; both must PASS.
6. Wire per `docs/HARDWARE_PINOUT.md`, confirm the correct COM port, and flash with `arduino-cli` (FQBN `esp32:esp32:esp32`; N16 flash size if applicable).
7. Serial `115200` + MQTTX (TLS + CA + device account) show `[MQTT OK]` and the full 15-field payload.
8. Execute the runtime checklist (TLS handshake timing, all 5 commands, offline/reconnect, fire/pump safety) and store evidence (log/photo/video, timestamp, SHA256, COM, broker/tenant, no secrets).

## 6. Non-claims

- Static inspection and compile success do **not** prove runtime behavior, TLS handshake, ACL behavior, or hardware acceptance.
- COM3/COM4 presence does not prove a Vietduino ESP32 is attached; no upload was attempted.
- The pre-existing `1-firmware-esp32/evidence-firmware-acceptance/` folder predates the TLS change (its firmware SHA differs) and is left untouched as historical evidence.

## 7. Evidence index

| File | Purpose |
|---|---|
| `env-check.txt` | Machine/toolchain/core/library/COM snapshot |
| `static-contract-check.log` | Full output of `verify_firmware_contract.ps1` |
| `compile-check.log` | Full output of `compile_firmware.ps1 -TlsProbe` |
| `sha256.txt` | SHA256 + size manifest of firmware, docs, scripts, logs |
| `../verify_firmware_contract.ps1` | Reusable static MQTT/TLS contract checker |
| `../compile_firmware.ps1` | Reusable arduino-cli compile checker (+ TLS probe) |
| `../HANDOFF_CHECKLIST.md` | TLS provisioning + safe COM/hardware handoff checklist |
| `report.md` | This report |

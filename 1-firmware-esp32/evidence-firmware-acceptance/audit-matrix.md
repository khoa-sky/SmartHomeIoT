# FW-002 Static Contract Audit Matrix

- **Audit date:** 2026-12-04
- **Branch / HEAD:** `team/firmware-acceptance` / `15d50d5f4274fcd0497fb644e0e6f0cdea297438`
- **Scope:** Static source/doc audit only. No hardware connected, no MQTT traffic sent, no firmware flashed, no runtime tests executed.
- **Audited sources:**
  - `1-firmware-esp32/SmartHome_ESP32_WiFi_MQTT/SmartHome_ESP32_WiFi_MQTT.ino` (primary FW-002 target)
  - `1-firmware-esp32/SmartHome_ESP32_Offline/SmartHome_ESP32_Offline.ino` (offline reference)
  - `docs/MQTT_API_CONTRACT.md`
  - `docs/FIRMWARE_ACCEPTANCE_CHECKLIST.md`
  - `docs/HARDWARE_PINOUT.md`

## 1) Telemetry contract (15 fields) — `TOPIC_TELEMETRY = "smarthome/khoa2026/telemetry"`

Source of truth: `guiTelemetryMqtt()` in `SmartHome_ESP32_WiFi_MQTT.ino` (lines ~594-610). Publish cadence: every 1000 ms or immediately on state change (`canGuiCapNhatNgay`) (lines ~666-670).

| # | Field | Contract type | Contract meaning | Firmware expression / source | JSON key in code | Type/format in code | Match | Evidence (file:line) | Notes |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `temp` | float | DHT20 temperature (°C) | `nhietDo` from `dht20.getTemperature()` | `temp` | `%.1f` (numeric float) | PASS (static) | WiFi_MQTT.ino:362-365,598,606 | Updated every ~1500ms when not pumping/LCD-recovering (377-387). |
| 2 | `hum` | float | DHT20 humidity (%) | `doAmKhi` from `dht20.getHumidity()` | `hum` | `%.0f` (numeric, no decimals) | PASS (static, minor note) | WiFi_MQTT.ino:362-365,598,607 | Contract states float; code serializes as whole number (e.g. `65`). Value is numeric JSON, not quoted. No contract name mismatch. |
| 3 | `soil` | int | Soil moisture 0-100% (LM393 IO35) | `phanTramDat = constrain(map(rawDat,4095,1300,0,100),0,100)` | `soil` | `%d` | PASS (static) | WiFi_MQTT.ino:302-305,598,607 | Thresholds: dry `<30`, wet `>=40` (43-45,310-314). |
| 4 | `flame` | int | Flame sensor ADC (IO34), `<15` means fire | `giaTriLua = docTrungBinh(FLAME_PIN,8)` | `flame` | `%d` | PASS (static) | WiFi_MQTT.ino:188-190,598,607 | `NGUONG_LUA=15` (40). |
| 5 | `fireAlert` | bool | `true` during fire alarm (`coLua`) | `coLua` | `fireAlert` | `%s` `"true"/"false"` | PASS (static) | WiFi_MQTT.ino:191-206,601,607 | Confirm 1s (`TG_XAC_NHAN_LUA=1000`), hold 3s (`TG_GIU_BAO=3000`). |
| 6 | `pir` | bool | `true` when PIR detects motion (IO27) | `coNguoi` (read in loop) | `pir` | `%s` `"true"/"false"` | PASS (static) | WiFi_MQTT.ino:750,602,608 | `coNguoi = (digitalRead(PIR_PIN)==HIGH)`. |
| 7 | `pirLocked` | bool | `true` when PIR is locked (away mode) | `khoaPIR` | `pirLocked` | `%s` `"true"/"false"` | PASS (static) | WiFi_MQTT.ino:110-126,602,608 | Locked by long-press IO25 or MQTT `PIR_LOCK`. |
| 8 | `rain` | bool | `true` when rain confirmed (IO23) | `coMua` | `rain` | `%s` `"true"/"false"` | PASS (static) | WiFi_MQTT.ino:245-267,602,608 | Confirmed after 3 consecutive wet reads; clears after 2s dry (`TG_CHO_HET_MUA=2000`). |
| 9 | `servoAngle` | int | Current servo angle: 15 (out) or 165 (in) | `gocServoHienTai` | `servoAngle` | `%d` | PASS (static) | WiFi_MQTT.ino:153-162,603,609 | `GOC_PHOI_DO=15`, `GOC_THU_DO=165` (51-52). |
| 10 | `servoMode` | string | `"AUTO"` / `"OUT"` / `"IN"` | `svMode` derived from `servoMode` enum | `servoMode` | `\"%s\"` | PASS (static) | WiFi_MQTT.ino:67,594-596,603,609 | Enum `SERVO_AUTO/SERVO_FORCE_OUT/SERVO_FORCE_IN` (67). |
| 11 | `lightOn` | bool | Living-room white light (IO32) on | `denBat` | `lightOn` | `%s` `"true"/"false"` | PASS (static) | WiFi_MQTT.ino:104-108,604,610 | Controlled by button/PIR/MQTT. |
| 12 | `redLedOn` | bool | Red alarm LEDs (IO14) active | `denDoBat` | `redLedOn` | `%s` `"true"/"false"` | PASS (static) | WiFi_MQTT.ino:285-300,604,610 | On during fire/test alarm (follows buzzer blink) or blinks 250ms during pump. |
| 13 | `pumpOn` | bool | Pump relay (IO26) running | `(bomState == BOM_CHAY)` | `pumpOn` | `%s` `"true"/"false"` | PASS (static) | WiFi_MQTT.ino:64,339-357,605,610 | True only in `BOM_CHAY` state. |
| 14 | `pumpLocked` | bool | Pump locked after 5 failed soak cycles | `khoaBom` | `pumpLocked` | `%s` `"true"/"false"` | PASS (static) | WiFi_MQTT.ino:85,310-321,605,610 | Set when `soLanTuoi >= 5`; cleared on wet soil `>=40%` or `PUMP UNLOCK`/`START` reset path. |
| 15 | `pumpCount` | int | Consecutive watering count 0-5 | `soLanTuoi` | `pumpCount` | `%d` | PASS (static) | WiFi_MQTT.ino:85,316-337,605,611 | Incremented at pump start; reset on wet soil or unlock. |

**Telemetry field count check:** 15/15 present. No extra/missing/renamed fields found in `guiTelemetryMqtt()`.

## 2) Command contract (5 groups) — `TOPIC_COMMAND = "smarthome/khoa2026/command"`

Source of truth: `xuLyLenhMqtt()` (lines ~470-536). Matching is case-insensitive (`upper = json; upper.toUpperCase()`). Commands are parsed by substring match on JSON content.

| # | `cmd` | Contract `value`s | Handled in code | Behavior (code) | Match | Evidence (file:line) | Notes |
|---|---|---|---|---|---|---|---|
| 1 | `LIGHT` | `ON` / `OFF` / `TOGGLE` | Yes: `ON`/`TRUE`, `OFF`/`FALSE`, `TOGGLE` | ON -> `datTrangThaiDen(true)`; OFF -> `datTrangThaiDen(false)` (sets 5s PIR-suppress timer); TOGGLE -> flips `denBat` | PASS (static) | WiFi_MQTT.ino:476-480,104-108 | Also accepts `TRUE`/`FALSE` (tolerant superset). |
| 2 | `PIR_LOCK` | `LOCK` / `UNLOCK` / `TOGGLE` | Yes: `UNLOCK`/`FALSE`, `LOCK`/`TRUE`, `TOGGLE` | LOCK -> `datCheDoKhoaPIR(true)`: turns light off + 300ms long beep; UNLOCK -> `datCheDoKhoaPIR(false)`: 2 short beeps; TOGGLE flips | PASS (static) | WiFi_MQTT.ino:481-485,110-126 | Also accepts `TRUE`/`FALSE`. Buzzer feedback matches contract. |
| 3 | `SERVO` | `AUTO` / `OUT` / `IN` | Yes | OUT -> force `GOC_PHOI_DO=15`, mode `OUT`; IN -> force `GOC_THU_DO=165`, mode `IN`; AUTO -> mode `AUTO`, angle follows `coMua` | PASS (static) | WiFi_MQTT.ino:486-501,51-52,260-267 | PWM detached after 600ms to prevent jitter (239-243). |
| 4 | `PUMP` | `START` / `STOP` / `UNLOCK` | Yes | UNLOCK -> clears `khoaBom`, resets `soLanTuoi=0`; START -> only if `!coLua`, clears lock, resets count if >=5, starts pump if not already running; STOP -> stops if running | PASS (static) | WiFi_MQTT.ino:503-517,316-357 | **Behavior note:** `START` also clears lock/reset count (lines 509-512) in addition to starting one 2.5s cycle. This is a superset of contract "START" and does not break contract; confirm intended during hardware acceptance. |
| 5 | `ALARM_TEST` | `ON` / `OFF` | Yes: `OFF`/`FALSE`, else ON | ON -> sets `testBaoDong=true`, starts 2s timer, turns buzzer+red LEDs on; auto-off after 2000ms (285-290); OFF -> immediate stop | PASS (static) | WiFi_MQTT.ino:518-535,285-290 | Matches "2s rồi tự tắt" and immediate OFF. |

**Command group count check:** 5/5 present. No missing contract command group.

## 3) Autonomous / offline-first / safety logic audit

| Check | Expected (contract/checklist) | Code evidence | Static result | Risk / note |
|---|---|---|---|---|
| Fire blocks pump start | No pump start during fire | `PUMP START` guarded by `if (!coLua)` (509); auto pump guarded by `!coLua` (343) | PASS (static) | — |
| Fire stops running pump | Pump stops immediately on fire | `case BOM_CHAY: if (coLua || (now - tBom >= TG_BOM_CHAY)) tatBom();` (346) | PASS (static) | — |
| Dry soil auto-watering | `<30%` dry triggers watering | `NGUONG_DAT_KHO=30`; `demDatKho` increments when `<30%`; auto start when `demDatKho >= 3` (43-46,301-314,343) | PASS (static) | Requires 3 consecutive samples at 500ms interval (~1.5s). |
| Pump run/rest/lock cycle | 2.5s run, 12s rest, lock after 5 cycles | `TG_BOM_CHAY=2500`, `TG_BOM_NGHI=12000`, `SO_LAN_TUOI_TOI_DA=5` (47-49); lock at `soLanTuoi>=5` (317-321) | PASS (static) | — |
| Pump lock reset on wet soil | Soil >=40% resets lock/count | `if (phanTramDat >= NGUONG_DAT_UOT) { soLanTuoi = 0; khoaBom = false; }` (310-313) | PASS (static) | — |
| Pump lock manual unlock | `PUMP UNLOCK` resets | `khoaBom=false; soLanTuoi=0;` (505-507) | PASS (static) | — |
| Rain auto-retract servo | Rain -> servo 165° (retract) in AUTO | `coMua` confirmed after 3 reads; `servoMode==AUTO => quayServo(coMua ? GOC_THU_DO : GOC_PHOI_DO)` (245-267) | PASS (static) | Retract angle 165°, extend 15°. |
| Rain clear hysteresis | Dry for 2s before extending | `TG_CHO_HET_MUA=2000` (53), cleared when dry and timeout elapsed (255-259) | PASS (static) | — |
| Physical button IO25 short press | Short press toggles light; off locks PIR 5s | `capNhatNutBam()` (207-236): press <1200ms => `datTrangThaiDen(!denBat)`; OFF sets `tTatDenBangNut`; PIR auto-on blocked for 5000ms after button-off (270-271) | PASS (static) | "5 giây" PIR suppression confirmed by `> 5000` ms guard. |
| Physical button IO25 long press | Hold 1.2s toggles PIR lock | `TG_DE_GIU_NUT=1200` (54); when held >=1200ms calls `datCheDoKhoaPIR(!khoaPIR)` (226-229) | PASS (static) | — |
| PIR lock feedback | LOCK: 1 long beep 300ms; UNLOCK: 2 short beeps | `datCheDoKhoaPIR()` (110-126) | PASS (static) | Uses blocking `delay()` for beep (300ms / 80ms) — acceptable but briefly pauses loop; note for runtime observation. |
| Offline-first local control | Local control works without Wi-Fi | `loop()` runs sensors/actuators before/independent of MQTT; `capNhatWiFiVaMqtt()` is non-blocking and returns early when Wi-Fi down (613-618,746-769) | PASS (static) | Cannot confirm runtime without hardware. |
| Wi-Fi non-blocking | No blocking wait for Wi-Fi/MQTT | `WiFi.begin()` without wait loop; reconnect throttled 5s; CONNACK timeout 4s; no `while()` waiting for network (624-663,730-733) | PASS (static) | — |
| MQTT reconnect | Auto retry every ~5s | `tMqttReconnect` 5000ms gate (624-627) | PASS (static) | — |
| MQTT keepalive | PINGREQ every 15s | `tMqttPing >= 15000` sends PINGREQ (672-676) | PASS (static) | Keep-alive value set to 30s in CONNECT packet (647). |
| MQTT parse/subscribe | Subscribes command topic, parses PUBLISH | Subscribes `TOPIC_COMMAND` on CONNACK (554-560); parses PUBLISH payload and calls `xuLyLenhMqtt` (576-586) | PASS (static) | — |
| No hardcoded secret leak beyond placeholders | Placeholders present, not real creds | `WIFI_SSID/PASSWORD` are placeholders (14-15) | PASS (static) | **Blocker for runtime:** real Wi-Fi creds required but out of scope / must not be edited here. |

## 4) Pin/constant cross-check (static, no changes made)

| Item | HARDWARE_PINOUT / contract expectation | Firmware constant | Match |
|---|---|---|---|
| Flame | IO34 | `FLAME_PIN 34` | PASS |
| Soil | IO35 | `SOIL_PIN 35` | PASS |
| PIR | IO27 | `PIR_PIN 27` | PASS |
| Relay pump | IO26 | `RELAY_PIN 26` | PASS |
| Buzzer | IO19 | `BUZZER_PIN 19` | PASS |
| Status LED | IO18 | `LED_PIN 18` | PASS |
| Rain DO | IO23 | `RAIN_PIN 23` | PASS |
| Servo | IO33 | `SERVO_PIN 33` | PASS |
| White light | IO32 | `LIGHT_PIN 32` | PASS |
| Button | IO25 | `BUTTON_PIN 25` | PASS |
| Alarm red LED | IO14 | `ALARM_LED_PIN 14` | PASS |
| I2C SDA/SCL | IO21/IO22 | `Wire.begin(21,22)` | PASS |
| MQTT host/port | `broker.emqx.io:1883` | `MQTT_HOST="broker.emqx.io"`, `MQTT_PORT=1883` | PASS |
| Telemetry topic | `smarthome/khoa2026/telemetry` | `TOPIC_TELEMETRY` same | PASS |
| Command topic | `smarthome/khoa2026/command` | `TOPIC_COMMAND` same | PASS |

## 5) Discrepancies / observations (no code changes made)

1. **`hum` serialized as `%.0f`** (whole number) while contract type is float. Numeric JSON value is valid; minor formatting difference only. No action taken.
2. **`PUMP START` also clears lock/reset count** (`khoaBom=false; soLanTuoi` reset when >=5) before starting. Contract lists START as "Tưới ngay 1 đợt 2.5s" and UNLOCK separately. Behavior is a convenient superset; may surprise testers expecting START to be rejected while locked. Reported only; no code change.
3. **Offline firmware has no MQTT/command surface** (by design). It implements the same local safety logic but cannot satisfy MQTT telemetry/command acceptance criteria; FW-002 runtime acceptance must target `SmartHome_ESP32_WiFi_MQTT.ino`.
4. **Blocking `delay()` used in beep/boot/LCD recovery paths** (e.g., 300ms lock beep, 120ms boot beep, 50ms before pump). Acceptable for local feedback but briefly pauses loop; runtime should observe no unsafe side effect.
5. **Wi-Fi credentials are placeholders** (`TEN_WIFI_CUA_BAN` / `MAT_KHAU_WIFI_CUA_BAN`). Runtime MQTT test blocked until configured on a separate test build/environment (out of scope for this audit).
6. **No TLS** (plaintext MQTT on 1883) — documented as future item in checklist; not a current contract violation.

## 6) Audit verdict (static only)

- **Telemetry (15/15):** PASS (static code inspection).
- **Commands (5/5 groups, all listed values):** PASS (static code inspection).
- **Safety/offline-first logic:** PASS (static code inspection).
- **Runtime hardware acceptance:** **NOT EXECUTED / BLOCKED** (no COM port, no ESP32 board, no arduino-cli/pio/esptool, no real Wi-Fi credentials).

This audit does **not** claim physical hardware pass/fail. 

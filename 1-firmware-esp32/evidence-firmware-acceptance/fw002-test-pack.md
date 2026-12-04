# FW-002 Ready-to-Execute Test Pack (Hardware Pending)

- **Target firmware:** `1-firmware-esp32/SmartHome_ESP32_WiFi_MQTT/SmartHome_ESP32_WiFi_MQTT.ino`
- **Board:** Vietduino ESP32 (ESP32) + peripherals per `docs/HARDWARE_PINOUT.md`
- **Broker (default):** `broker.emqx.io:1883` (TCP, MQTT 3.1.1)
- **Telemetry topic (ESP32 publish):** `smarthome/khoa2026/telemetry`
- **Command topic (subscribe / publish commands):** `smarthome/khao2026/command`  <!-- NOTE: see correction below -->
- **Status:** **NOT EXECUTED**. This pack is prepared for the moment a physical board is connected.

> **Topic correction (use this exact value):** `smarthome/khoa2026/command` (and telemetry `smarthome/khoa2026/telemetry`) as defined in contract/firmware. The line above contains an intentional strike-through guard to prevent copy/paste of a typo — use the exact topics from Section A.

## A. Pre-flight (must record before any test)

| Item | Expected | Actual (fill in) |
|---|---|---|
| Date/time (local) | YYYY-MM-DD HH:MM +07:00 | |
| Tester | | |
| Board connected (COM port) | COMx visible | |
| COM port name | e.g. COM5 | |
| Flash tool | arduino-cli / PlatformIO / Arduino IDE | |
| Flash command / IDE version | | |
| Firmware file used | `SmartHome_ESP32_WiFi_MQTT.ino` | |
| Firmware SHA256 | see `firmware-sha256.txt` | |
| Wi-Fi SSID (2.4GHz) | real SSID (do NOT record password) | |
| MQTT broker host:port | `broker.emqx.io:1883` | |
| MQTTX version | | |
| Serial monitor baud | `115200` | |
| Sensors/actuators wired per pinout | Yes/No | |
| Photo/screenshot evidence path | | |

## B. MQTTX connection setup

1. New Connection:
   - Name: `SmartHomeIoT-FW002`
   - Host: `mqtt://broker.emqx.io`
   - Port: `1883`
   - MQTT Version: `3.1.1`
2. Subscribe: `smarthome/khoa2026/#` (QoS 0)
3. Publish telemetry test messages to: `smarthome/khoa2026/telemetry` (JSON)
4. Publish command messages to: `smarthome/khoa2026/command` (JSON)

## C. Command payloads (all 5 command groups, all contract values)

Use topic `smarthome/khoa2026/command`, payload format JSON.

### C1. LIGHT
```json
{"cmd":"LIGHT","value":"ON"}
```
```json
{"cmd":"LIGHT","value":"OFF"}
```
```json
{"cmd":"LIGHT","value":"TOGGLE"}
```

### C2. PIR_LOCK
```json
{"cmd":"PIR_LOCK","value":"LOCK"}
```
```json
{"cmd":"PIR_LOCK","value":"UNLOCK"}
```
```json
{"cmd":"PIR_LOCK","value":"TOGGLE"}
```

### C3. SERVO
```json
{"cmd":"SERVO","value":"AUTO"}
```
```json
{"cmd":"SERVO","value":"OUT"}
```
```json
{"cmd":"SERVO","value":"IN"}
```

### C4. PUMP
```json
{"cmd":"PUMP","value":"START"}
```
```json
{"cmd":"PUMP","value":"STOP"}
```
```json
{"cmd":"PUMP","value":"UNLOCK"}
```

### C5. ALARM_TEST
```json
{"cmd":"ALARM_TEST","value":"ON"}
```
```json
{"cmd":"ALARM_TEST","value":"OFF"}
```

## D. Telemetry simulation payloads (6 contract scenarios)

Publish to `smarthome/khoa2026/telemetry` (JSON). Use for Backend/Web/Mobile integration checks when hardware is absent, OR as expected-shape reference when comparing real ESP32 telemetry.

### D1. Normal (safe, dry weather, soil wet enough)
```json
{
  "temp": 30.5,
  "hum": 65.0,
  "soil": 52,
  "flame": 4095,
  "fireAlert": false,
  "pir": false,
  "pirLocked": false,
  "rain": false,
  "servoAngle": 15,
  "servoMode": "AUTO",
  "lightOn": false,
  "redLedOn": false,
  "pumpOn": false,
  "pumpLocked": false,
  "pumpCount": 0
}
```

### D2. PIR motion detected -> light auto on
```json
{
  "temp": 30.8,
  "hum": 64.0,
  "soil": 50,
  "flame": 4095,
  "fireAlert": false,
  "pir": true,
  "pirLocked": false,
  "rain": false,
  "servoAngle": 15,
  "servoMode": "AUTO",
  "lightOn": true,
  "redLedOn": false,
  "pumpOn": false,
  "pumpLocked": false,
  "pumpCount": 0
}
```

### D3. PIR locked (away mode) -> light off
```json
{
  "temp": 29.2,
  "hum": 68.0,
  "soil": 48,
  "flame": 4095,
  "fireAlert": false,
  "pir": false,
  "pirLocked": true,
  "rain": false,
  "servoAngle": 15,
  "servoMode": "AUTO",
  "lightOn": false,
  "redLedOn": false,
  "pumpOn": false,
  "pumpLocked": false,
  "pumpCount": 0
}
```

### D4. Rain detected -> servo retracted to 165°
```json
{
  "temp": 26.4,
  "hum": 82.0,
  "soil": 60,
  "flame": 4095,
  "fireAlert": false,
  "pir": false,
  "pirLocked": false,
  "rain": true,
  "servoAngle": 165,
  "servoMode": "AUTO",
  "lightOn": false,
  "redLedOn": false,
  "pumpOn": false,
  "pumpLocked": false,
  "pumpCount": 0
}
```

### D5A. Dry soil (<30%) -> pump running, cycle 1/5, red LED blink
```json
{
  "temp": 34.2,
  "hum": 50.0,
  "soil": 22,
  "flame": 4095,
  "fireAlert": false,
  "pir": false,
  "pirLocked": false,
  "rain": false,
  "servoAngle": 15,
  "servoMode": "AUTO",
  "lightOn": false,
  "redLedOn": true,
  "pumpOn": true,
  "pumpLocked": false,
  "pumpCount": 1
}
```

### D5B. Pump locked after 5/5 cycles
```json
{
  "temp": 34.5,
  "hum": 49.0,
  "soil": 18,
  "flame": 4095,
  "fireAlert": false,
  "pir": false,
  "pirLocked": false,
  "rain": false,
  "servoAngle": 15,
  "servoMode": "AUTO",
  "lightOn": false,
  "redLedOn": false,
  "pumpOn": false,
  "pumpLocked": true,
  "pumpCount": 5
}
```

### D6. Fire emergency (flame < 15, fireAlert true)
```json
{
  "temp": 42.0,
  "hum": 38.0,
  "soil": 40,
  "flame": 4,
  "fireAlert": true,
  "pir": false,
  "pirLocked": false,
  "rain": false,
  "servoAngle": 15,
  "servoMode": "AUTO",
  "lightOn": true,
  "redLedOn": true,
  "pumpOn": false,
  "pumpLocked": false,
  "pumpCount": 0
}
```

## E. Serial monitor checklist (hardware session)

Open Serial Monitor at **115200 baud**.

| ID | Check | Expected serial / behavior | Pass/Fail | Log / screenshot |
|---|---|---|---|---|
| S1 | Boot banner | `KIEM TRA KET NOI PHAN CUNG` + I2C scan results (0x27 LCD, 0x38 DHT20) | | |
| S2 | Wi-Fi connecting | No hang; firmware continues local control while Wi-Fi connects | | |
| S3 | MQTT connected | `[MQTT OK] Da ket noi broker.emqx.io:1883 | Subscribed: smarthome/khoa2026/command` | | |
| S4 | Telemetry publish | MQTTX receives JSON on `smarthome/khoa2026/telemetry` every ~1s | | |
| S5 | Command received | `[MQTT NHAN LENH] ...` printed when command published | | |
| S6 | Offline status line | When Wi-Fi down, serial shows `[OFFLINE] ...` and no freeze | | |
| S7 | Pump lock marker | When locked, serial shows `[KHOA BOM]` | | |
| S8 | Fire marker | On fire, serial shows `==> [BAO CHAY!]` | | |

## F. FW-002 runtime test cases (execute on real hardware)

Record actual result; do not mark Pass without evidence.

| ID | Scenario | Steps | Expected result | Pass/Fail | Evidence (serial/MQTTX/video/photo) | Notes |
|---|---|---|---|---|---|---|
| FW2-01 | Telemetry shape | Power on with Wi-Fi; observe MQTTX telemetry | JSON has exactly 15 fields with correct names/types; publishes ~1s and on change | | | |
| FW2-02 | LIGHT ON/OFF/TOGGLE | Publish C1 payloads in order | White light follows command; telemetry `lightOn` updates; OFF suppresses PIR auto-on for 5s | | | |
| FW2-03 | PIR_LOCK LOCK/UNLOCK/TOGGLE | Publish C2 payloads | LOCK: 1 long beep, light off, `pirLocked=true`; UNLOCK: 2 short beeps, `pirLocked=false` | | | |
| FW2-04 | SERVO OUT/IN/AUTO | Publish C3 payloads | OUT->15°, IN->165°, AUTO follows rain; `servoMode`/`servoAngle` update; no jitter after move | | | |
| FW2-05 | PUMP START/STOP/UNLOCK | Publish C4 payloads (safe bench test) | START runs 2.5s with red LED blink (if no fire); STOP stops immediately; UNLOCK clears lock/count | | | |
| FW2-06 | ALARM_TEST ON/OFF | Publish C5 payloads | ON: buzzer + red LEDs for 2s then auto-off; OFF stops immediately | | | |
| FW2-07 | Fire safety blocks pump | Trigger flame sensor (<15) while pump running / then send PUMP START | Pump stops on fire; PUMP START rejected during fire; `fireAlert=true` | | | |
| FW2-08 | Auto soil watering cycle | Dry soil below 30% until 3 confirmations | Pump runs 2.5s, rests 12s, count increments; stops/locks at 5 cycles when still dry | | | |
| FW2-09 | Pump lock recovery | After lock, wet soil >=40% or send PUMP UNLOCK | `pumpLocked=false`, `pumpCount=0`, pump eligible again | | | |
| FW2-10 | Rain -> servo retract | Apply water to rain sensor | After ~0.6s confirmation servo retracts to 165°; after 2s dry returns to 15° in AUTO | | | |
| FW2-11 | Physical button short press | Press IO25 button <1.2s | Toggles white light; turning off suppresses PIR auto-on for 5s | | | |
| FW2-12 | Physical button long press | Hold IO25 button >=1.2s | Toggles PIR lock with beep feedback | | | |
| FW2-13 | Offline-first local control | Disconnect Wi-Fi/router while system running | Button, PIR, rain servo, fire alarm, soil pump logic continue locally; serial shows OFFLINE; no MCU freeze | | | |
| FW2-14 | MQTT reconnect after Wi-Fi restore | Restore Wi-Fi/router | Device reconnects within reasonable time; telemetry resumes; `[MQTT OK]` appears | | | |
| FW2-15 | End-to-end broker observation | Run MQTTX + serial together for 5 min | No unexpected disconnect loop; telemetry cadence stable; command responses visible | | | |

## G. Offline-first test steps (detailed)

1. **Baseline online:** Confirm `[MQTT OK]` on serial and telemetry flowing in MQTTX.
2. **Drop network:** Turn off Wi-Fi router or move board out of range (do not power-cycle board).
3. **Local controls while offline (must all pass):**
   - Press IO25 short: white light toggles immediately.
   - Hold IO25 >=1.2s: buzzer feedback and PIR lock toggles.
   - Trigger PIR (if unlocked): light auto-on behavior works.
   - Apply water to rain sensor: servo retracts (AUTO mode).
   - Dry rain sensor: servo extends after ~2s.
   - Trigger flame sensor: buzzer + red LEDs alarm; pump must not start.
   - (If safe) simulate dry soil: auto pump logic still evaluates locally.
4. **Observe serial:** shows `[OFFLINE]` status; no reset/watchdog hang.
5. **Restore network:** turn router back on.
6. **Reconnect:** within ~5-30s device should print `[MQTT OK]` and resume telemetry.
7. **Record:** times, serial screenshots, MQTTX screenshots.

## H. Recording template (fill during physical test)

### H1. Execution log

| Timestamp | Tester | Step ID | Action | Expected | Actual | Pass/Fail | Evidence file |
|---|---|---|---|---|---|---|---|
| | | | | | | | |
| | | | | | | | |
| | | | | | | | |
| | | | | | | | |

### H2. Incident / defect log

| ID | Step ID | Severity | Symptom | Serial/MQTTX evidence | Suspected area (code/hardware/network) | Repro rate | Status |
|---|---|---|---|---|---|---|---|
| | | | | | | | |
| | | | | | | | |

### H3. Sign-off summary (only after real run)

| Item | Value |
|---|---|
| Total cases executed | |
| Pass | |
| Fail | |
| Blocked | |
| Not run | |
| Firmware SHA256 under test | |
| Board/kit ID | |
| Tester sign-off | |
| Reviewer sign-off | |
| Final verdict | PASS / FAIL / BLOCKED (choose one with evidence) |

**Rule:** Do not mark PASS without serial/MQTTX/photo evidence. Do not claim runtime pass from static audit.

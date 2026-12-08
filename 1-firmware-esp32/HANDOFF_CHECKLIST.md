# Firmware Stage 6 - Cau hinh TLS broker + Ban giao COM/Phan cung

**Pham vi:** `1-firmware-esp32/SmartHome_ESP32_WiFi_MQTT/` (firmware chinh), `secrets.example.h`, tai lieu phan cung/MQTT cho firmware.
**Doi chieu:** [MQTT API Contract](../docs/MQTT_API_CONTRACT.md), [HARDWARE_PINOUT](../docs/HARDWARE_PINOUT.md), [FIRMWARE_ACCEPTANCE_CHECKLIST](../docs/FIRMWARE_ACCEPTANCE_CHECKLIST.md), [AGENTS](../AGENTS.md).

> [!IMPORTANT]
> Tai lieu nay ghi nhan **kiem chung tinh + compile** da chay that tren may build.
> **Khong** co ket qua nap mach, **khong** co phien MQTT that, **khong** co xac nhan phan cung.
> Moi muc runtime ben duoi la `[ ]` cho den khi nguoi phu trach phan cung chay tren mach that va luu bang chung.

## 0. Dau van tay dang kiem chung

| Muc | Gia tri |
| :--- | :--- |
| Firmware | `1-firmware-esp32/SmartHome_ESP32_WiFi_MQTT/SmartHome_ESP32_WiFi_MQTT.ino` |
| SHA256 firmware | `ee9fc4152de1a492ac9e1f8bf723aa35b562c5fe1b042c61f0104706f1536bb3` |
| SHA256 secrets.example.h | `7e19789bf673769cd7ba9c7f1df791d15d70203c04474be21d5c5120615a703b` |
| Base commit | `99722d8` (Prepare Stage 6 secure remote access and deployment) |
| Toolchain | `arduino-cli 1.6.0`, core `esp32:esp32 3.3.12` |
| FQBN | `esp32:esp32:esp32` (ESP32 Dev Module / Vietduino ESP32 N16) |
| Ket qua compile | fallback khong secrets: **PASS**; TLS probe co secrets.h: **PASS** |

## 1. Da kiem chung tinh + compile (khong can phan cung)

- **15/15 truong telemetry**: `temp, hum, soil, flame, fireAlert, pir, pirLocked, rain, servoAngle, servoMode, lightOn, redLedOn, pumpOn, pumpLocked, pumpCount` - trung ten/kieu voi hop dong, topic `smarthome/khoa2026/telemetry`.
- **5/5 nhom lenh**: `LIGHT, PIR_LOCK, SERVO, PUMP, ALARM_TEST` voi day du `value` hop dong, topic `smarthome/khoa2026/command`.
- **Duong cap TLS/credential**: `#include <WiFiClientSecure.h>`, `SMARTHOME_MQTT_USE_TLS`, `SMARTHOME_MQTT_CA_CERT`, `secureClient.setCACert(...)`, cong `8883` trong mau, cong NTP (`configTime`, `time(nullptr)`) va chan cau hinh TLS khi thieu CA hoac thieu user/password.
- **Van de ve sinh bi mat**: `secrets.h` khong co trong checkout va duoc `.gitignore`; `secrets.example.h` chi chua placeholder; khong co IPv4 literal trong firmware/mau.

Chay lai (tu goc repo):
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\1-firmware-esp32\verify_firmware_contract.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File .\1-firmware-esp32\compile_firmware.ps1 -TlsProbe
```
Ky vong: `STATIC_CONTRACT_CHECK=PASS`, `COMPILE_PLAINTEXT=PASS`, `COMPILE_TLS_PROBE=PASS`, exit code `0`.
Yeu cau may: `arduino-cli`, core `esp32:esp32`, thu vien `LiquidCrystal I2C` va `DHT20`. Khong can broker, khong can COM, khong can secret that.

## 2. Cau hinh TLS broker rieng tren VPS cong khai (provisioning path)

Khong dung broker/topic cong cong (`broker.emqx.io`) de dieu khien thiet bi that.

1. Dung broker MQTT rieng tren VPS (vi du EMQX/Mosquitto) chi mo TLS `8883`; tat anonymous; khong mo `1883` ra Internet.
2. Tao **hai tai khoan rieng**:
   - `esp32-device`: chi `publish smarthome/<tenant>/telemetry` va `subscribe smarthome/<tenant>/command`.
   - `backend`: chi `subscribe .../telemetry` va `publish .../command`.
3. Xuat **root CA PEM** cua broker (co `BEGIN/END CERTIFICATE`). Khong dung `setInsecure()` tren firmware that.
4. Tren may build cucc bo, tao file bi mat (khong commit):
   ```powershell
   Copy-Item .\1-firmware-esp32\SmartHome_ESP32_WiFi_MQTT\secrets.example.h .\1-firmware-esp32\SmartHome_ESP32_WiFi_MQTT\secrets.h
   ```
   Dien vao `secrets.h`:
   - `SMARTHOME_WIFI_SSID` / `SMARTHOME_WIFI_PASSWORD`: Wi-Fi **2.4 GHz**.
   - `SMARTHOME_MQTT_HOST`: ten mien broker (khong hardcode IP).
   - `SMARTHOME_MQTT_PORT`: `8883`.
   - `SMARTHOME_MQTT_USER` / `SMARTHOME_MQTT_PASSWORD`: tai khoan `esp32-device`.
   - `SMARTHOME_MQTT_USE_TLS`: `true`.
   - `SMARTHOME_MQTT_CA_CERT`: dan nguyen root CA PEM.
5. Kiem tra lai khong lo bi mat:
   ```powershell
   git check-ignore -v .\1-firmware-esp32\SmartHome_ESP32_WiFi_MQTT\secrets.h
   git status --short
   ```
   `secrets.h` phai bi ignore va khong xuat hien trong `git status`.
6. Firmware tu cho NTP dong bo truoc khi bat tay TLS; neu CA rong hoac thieu user/password, firmware khong mo ket noi TLS (an toan, khong fallback plaintext cho TLS).

> Topic va payload **khong doi**: van la cap `telemetry`/`command`, 15 truong va 5 lenh.

## 3. Checklist an toan truoc khi cam/nap (COM + phan cung)

### 3.1. An toan dien

- [ ] Ngat nguon VPS/bom truoc khi cam day; chi cap nguon khi da kiem tra so do.
- [ ] Bom/relay dung dung COM/NO; khong de dien ap cao vao chan ESP32.
- [ ] Noi chung GND giua ESP32, relay, cam bien, servo, LCD.
- [ ] Servo/bom dung nguon phu hop (khong lay qua 3V3); kiem tra sut ap khi bom chay.
- [ ] Khong cam/rut day khi mach dang cap nguon; xu ly ESD.

### 3.2. COM va nap firmware

- [ ] Cam Vietduino ESP32 bang USB; xac nhan COM trong Device Manager (driver CH340/CP210x neu can).
- [ ] Chon dung board/FQBN va flash size cua N16 (16 MB neu co) khi nap.
- [ ] `secrets.h` da dien **tren may cuc bo**, khong commit.
- [ ] Chay `compile_firmware.ps1 -TlsProbe` truoc khi nap; chi nap ban build da qua.
- [ ] Ghi lai: COM port, thoi diem, SHA256 firmware, FQBN, phien ban core, cong cu nap.

### 3.3. Sau khi nap (runtime - nguoi phu trach phan cung thuc hien)

- [ ] Serial `115200` hien `[MQTT OK]` toi broker rieng qua TLS `8883`.
- [ ] MQTTX (TLS, CA, user `esp32-device`) subscribe `smarthome/<tenant>/#` nhan du 15 truong moi ~1s.
- [ ] Do thoi gian bat tay TLS; xac nhan vong lap dieu khien/nut bam khong bi treo.
- [ ] Thu 5 nhom lenh qua MQTTX/backend; doi chieu telemetry sau moi lenh.
- [ ] Rut Wi-Fi: thiet bi van dieu khien cuc bo; cam lai: tu ket noi lai TLS.
- [ ] Thu bao chay -> ngat bom; khoa bom sau 5 dot; servo theo mua; nut IO25.
- [ ] Luu log Serial, anh/video, thoi diem, SHA256, broker/tenant (khong luu mat khau/CA that vao repo).

## 4. Buoc thiet bi con lai chinh xac (exact remaining device steps)

1. Dung broker MQTT rieng co TLS `8883`, bat xac thuc va ACL 2 tai khoan (ESP32/backend) nhu muc 2.
2. Lay root CA PEM cua broker.
3. Tai may build cuc bo: copy `secrets.example.h` -> `secrets.h`, dien Wi-Fi 2.4 GHz, host (ten mien), port `8883`, user/password thiet bi, CA PEM, `USE_TLS true`.
4. Xac nhan `git check-ignore` thay `secrets.h`; khong commit file nay.
5. Chay `verify_firmware_contract.ps1` va `compile_firmware.ps1 -TlsProbe`, ca hai phai `PASS`.
6. Cam Vietduino ESP32 theo `docs/HARDWARE_PINOUT.md`, xac nhan COM, nap firmware bang `arduino-cli` (FQBN `esp32:esp32:esp32`, flash size N16 neu co).
7. Mo Serial `115200` va MQTTX (TLS + CA + tai khoan thiet bi), xac nhan `[MQTT OK]` va du 15 truong.
8. Chay toan bo muc 3.3 va ghi bang chung (log/anh/video, thoi diem, SHA256, COM, broker/tenant) vao bao cao nghiem thu phan cung.
9. Chi khi tat ca muc runtime dat moi cap nhat trang thai nghiem thu thiet bi; tai lieu nay khong thay the ket qua do.

## 5. Khong tuyen bo

- Khong tuyen bo da nap mach, da ket noi broker that, da do TLS that, hay da nghiem thu phan cung.
- Khong luu/khong commit credential, CA that, hay IP that trong repository.
- Khong thay doi 15 truong telemetry, 5 lenh, pinout hay hanh vi an toan cua firmware trong buoc nay.

# ✅ CHECKLIST NGHIỆM THU FIRMWARE ESP32 (`FIRMWARE_ACCEPTANCE_CHECKLIST.md`)

**Ngày lập:** 02/12/2026
**Phạm vi:** Firmware `1-firmware-esp32/SmartHome_ESP32_WiFi_MQTT/SmartHome_ESP32_WiFi_MQTT.ino`
**Đối chiếu:** `docs/MQTT_API_CONTRACT.md`, `docs/TEAM_WORKFLOW_AND_GIT_RULES.md`, `docs/HARDWARE_PINOUT.md`, `docs/PROJECT_PROGRESS_AND_REQUIREMENTS.md`

> [!IMPORTANT]
> **TRẠNG THÁI CHUNG: CHƯA CHẠY KIỂM THỬ RUNTIME.**
> Tài liệu này chỉ ghi nhận **kết quả kiểm tra tĩnh (đọc mã nguồn/tài liệu)**. Toàn bộ mục kiểm thử trên mạch thật được đánh dấu `[ ]` và trạng thái **CHƯA CHẠY**.
> Lần lập checklist này **KHÔNG** nạp firmware, **KHÔNG** gửi/nhận MQTT, **KHÔNG** sửa firmware hay hợp đồng dữ liệu, **KHÔNG** commit/push/merge/deploy.

---

## 0. Quy ước trạng thái

| Ký hiệu | Ý nghĩa |
| :---: | :--- |
| ✅ **TĨNH** | Đã đối chiếu mã nguồn/tài liệu, không cần phần cứng |
| ⬜ **CHƯA CHẠY** | Kiểm thử runtime dự kiến, chưa thực hiện |
| 🟡 **BLOCKED** | Không thể chạy do thiếu điều kiện (Wi-Fi, phần cứng, broker) |
| ❌ **FAIL** | Chạy thất bại (chưa có mục nào) |
| 🔮 **FUTURE** | Hạng mục tương lai, chưa thuộc phạm vi nghiệm thu hiện tại |

**Điều kiện tiên quyết để chạy runtime (hiện chưa thực hiện):**
- [ ] Điền `WIFI_SSID` / `WIFI_PASSWORD` thật (băng tần 2.4 GHz) — hiện vẫn là placeholder `TEN_WIFI_CUA_BAN` / `MAT_KHAU_WIFI_CUA_BAN`, hoặc cấu hình qua `secrets.h` theo `1-firmware-esp32/HANDOFF_CHECKLIST.md`. Số dòng trong tài liệu này có thể lệch sau khi thêm TLS; đối chiếu tên hàm/hằng thay vì chỉ số dòng.
- [ ] Nạp firmware xuống Vietduino ESP32.
- [ ] Mở Serial Monitor `115200 baud` và MQTTX kết nối `broker.emqx.io:1883`.
- [ ] Chuẩn bị đủ 6 cảm biến + 5 cơ cấu chấp hành theo `docs/HARDWARE_PINOUT.md`.

---

## 1. Checklist 15 trường Telemetry

**Topic:** `smarthome/khoa2026/telemetry` (`SmartHome_ESP32_WiFi_MQTT.ino:19`)
**Chu kỳ dự kiến:** mỗi `1s`, hoặc gửi ngay khi có thay đổi trạng thái (`canGuiCapNhatNgay`) (`SmartHome_ESP32_WiFi_MQTT.ino:666-670`).

### 1.1. Đối chiếu tĩnh 15 trường

| STT | Trường JSON | Kiểu | Giá trị/ý nghĩa dự kiến | Nguồn firmware | Đối chiếu hợp đồng | Kết quả tĩnh |
| :-: | :--- | :---: | :--- | :--- | :---: | :---: |
| 1 | `temp` | float | Nhiệt độ °C từ DHT20 | `nhietDo` (`:362-365`, `:598`) | Có | ✅ TĨNH |
| 2 | `hum` | float | Độ ẩm không khí % | `doAmKhi` (`:363-365`, `:598`) | Có | ✅ TĨNH |
| 3 | `soil` | int | Độ ẩm đất 0–100% | `phanTramDat` (`:304`, `:598`) | Có | ✅ TĨNH |
| 4 | `flame` | int | ADC cảm biến lửa, `< 15` là có lửa | `giaTriLua` (`:189`, `:598`) | Có | ✅ TĨNH |
| 5 | `fireAlert` | bool | `true` khi đang báo cháy | `coLua` (`:601`) | Có | ✅ TĨNH |
| 6 | `pir` | bool | `true` khi PIR phát hiện người | `coNguoi` (`:755`, `:602`) | Có | ✅ TĨNH |
| 7 | `pirLocked` | bool | `true` khi PIR bị khóa (chế độ đi ngủ) | `khoaPIR` (`:602`) | Có | ✅ TĨNH |
| 8 | `rain` | bool | `true` khi xác nhận có mưa | `coMua` (`:602`) | Có | ✅ TĨNH |
| 9 | `servoAngle` | int | `15` (phơi) hoặc `165` (thu) | `gocServoHienTai` (`:603`) | Có | ✅ TĨNH |
| 10 | `servoMode` | string | `"AUTO"` / `"OUT"` / `"IN"` | `svMode` (`:594-595`, `:603`) | Có | ✅ TĨNH |
| 11 | `lightOn` | bool | Đèn trắng đang bật | `denBat` (`:604`) | Có | ✅ TĨNH |
| 12 | `redLedOn` | bool | Cụm 2 đèn đỏ đang chớp/bật | `denDoBat` (`:604`) | Có | ✅ TĨNH |
| 13 | `pumpOn` | bool | Máy bơm đang chạy | `bomState == BOM_CHAY` (`:605`) | Có | ✅ TĨNH |
| 14 | `pumpLocked` | bool | Bơm bị khóa an toàn sau 5 đợt | `khoaBom` (`:605`) | Có | ✅ TĨNH |
| 15 | `pumpCount` | int | Số đợt tưới liên tiếp `0–5` | `soLanTuoi` (`:605`) | Có | ✅ TĨNH |

### 1.2. Kiểm thử runtime Telemetry (dự kiến)

| STT | Kịch bản | Cách thực hiện | Kết quả mong đợi (Pass) | Trạng thái |
| :-: | :--- | :--- | :--- | :---: |
| T1 | Gói tin đủ 15 trường | Mở MQTTX subscribe `smarthome/khoa2026/telemetry` | Mỗi gói JSON có **đúng 15 khóa**, đúng tên/kiểu như bảng 1.1 | ⬜ CHƯA CHẠY |
| T2 | Chu kỳ publish | Quan sát 10 gói liên tiếp trên MQTTX/Serial | Khoảng `1s`/gói khi không có sự kiện; gửi ngay khi đổi trạng thái | ⬜ CHƯA CHẠY |
| T3 | Giá trị khớp thực tế | So sánh MQTTX với LCD1602 và Serial Monitor | `temp`, `hum`, `soil`, `flame`, `pir`, `rain` khớp 100% | ⬜ CHƯA CHẠY |
| T4 | Trạng thái thiết bị khớp | Bật/tắt đèn, khóa PIR, quay servo, chạy bơm | `lightOn`, `pirLocked`, `servoAngle`, `servoMode`, `pumpOn`, `pumpCount` cập nhật đúng | ⬜ CHƯA CHẠY |
| T5 | Online detection phía Backend | Chạy `SmartHome.Api`, quan sát SignalR | Backend nhận telemetry và báo `ONLINE`; rút nguồn quá 6s báo `OFFLINE` | ⬜ CHƯA CHẠY |

> **Ghi chú tĩnh:** Thứ tự/khóa JSON trong firmware khớp hợp đồng; `hum` được format `%.0f` (không có phần thập phân) dù hợp đồng ghi `float` — cần xác nhận đây là chủ đích hiển thị, không phải lỗi hợp đồng.

---

## 2. Checklist 5 lệnh điều khiển

**Topic:** `smarthome/khoa2026/command` (`SmartHome_ESP32_WiFi_MQTT.ino:20`)
**Hàm xử lý:** `xuLyLenhMqtt()` (`:470-536`) — so khớp chuỗi không phân biệt hoa/thường.

### 2.1. `LIGHT` — Đèn trắng `IO32`

| Giá trị `value` | Hành vi dự kiến | Nguồn | Runtime |
| :---: | :--- | :--- | :---: |
| `ON` | Bật đèn trắng | `:476-477` | ⬜ CHƯA CHẠY |
| `OFF` | Tắt đèn + khóa tạm PIR 5s | `:478`, `:106`, `:270-271` | ⬜ CHƯA CHẠY |
| `TOGGLE` | Đảo trạng thái đèn | `:479` | ⬜ CHƯA CHẠY |

- [ ] Publish `{"cmd":"LIGHT","value":"ON"}` → đèn sáng, telemetry `lightOn=true`.
- [ ] Publish `{"cmd":"LIGHT","value":"OFF"}` → đèn tắt, PIR không tự bật đèn trong 5s, telemetry `lightOn=false`.
- [ ] Publish `{"cmd":"LIGHT","value":"TOGGLE"}` → trạng thái đảo đúng.

### 2.2. `PIR_LOCK` — Khóa/mở PIR `IO27`

| Giá trị `value` | Hành vi dự kiến | Nguồn | Runtime |
| :---: | :--- | :--- | :---: |
| `LOCK` | Khóa PIR, tắt đèn, bíp dài `300ms` | `:481-483`, `:110-116` | ⬜ CHƯA CHẠY |
| `UNLOCK` | Mở PIR, bíp 2 tiếng ngắn | `:482`, `:117-125` | ⬜ CHƯA CHẠY |
| `TOGGLE` | Đảo trạng thái khóa PIR | `:484` | ⬜ CHƯA CHẠY |

- [ ] `LOCK` → nghe 1 bíp dài, LCD hiện `PIR:OFF`, telemetry `pirLocked=true`.
- [ ] `UNLOCK` → nghe 2 bíp ngắn, telemetry `pirLocked=false`.
- [ ] PIR bị khóa thì quơ tay không tự bật đèn.

### 2.3. `SERVO` — Giàn phơi `IO33`

| Giá trị `value` | Hành vi dự kiến | Nguồn | Runtime |
| :---: | :--- | :--- | :---: |
| `AUTO` | Tự động theo mưa (mưa → `165°`, khô → `15°`) | `:497-500`, `:260-266` | ⬜ CHƯA CHẠY |
| `OUT` | Cưỡng bức quay ra `15°` | `:487-491` | ⬜ CHƯA CHẠY |
| `IN` | Cưỡng bức thu vào `165°` | `:492-496` | ⬜ CHƯA CHẠY |

- [ ] `OUT` → servo về `15°`, `servoMode="OUT"`, `servoAngle=15`.
- [ ] `IN` → servo về `165°`, `servoMode="IN"`, `servoAngle=165`.
- [ ] `AUTO` → servo chạy theo cảm biến mưa, `servoMode="AUTO"`.
- [ ] Sau `0.6s` ngắt xung PWM (`ledcWrite(0)`), servo không rung rè (`:239-242`).

### 2.4. `PUMP` — Máy bơm `IO26`

| Giá trị `value` | Hành vi dự kiến | Nguồn | Runtime |
| :---: | :--- | :--- | :---: |
| `START` | Tưới ngay 1 đợt `2.5s` (không chạy nếu đang báo cháy) | `:508-513`, `:316-329` | ⬜ CHƯA CHẠY |
| `STOP` | Ngắt bơm ngay | `:514-515`, `:331-337` | ⬜ CHƯA CHẠY |
| `UNLOCK` | Mở khóa `[KHOA BOM]`, reset `pumpCount=0` | `:504-507` | ⬜ CHƯA CHẠY |

- [ ] `START` → bơm chạy đúng `2.5s`, 2 đèn đỏ chớp mỗi `0.25s`, telemetry `pumpOn=true`.
- [ ] `STOP` → bơm dừng ngay, telemetry `pumpOn=false`.
- [ ] Khi `pumpLocked=true`, `UNLOCK` → `pumpLocked=false`, `pumpCount=0`.
- [ ] Khi đang báo cháy, `START` không khởi động bơm.

> **Quan sát tĩnh cần xác nhận:** `PUMP START` hiện đặt `khoaBom=false` và reset `soLanTuoi` nếu đã `>= 5` (`:509-512`), tức có thể mở khóa bơm song song với lệnh `UNLOCK`. Cần nhóm xác nhận đây là chủ đích; checklist này **không sửa hành vi**.

### 2.5. `ALARM_TEST` — Còi `IO19` + 2 đèn đỏ `IO14`

| Giá trị `value` | Hành vi dự kiến | Nguồn | Runtime |
| :---: | :--- | :--- | :---: |
| `ON` | Hú còi + chớp 2 đèn đỏ trong `2s` rồi tự tắt | `:518-534`, `:285-290` | ⬜ CHƯA CHẠY |
| `OFF` | Tắt test, tắt còi + đèn đỏ ngay | `:519-524` | ⬜ CHƯA CHẠY |

- [ ] `ON` → còi + đèn đỏ hoạt động `2s`, sau đó tự tắt, telemetry `redLedOn` cập nhật.
- [ ] `OFF` → tắt ngay lập tức.
- [ ] Không ảnh hưởng trạng thái báo cháy thật.

---

## 3. Checklist kịch bản an toàn & tự động

### 3.1. Báo cháy → ngắt bơm ngay

**Nguồn:** ngưỡng `flame < 15`, xác nhận `1s`, giữ báo động `3s` (`:40-42`, `:188-205`); ngắt bơm khi `coLua` (`:346`); chặn khởi động bơm khi `coLua` (`:343`, `:509`).

- [ ] Đưa lửa/đèn sát cảm biến `IO34` liên tục `~1s` → còi hú, 2 đèn đỏ chớp, LCD hiện `!! CANH BAO !! / PHAT HIEN LUA!`.
- [ ] Nếu bơm đang chạy, ngắt bơm **ngay lập tức** khi xác nhận cháy.
- [ ] Trong thời gian `fireAlert=true`, lệnh `PUMP START` không khởi động bơm.
- [ ] Telemetry `fireAlert=true`, `pumpOn=false`; sau khi hết lửa `3s`, báo động tự kết thúc.
- **Trạng thái:** ⬜ CHƯA CHẠY (đã đối chiếu tĩnh ✅).

### 3.2. Tưới tự động 2.5s / nghỉ 12s / khóa sau 5 đợt

**Nguồn:** `TG_BOM_CHAY=2500`, `TG_BOM_NGHI=12000`, `SO_LAN_TUOI_TOI_DA=5` (`:47-49`); khô `<30%` xác nhận 3 lần (`:44-46`, `:301-314`); khóa khi đủ 5 đợt (`:316-321`); đất `>=40%` reset (`:310-313`).

- [ ] Đất khô `<30%` liên tục 3 lần đo → bơm chạy đúng `2.5s`.
- [ ] Sau khi bơm tắt → nghỉ đúng `12s` chờ ngấm (`BOM_CHO`).
- [ ] Trong lúc bơm, 2 đèn đỏ chớp mỗi `0.25s`.
- [ ] Đất vẫn `<40%` sau 5 đợt → `pumpLocked=true`, `pumpCount=5`, LCD `LOI:DAT`, không tự bơm nữa.
- [ ] Đất lên `>=40%` → reset `pumpCount=0`, `pumpLocked=false`.
- [ ] `PUMP UNLOCK` sau khi châm thêm nước → bơm có thể tưới lại.
- **Trạng thái:** ⬜ CHƯA CHẠY (đã đối chiếu tĩnh ✅).

### 3.3. PIR, nút bấm vật lý `IO25`, mưa và servo

**Nguồn:** PIR tự bật đèn (`:269-283`); nút nhấn ngắn `<1.2s` bật/tắt đèn + khóa PIR 5s (`:207-236`, `:54`); giữ `>=1.2s` đảo khóa PIR (`:226-229`); mưa xác nhận 3 lần ~`0.6s` → `165°`, khô `2s` → `15°` (`:238-267`, `:51-53`).

- [ ] Quơ tay trước PIR → đèn trắng tự bật và giữ sáng (khi `pirLocked=false`).
- [ ] Nhấn nhả nhanh nút `IO25` → bật/tắt đèn; khi tắt, PIR bị khóa tạm 5s.
- [ ] Giữ nút `IO25 >= 1.2s` → đảo `pirLocked`, có bíp dài/2 bíp ngắn tương ứng.
- [ ] Nhỏ nước lên tấm cảm biến mưa `IO23` ~`0.6s` → servo thu vào `165°`.
- [ ] Lau khô ~`2s` → servo đưa ra `15°`.
- [ ] Khi ở chế độ `OUT`/`IN`, servo giữ cưỡng bức, không tự đổi theo mưa.
- [ ] Servo ngắt xung sau `0.6s`, không rung rè.
- **Trạng thái:** ⬜ CHƯA CHẠY (đã đối chiếu tĩnh ✅).

---

## 4. Checklist Offline-First & tái kết nối

**Nguồn:** Wi-Fi non-blocking, `WiFi.setAutoReconnect(true)` (`:730-733`); không dùng `while()` chờ Wi-Fi/MQTT; thử TCP lại mỗi `5s` (`:624`); timeout CONNACK `4s` (`:656-663`); PINGREQ mỗi `15s` (`:672-676`); khi mất Wi-Fi dừng socket, đánh dấu offline (`:611-615`).

- [ ] Tắt router/ngắt Wi-Fi → nút bấm, PIR, mưa, lửa, đất, LCD, bơm, servo vẫn hoạt động tức thì, mạch không đơ.
- [ ] Serial hiện `OFFLINE`, không có vòng lặp chặn.
- [ ] Bật lại Wi-Fi → tự kết nối lại, Serial hiện `[MQTT OK]`, telemetry tiếp tục.
- [ ] Ngắt broker/tắt mạng đột ngột → firmware tự thử lại mỗi `~5s`, không treo.
- [ ] Broker không trả CONNACK → sau `4s` đóng socket và thử lại.
- [ ] Kết nối ổn định >15s → PINGREQ giữ keep-alive, không bị broker ngắt.
- [ ] Trong lúc bơm/servo đang chạy, firmware ưu tiên ổn định nguồn, không mở TCP mới (`:622-623`).
- **Trạng thái:** ⬜ CHƯA CHẠY (đã đối chiếu tĩnh ✅).

---

## 5. TLS — Đã triển khai (kiểm chứng tĩnh + compile, runtime chưa chạy)

**Hiện trạng:** Firmware dùng `WiFiClientSecure` khi `SMARTHOME_MQTT_USE_TLS=true`, nạp CA qua `setCACert`, và chỉ kết nối TLS khi đã có NTP hợp lệ, CA khác rỗng và đủ user/password. Cấu hình mặc định khi **không có** `secrets.h` vẫn là plaintext `broker.emqx.io:1883` cho kiểm thử cục bộ; triển khai VPS công khai **phải** dùng `secrets.h` với TLS `8883`.

Đã kiểm chứng trong Stage 6 (chưa nạp mạch):
- [x] TĨNH: có `#include <WiFiClientSecure.h>`, `secureClient.setCACert`, `secureClient.connect`, cổng mẫu `8883`, `configTime` cùng `time(nullptr)`.
- [x] COMPILE: `1-firmware-esp32/compile_firmware.ps1 -TlsProbe` PASS (fallback + TLS probe) với `arduino-cli 1.6.0`, `esp32:esp32 3.3.12`.
- [x] VỆ SINH: `secrets.h` bị Git ignore, `secrets.example.h` chỉ chứa placeholder, không hardcode IPv4/credential.
- [ ] CHƯA CHẠY: bắt tay TLS thật tới broker VPS, đo thời gian, reconnect khi mất mạng.
- [ ] CHƯA CHẠY: xác nhận ACL hai tài khoản (ESP32/backend) trên broker thật.

Quy trình cấp phát CA/tài khoản và checklist COM/phần cứng: `1-firmware-esp32/HANDOFF_CHECKLIST.md`. Kiểm tra tĩnh tái lập: `1-firmware-esp32/verify_firmware_contract.ps1`.

**Trạng thái:** đã triển khai và compile-verified; **runtime TLS vẫn phải thử trên hạ tầng thật**, không tính là PASS nghiệm thu thiết bị.

---

## 6. Những việc KHÔNG thực hiện trong lần lập checklist

- [x] Không sửa `1-firmware-esp32/`.
- [x] Không sửa `docs/MQTT_API_CONTRACT.md` hay bất kỳ hợp đồng dữ liệu nào.
- [x] Không nạp firmware xuống mạch.
- [x] Không gửi/nhận gói MQTT thật.
- [x] Không commit / push / merge / deploy.
- [x] Không thay đổi cấu hình Wi-Fi hay broker.

---

## 7. Kết luận

| Hạng mục | Kết quả |
| :--- | :--- |
| Đối chiếu tĩnh 15 trường telemetry | ✅ Đủ 15 trường, đúng tên/kiểu theo hợp đồng |
| Đối chiếu tĩnh 5 lệnh điều khiển | ✅ Đủ `LIGHT`, `PIR_LOCK`, `SERVO`, `PUMP`, `ALARM_TEST` và các `value` hợp lệ |
| Báo cháy ngắt bơm | ✅ Có logic tĩnh; ⬜ chưa chạy thực tế |
| Tưới `2.5s` / nghỉ `12s` / khóa `5` đợt | ✅ Có logic tĩnh; ⬜ chưa chạy thực tế |
| PIR / nút bấm / mưa / servo | ✅ Có logic tĩnh; ⬜ chưa chạy thực tế |
| Offline-First & reconnect | ✅ Có logic tĩnh; ⬜ chưa chạy thực tế |
| TLS | ✅ Có trong mã + compile-verified; ⬜ chưa chạy runtime |

**Kết luận:** Firmware **đạt yêu cầu đối chiếu tĩnh** với hợp đồng MQTT và đặc tả chức năng. **Chưa thể kết luận PASS nghiệm thu runtime** vì chưa nạp firmware, chưa có Wi-Fi thật và chưa gửi/nhận MQTT. Cần thực hiện đầy đủ các mục `⬜ CHƯA CHẠY` ở trên trong buổi kiểm thử phần cứng để chuyển trạng thái sang PASS/FAIL.

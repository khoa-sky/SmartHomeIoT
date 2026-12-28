# Sora Home · Hợp đồng MQTT, SignalR, REST và tài khoản

[Hệ thống và Wi-Fi](SYSTEM_SPECIFICATION.md) · [Quy trình vận hành](TEAM_WORKFLOW_AND_GIT_RULES.md) · [Tài khoản và phân quyền](#tai-khoan)

Tài liệu này quy định chuẩn gói tin `JSON` thống nhất giữa **4 mảng**:
1. **Firmware ESP32 (`1-firmware-esp32`)** & công cụ test **`MQTTX`** *(Thành viên 2)*
2. **Backend C# ASP.NET Core (`2-backend-csharp`)** *(Nhóm trưởng)*
3. **Giao diện Web React + Tailwind CSS (`3-frontend-react`)** *(Thành viên 3)*
4. **Ứng dụng Di động React Native Expo (`4-mobile-react-native`)** *(Thành viên 4)*

---

## 1. Cấu hình Kết nối MQTT Broker Mặc định

- **Host:** `broker.emqx.io` *(hoặc `127.0.0.1` nếu chạy Local Broker)*
- **Port TCP:** `1883`
- **Topic ESP32 gửi dữ liệu lên (Publish mỗi 1 giây):** `smarthome/khoa2026/telemetry`
- **Topic gửi lệnh điều khiển xuống ESP32 (Subscribe):** `smarthome/khoa2026/command`

---

## 2. Chuẩn Gói Tin 1: Dữ liệu Cảm biến & Trạng thái (`Telemetry JSON`)

- **Topic MQTT:** `smarthome/khoa2026/telemetry`
- **Sự kiện SignalR (C# bắn lên React):** `ReceiveTelemetry`
- **API lấy trạng thái mới nhất:** `GET /api/device/status`

```json
{
  "temp": 32.4,
  "hum": 67.0,
  "soil": 38,
  "flame": 45,
  "fireAlert": false,
  "pir": false,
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

### Giải thích ý nghĩa từng trường:
| Trường | Kiểu | Mô tả |
| :--- | :---: | :--- |
| `temp` | `float` | Nhiệt độ môi trường (`°C`) từ cảm biến `DHT20` (`0x38`). |
| `hum` | `float` | Độ ẩm không khí (`%`) từ cảm biến `DHT20` (`0x38`). |
| `soil` | `int` | Độ ẩm đất (`0 - 100%`) từ cảm biến `LM393` (`IO35`). `< 30%` là khô, `>= 40%` là đủ ẩm. |
| `flame` | `int` | Giá trị ADC cảm biến lửa `MKE-S04` (`IO34`, Active-LOW: `< 15` là có lửa). |
| `fireAlert` | `bool` | `true` khi đang trong trạng thái Báo cháy khẩn cấp (`coLua`). |
| `pir` | `bool` | `true` khi cảm biến `PIR HC-SR501` (`IO27`) phát hiện chuyển động. |
| `pirLocked` | `bool` | `true` khi đã Khóa cảm biến tự động PIR (Chế độ Đi ngủ - `khoaPIR`). |
| `rain` | `bool` | `true` khi cảm biến nước mưa `HS0217V` (`IO23`) xác nhận có mưa (`coMua`). |
| `servoAngle` | `int` | Góc hiện tại của động cơ Servo `SG90` (`IO33`): `15` (Phơi đồ) hoặc `165` (Thu đồ). |
| `servoMode` | `string` | `"AUTO"` (Tự động theo mưa), `"OUT"` (Cưỡng bức phơi ra `15°`), `"IN"` (Cưỡng bức thu vào `165°`). |
| `lightOn` | `bool` | `true` khi Đèn Trắng phòng khách `MKE-M01` (`IO32`) đang sáng. |
| `redLedOn` | `bool` | `true` khi Cụm 2 Đèn Đỏ cảnh báo (`IO14`) đang chớp sáng. |
| `pumpOn` | `bool` | `true` khi Relay Máy bơm (`IO26`) đang chạy tưới nước. |
| `pumpLocked` | `bool` | `true` khi Máy bơm bị khóa an toàn sau 5 lần tưới mà đất chưa ẩm (`[KHOA BOM]`). |
| `pumpCount` | `int` | Số đợt tưới liên tiếp hiện tại (`0 - 5`). |

---

## 3. Chuẩn Gói Tin 2: Lệnh Điều Khiển Từ Xa (`Command JSON`)

- **Topic MQTT:** `smarthome/khoa2026/command`
- **API gửi lệnh từ React lên C#:** `POST /api/device/command`

```json
{
  "cmd": "LIGHT",
  "value": "ON"
}
```

### Danh sách 5 lệnh điều khiển hợp lệ:

| STT | Thiết bị | Giá trị `cmd` | Các giá trị `value` hỗ trợ | Hành vi thực hiện tại mạch ESP32 |
| :-: | :--- | :---: | :---: | :--- |
| **1** | **Đèn Trắng (`IO32`)** | `"LIGHT"` | `"ON"` / `"OFF"` / `"TOGGLE"` | Bật hoặc Tắt Đèn Trắng phòng khách (khi tắt sẽ khóa tạm PIR 5 giây). |
| **2** | **Chế độ PIR (`IO27`)** | `"PIR_LOCK"` | `"LOCK"` / `"UNLOCK"` / `"TOGGLE"` | Khóa PIR (tắt đèn + kêu 1 tiếng Bíp dài `300ms`) hoặc Mở lại PIR (kêu 2 tiếng Bíp ngắn). |
| **3** | **Giàn phơi (`IO33`)** | `"SERVO"` | `"AUTO"` / `"OUT"` / `"IN"` | `"AUTO"`: Tự động theo cảm biến mưa; `"OUT"`: Quay ra `15°`; `"IN"`: Quay thu vào `165°`. |
| **4** | **Máy bơm (`IO26`)** | `"PUMP"` | `"START"` / `"STOP"` / `"UNLOCK"` | `"START"`: Bơm tưới ngay 1 đợt `2.5s`; `"STOP"`: Ngắt bơm ngay; `"UNLOCK"`: Mở khóa lỗi `[KHOA BOM]`. |
| **5** | **Còi & 2 Đèn Đỏ** | `"ALARM_TEST"` | `"ON"` / `"OFF"` | Kêu còi Bíp + Chớp 2 Đèn Đỏ trong 2 giây để kiểm tra hệ thống báo động từ xa. |

### Kết quả gửi lệnh qua REST

- `POST /api/device/command` trả **202 Accepted** khi backend đã ghi khung MQTT QoS 0 vào kết nối broker. Phản hồi có `success=true`, `brokerDelivered=true`, `deviceConfirmed=false` và `latestState` là telemetry cuối cùng **chưa bị sửa giả định**. `brokerDelivered` không chứng minh ESP32 đã thực thi; chỉ telemetry đến sau mới chứng minh trạng thái thiết bị.
- Khi broker không kết nối hoặc ghi thất bại, API trả **503 Service Unavailable** với `success=false`, `brokerDelivered=false`, `deviceConfirmed=false`; không đổi trạng thái thiết bị và không ghi nhật ký “đã gửi”.
- Lệnh sai tên/giá trị vẫn trả **400 Bad Request**. 15 trường telemetry và 5 nhóm lệnh MQTT ở trên giữ nguyên.

---

## 4. Danh sách REST API trên Backend C# (`http://localhost:5000`)

1. **`GET /api/device/status`**: Lấy gói tin trạng thái `Telemetry` mới nhất của mạch ESP32.
2. **`POST /api/device/command`**: Gửi lệnh điều khiển xuống mạch ESP32 (Body: `{"cmd": "...", "value": "..."}`).
3. **`GET /api/analytics/summary`**: Lấy các chỉ số thống kê tổng hợp (Nhiệt độ/Độ ẩm Max-Min-Avg, tổng số lần bơm, số lần phát hiện người, số lần mưa, số lần báo cháy).
4. **`GET /api/analytics/history?limit=50`**: Lấy danh sách lịch sử thông số cảm biến để vẽ biểu đồ.
5. **`GET /api/analytics/logs?category=ALL&limit=100`**: Lấy danh sách nhật ký sự kiện (`EventLogs`).
6. **`GET /api/analytics/export-csv`**: Tải file báo cáo thống kê định dạng Excel (`.CSV` có hỗ trợ tiếng Việt `UTF-8 BOM`).

---

## 5. Hướng dẫn Cấu hình & Kiểm thử bằng Phần mềm `MQTTX`

Công cụ **`MQTTX`** cho phép kiểm thử toàn bộ luồng dữ liệu **Backend C# ↔ Web React ↔ App Mobile** ngay cả khi chưa cắm mạch thật, và kiểm thử trực tiếp **Mạch Vietduino ESP32** khi đã nạp firmware.

### 5.1. Tạo kết nối mới trong MQTTX
1. Mở **MQTTX** → bấm **`+` (New Connection)**.
2. Điền thông số:
   - **Name:** `SmartHomeIoT`
   - **Client ID:** *(giữ mặc định hoặc đặt `MQTTX-Test-TV2`)*
   - **Host:** `mqtt://` `broker.emqx.io`
   - **Port:** `1883`
   - **MQTT Version:** `3.1.1`
3. Bấm **Connect** (góc trên bên phải).
4. Bấm **`+ New Subscription`** → nhập Topic: `smarthome/khoa2026/#` → **Confirm** để theo dõi đồng thời cả `telemetry` và `command`.

---

## 6. Bộ Gói Tin JSON Mẫu Giả Lập `Telemetry` (6 Kịch bản)

> **Cách dùng:** Ở khung gửi phía dưới của `MQTTX`, chọn định dạng **JSON**, nhập Topic `smarthome/khoa2026/telemetry`, dán từng gói tin dưới đây và bấm **Send** để kiểm tra phản hồi trên Backend C#, Web React và App Mobile.

### Kịch bản 1: Trạng thái bình thường (An toàn, khô ráo, đất đủ ẩm)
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

### Kịch bản 2: Phát hiện chuyển động PIR → Tự bật Đèn Trắng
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

### Kịch bản 3: Đã khóa cảm biến PIR (Chế độ Đi ngủ — đèn tắt)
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

### Kịch bản 4: Phát hiện trời mưa → Servo tự thu giàn phơi vào `165°`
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

### Kịch bản 5A: Đất khô (`< 30%`) → Máy bơm đang tưới đợt `1/5` + 2 Đèn Đỏ nháy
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

### Kịch bản 5B: Bảo vệ máy bơm → Khóa bơm an toàn sau `5/5` đợt tưới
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

### Kịch bản 6: Cảnh báo cháy khẩn cấp (`flame < 15`, `fireAlert: true`)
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

---

## 7. Bộ Gói Tin JSON Mẫu cho 5 Lệnh Điều Khiển (`Command`)

> **Cách dùng:** Nhập Topic `smarthome/khoa2026/command`, chọn **JSON**, gửi lần lượt các gói tin dưới đây để kiểm thử mạch ESP32 thật (hoặc kiểm tra khi Web/Mobile bấm nút).

1. **Điều khiển Đèn Trắng (`LIGHT`):**
   - Bật đèn: `{"cmd": "LIGHT", "value": "ON"}`
   - Tắt đèn (khóa tạm PIR 5s): `{"cmd": "LIGHT", "value": "OFF"}`
   - Đảo trạng thái: `{"cmd": "LIGHT", "value": "TOGGLE"}`

2. **Khóa / Mở cảm biến chuyển động PIR (`PIR_LOCK`):**
   - Khóa PIR (tắt đèn + kêu 1 tiếng Bíp dài 300ms): `{"cmd": "PIR_LOCK", "value": "LOCK"}`
   - Mở lại PIR (kêu 2 tiếng Bíp ngắn): `{"cmd": "PIR_LOCK", "value": "UNLOCK"}`
   - Đảo trạng thái: `{"cmd": "PIR_LOCK", "value": "TOGGLE"}`

3. **Điều khiển Giàn phơi Servo SG90 (`SERVO`):**
   - Tự động theo cảm biến mưa: `{"cmd": "SERVO", "value": "AUTO"}`
   - Cưỡng bức đưa đồ ra (`15°`): `{"cmd": "SERVO", "value": "OUT"}`
   - Cưỡng bức thu đồ vào (`165°`): `{"cmd": "SERVO", "value": "IN"}`

4. **Điều khiển Máy bơm tưới cây (`PUMP`):**
   - Tưới ngay 1 đợt (`2.5s`): `{"cmd": "PUMP", "value": "START"}`
   - Dừng bơm khẩn cấp: `{"cmd": "PUMP", "value": "STOP"}`
   - Mở khóa lỗi `[KHOA BOM]` & reset số đợt về `0`: `{"cmd": "PUMP", "value": "UNLOCK"}`

5. **Kiểm tra Còi & Cụm 2 Đèn Đỏ (`ALARM_TEST`):**
   - Bật test báo động (`2s`): `{"cmd": "ALARM_TEST", "value": "ON"}`
   - Tắt test báo động ngay: `{"cmd": "ALARM_TEST", "value": "OFF"}`

---

## 8. Bảng Checklist Nghiệm Thu Kiểm Thử 2 Chiều (Thành viên 2)

| STT | Kịch bản kiểm thử | Hành động thực hiện | Kết quả mong đợi (Pass) |
| :-: | :--- | :--- | :--- |
| **1** | **ESP32 → MQTTX (`Telemetry`)** | Cấp nguồn ESP32 đã điền Wi-Fi 2.4GHz, mở Serial Monitor `115200 baud` & MQTTX | Serial hiện `[MQTT OK]`, MQTTX nhận gói JSON đủ 15 trường mỗi `1s` tại `smarthome/khoa2026/telemetry`. |
| **2** | **Offline-First khi mất Wi-Fi** | Tắt bộ phát Wi-Fi / điền sai mật khẩu Wi-Fi, bấm nút vật lý `IO25` | Đèn sáng/tắt ngay lập tức, đè giữ `1.2s` kêu Bíp khóa PIR, cảm biến mưa/lửa/đất vẫn chạy bình thường. |
| **3** | **MQTTX → ESP32 (`LIGHT` & `PIR_LOCK`)** | Publish `LIGHT ON/OFF` và `PIR_LOCK LOCK/UNLOCK` vào `command` | Đèn bật/tắt ngay; khóa PIR kêu 1 Bíp dài, mở PIR kêu 2 Bíp ngắn; LCD cập nhật `PIR:OFF`; gửi lại `telemetry` ngay. |
| **4** | **MQTTX → ESP32 (`SERVO`)** | Publish `SERVO IN`, `SERVO OUT`, `SERVO AUTO` | Servo quay êm đến `165°`/`15°`, ngắt xung PWM sau `0.6s` không rung rè; `telemetry` cập nhật đúng `servoAngle` & `servoMode`. |
| **5** | **MQTTX → ESP32 (`PUMP` & `ALARM_TEST`)** | Publish `PUMP START`, `PUMP STOP`, `PUMP UNLOCK`, `ALARM_TEST ON` | Bơm chạy `2.5s` kèm nháy 2 đèn đỏ (không bật nếu đang báo cháy); `ALARM_TEST ON` hú còi + chớp đèn đỏ `2s` rồi tự tắt. |
| **6** | **MQTTX → C# → Web/Mobile (Giả lập không cần mạch)** | Publish lần lượt Kịch bản 1 → 6 vào `telemetry` | Backend C# tự chuyển `Online = true`, ghi `EventLogs`, Web hiện Modal báo cháy ở Kịch bản 6, Mobile rung điện thoại. |

## 9. Bổ sung hợp đồng giai đoạn 6

- `GET /api/system/info` trả `{ authRequired, ... }` và cho phép truy cập không token để Web/Mobile biết có cần đăng nhập. `GET /` vẫn dành cho công cụ LAN cũ.
- Khi `ASPNETCORE_ENVIRONMENT=Production` hoặc `Auth:Enabled=true`, mọi REST API còn lại và `/hubs/smarthome` yêu cầu JWT Bearer. Thiếu/hết hạn token trả `401`. Tài khoản `viewer` chỉ xem; `operator` mới được `POST /api/device/command`, viewer nhận `403`.
- `POST /api/auth/login` nhận `{ "username": "...", "password": "..." }`, trả `{ accessToken, tokenType: "Bearer", expiresAt, role }` hoặc `401`; giới hạn 5 lần/phút/IP. Token hết hạn sau 30 phút. Không đặt token vào localStorage hay log; SignalR dùng `accessTokenFactory`.
- Backend MQTT Production bắt buộc TLS với username/password; firmware dùng `secrets.h` cục bộ, chứng chỉ CA của broker và tài khoản riêng. Topic vẫn là cặp `telemetry`/`command` theo cấu hình; payload **không đổi**: 15 trường và 5 lệnh.
- Broker phải cấp ACL theo hướng: ESP32 publish telemetry/subscribe command; backend subscribe telemetry/publish command. HTTP `202` ở lệnh chỉ xác nhận đã ghi gói MQTT QoS 0 vào socket broker, không xác nhận mạch đã thực thi; `503` báo broker chưa nhận được. UI chỉ đổi trạng thái thiết bị theo telemetry mới.
- Hướng dẫn cấu hình triển khai: `deploy/README.md`. Các kịch bản xác thực đã có smoke test cục bộ; TLS broker/4G/thiết bị vật lý vẫn phải thử trên hạ tầng thật.
## 10. Chuyển đổi Admin/User trên nhánh thử nghiệm

Chỉ dùng với bản Web tích hợp và API có `Accounts:Enabled=true`. Khi `GET /api/system/info` thiếu `accountAccess` hoặc trả false, dùng mục 9. Không tự ánh xạ operator/viewer. Telemetry, Command, URL hub và API nhà giữ nguyên. Cả admin và user đã xác thực được điều khiển nhà. Chỉ admin dùng /api/admin/*.

- Web gửi POST JSON với X-Sora-Client bằng web, cùng origin với API. Các trường đầu vào là chuỗi, gồm cả remember ("true" hoặc "false"). Dùng Authorization Bearer cho phiên đã xác thực. Cookie Secure, HttpOnly, SameSite Strict tách riêng bằng chứng thiết bị, yêu cầu và gia hạn.
- POST /api/auth/login nhận username, password, device, remember và code khi cần. Khi thành công trả accessToken, role, username, expiresAt, tokenType. Khi chưa đủ điều kiện trả status mfa_required, change_required kèm ticket hoặc pending kèm id, label, code, expires. Chưa có token thì không mở hub.
- POST /api/auth/approval/status hoặc /cancel trong cùng nhóm approval nhận id yêu cầu cùng cookie khởi tạo. Mã chỉ để đối chiếu. Khi approved, status đổi quyền một lần thành phiên. POST /api/auth/refresh xoay cookie và phiên. POST /api/auth/logout đóng phiên.
- GET /api/auth/me trả hồ sơ, devices và history. POST cùng nhóm cho profile (name), password (password, newPassword), email/request (email, password), email/verify (code), sessions/end (id phiên), sessions/others, devices/revoke (id thiết bị).
- POST /api/auth/recovery/request nhận username. verify nhận username, code và trả ticket. reset nhận username, ticket, newPassword. POST /api/auth/temporary nhận cùng ba trường để đổi mật khẩu tạm.
- GET /api/admin/overview trả chủ nhà, danh sách yêu cầu, thiết bị và nhật ký. POST cùng nhóm cho approve, reject (id yêu cầu), lock, unlock, reset (password của Admin), sessions/end và devices/revoke. Mật khẩu tạm chỉ trả một lần.
- 401 yêu cầu xác thực lại, 403 giữ phiên hợp lệ, 409 yêu cầu không còn hiệu lực, 429 cần chờ. Không gửi lại lệnh điều khiển tự động.

Xem [điều kiện chuyển đổi](TEAM_WORKFLOW_AND_GIT_RULES.md#chuyen-tai-khoan) và đối chiếu trạng thái triển khai trong [tracker](progress/index.html).

<a id="tai-khoan"></a>

## Tài khoản, quyền và thiết bị tin cậy

**Phiên bản 1.0 · 21/12/2026 · Phạm vi nghiệp vụ đã thống nhất, chưa triển khai**

Một ngôi nhà có đúng **một Admin** và **một User (chủ nhà)**. Cả hai dùng chung màn hình đăng nhập, Dashboard và toàn bộ chức năng Smart Home trên Web và Mobile. Chỉ Admin thấy thêm **Cài đặt → Quản trị tài khoản**. Chủ nhà dùng đồng thời laptop và điện thoại sau khi từng thiết bị được duyệt.

### 1. Quyền của hai tài khoản

| Chức năng | Admin | User |
|---|---|---|
| Xem cảm biến, trạng thái, SignalR và cảnh báo cháy | Có | Có |
| Điều khiển đèn, PIR, giàn phơi, bơm kể cả mở khóa, thử báo cháy | Có | Có |
| Thống kê, lịch sử, nhật ký thiết bị, xuất CSV và cài đặt hiện có | Có | Có |
| Sửa hồ sơ cá nhân, đổi và khôi phục mật khẩu, ghi nhớ đăng nhập | Có | Có |
| Xem lịch sử đăng nhập, đăng xuất phiên khác và thu hồi thiết bị của mình | Có | Có |
| Cấp lại mật khẩu, khóa hoặc mở khóa User | Có | Không |
| Duyệt, từ chối hoặc thu hồi thiết bị và phiên của User | Có | Không |
| Xem nhật ký bảo mật quản trị | Có | Không |

- Không đăng ký công khai, tạo tài khoản thứ ba, tự chọn vai trò hay đổi vai trò qua hồ sơ. Cấp lại tài khoản giữ nguyên định danh User và lịch sử.
- Web và Mobile ẩn toàn bộ mục quản trị với User, kể cả liên kết sâu và thông báo chờ duyệt. Backend kiểm tra quyền trên từng yêu cầu, kể cả khi gọi trực tiếp.
- Duyệt **thiết bị đăng nhập** là duyệt một hồ sơ trình duyệt hoặc một bản cài ứng dụng. Không cần duyệt từng lệnh hoặc từng ESP32. Không thêm công tắc phân quyền riêng cho đèn, bơm hay các chức năng khác.
- Giữ [hợp đồng MQTT](MQTT_API_CONTRACT.md), 15 trường telemetry và 5 nhóm lệnh `LIGHT`, `PIR_LOCK`, `SERVO`, `PUMP`, `ALARM_TEST`. Các cơ chế an toàn và tự động của ESP32 tiếp tục hoạt động độc lập.

### 2. Đăng nhập và duyệt thiết bị

Ví dụ, chủ nhà đã đăng nhập trên laptop và muốn dùng thêm điện thoại. Sau khi nhập đúng mật khẩu trên điện thoại, chủ nhà thấy mã yêu cầu. Admin đối chiếu mã với chủ nhà rồi duyệt trong Cài đặt. Điện thoại hoàn tất đăng nhập mà laptop vẫn hoạt động.

```mermaid
flowchart TD
    A[Đăng nhập Web hoặc Mobile] --> B{Thông tin đúng và tài khoản hoạt động?}
    B -- Không --> C[Từ chối truy cập]
    B -- Có --> D{Vai trò từ máy chủ}
    D -- Admin --> E[Xác thực bảo mật Admin]
    E -- Đạt --> F[Dashboard và mục Quản trị]
    E -- Không đạt --> C
    D -- User --> G{Thiết bị còn được tin cậy?}
    G -- Có --> H[Dashboard chủ nhà]
    G -- Chưa --> I[Chờ duyệt và hiển thị mã yêu cầu]
    I --> J{Admin đối chiếu và quyết định}
    J -- Duyệt --> K[Xác nhận đúng thiết bị và yêu cầu còn hạn]
    K -- Đạt --> H
    K -- Không đạt --> C
    J -- Từ chối hoặc hết hạn --> C
```

#### Quy tắc xử lý

1. Ứng dụng kiểm tra máy chủ và phiên hiện tại. Nếu không xác định được trạng thái xác thực, hiển thị lỗi kết nối và nút thử lại. Không tự vào Dashboard.
2. Thiết bị User mới chỉ nhận quyền theo dõi yêu cầu của chính nó. Màn hình chờ có tên thiết bị, nền tảng, thời gian, mã đối chiếu, trạng thái, **Kiểm tra lại** và **Hủy**. Chưa được đọc dữ liệu nhà, xuất CSV, kết nối hub Smart Home hay gửi lệnh.
3. Admin thấy danh sách chờ trên cả hai nền tảng. Mỗi yêu cầu chỉ được xử lý một lần. Nếu hai nơi cùng duyệt, quyết định hợp lệ đầu tiên có hiệu lực. Yêu cầu bị từ chối, hủy hoặc hết hạn phải tạo lại.
4. Khi được duyệt, ứng dụng tự kiểm tra lại. Backend xác nhận đúng tài khoản, đúng thiết bị khởi tạo và yêu cầu còn hiệu lực trước khi cấp phiên. Mã hiển thị chỉ dùng để đối chiếu, không dùng riêng để đăng nhập.
5. Đổi Wi-Fi hoặc chuyển sang 4G không làm mất quyền. Trình duyệt khác, xóa dữ liệu hoặc cài lại làm mất bằng chứng tin cậy thì cần duyệt lại. Không dùng IP, tên máy hay chuỗi nhận diện trình duyệt làm bằng chứng duy nhất.

**Đề xuất cho Admin duy nhất** — Xác thực thêm bằng ứng dụng tạo mã một lần khi đăng nhập trên thiết bị mới. Cấp mã dự phòng dùng một lần khi khởi tạo, lưu ngoại tuyến. Không để Admin phải tự duyệt từ một phiên đã mất. Cần chốt cách khôi phục khi mất cả thiết bị lẫn mã dự phòng trước khi phát hành.

### 3. Màn hình Web và Mobile

| Vị trí | Hành vi bắt buộc |
|---|---|
| Đăng nhập chung | Tên đăng nhập, mật khẩu, hiện/ẩn mật khẩu, ghi nhớ đăng nhập và Quên mật khẩu. Không có bộ chọn vai trò. |
| Cài đặt → Tài khoản của tôi | Hồ sơ, email khôi phục đã xác minh, đổi mật khẩu, lịch sử đăng nhập, thiết bị và đăng xuất. Đổi email cần xác thực lại và xác minh email mới. |
| Thiết bị của tôi | Tên, nền tảng, lần hoạt động cuối, nhãn phiên hiện tại. Phân biệt đăng xuất phiên và thu hồi tin cậy. |
| Cài đặt → Quản trị tài khoản | Chỉ Admin thấy. Hiển thị User duy nhất, trạng thái, email che một phần, số thiết bị, yêu cầu chờ và thao tác quản trị. |
| Quản trị → Cấp lại mật khẩu | Xác nhận đúng User, cảnh báo các phiên sẽ bị đóng, yêu cầu Admin xác thực lại trước khi cấp. |
| Quản trị → Nhật ký bảo mật | Ai thực hiện, tài khoản hoặc thiết bị liên quan, thời điểm, hành động và kết quả. Không ghi mật khẩu, OTP, mã dự phòng hay token. |

Khi đổi tài khoản trên cùng máy, xóa dữ liệu phiên trước, đóng SignalR và đặt lại điều hướng trước khi hiển thị giao diện mới. User không được thấy thoáng qua dữ liệu quản trị.

### 4. Đổi, quên và cấp lại mật khẩu

```mermaid
flowchart TD
    A[Quên mật khẩu] --> B{Truy cập được email đã xác minh?}
    B -- Có --> C[Xác minh OTP một lần]
    B -- User mất email --> D[Admin xác minh chủ nhà và cấp mật khẩu tạm]
    B -- Admin mất email --> E[Quy trình khôi phục Admin riêng]
    C -- Hợp lệ --> F[Đặt mật khẩu mới]
    D --> G[User đăng nhập giới hạn bằng mật khẩu tạm]
    G --> F
    F --> H[Thu hồi phiên cũ và yêu cầu đăng nhập lại]
    H --> I[Kiểm tra thiết bị tin cậy]
```

- **Đổi mật khẩu cá nhân.** Xác minh mật khẩu hiện tại, nhập và xác nhận mật khẩu mới. Sau khi lưu, thu hồi các phiên của tài khoản đó.
- **Quên mật khẩu.** Trả cùng thông báo dù email có tồn tại hay không. OTP gắn với tài khoản và mục đích, giới hạn số lần thử và gửi lại. Cấp mã mới làm mất hiệu lực mã cũ. Xác minh thành công chỉ cho phép đặt mật khẩu mới.
- **Admin cấp lại cho User.** Sau khi xác minh chủ nhà, Admin cấp mật khẩu tạm dùng một lần, chỉ hiển thị lúc cấp để chuyển qua kênh riêng. Vô hiệu mật khẩu cũ, các phiên, mã khôi phục và yêu cầu duyệt đang chờ ngay khi cấp. Buộc đổi mật khẩu trước khi vào Dashboard. Admin không xem được mật khẩu cá nhân của User.
- **Sau khôi phục.** Không tự mở khóa tài khoản, duyệt thiết bị mới hoặc khôi phục thiết bị đã thu hồi. User không thể đặt lại mật khẩu Admin.

### 5. Vòng đời phiên và thiết bị

| Thao tác | Kết quả |
|---|---|
| Đăng xuất | Kết thúc phiên đã chọn. Thiết bị vẫn được tin cậy cho lần đăng nhập bằng mật khẩu tiếp theo. |
| Đăng xuất tất cả thiết bị khác | Hủy mọi phiên khác của chính tài khoản, giữ phiên hiện tại. |
| Thu hồi điện thoại bị mất | Hủy tin cậy và mọi phiên trên điện thoại đó. Laptop tiếp tục hoạt động. User phải được duyệt lại nếu đăng nhập trên điện thoại đó. |
| Khóa User | Hủy toàn bộ phiên và yêu cầu chờ của User, chặn đăng nhập và gia hạn. Admin vẫn sử dụng Smart Home. |
| Mở khóa User | Cho phép đăng nhập lại, không hồi sinh phiên cũ. |
| Mất mạng hoặc ứng dụng trở lại từ nền | Kiểm tra phiên trước khi kết nối lại, không tự phát lại lệnh điều khiển. |

Backend kiểm tra trạng thái tài khoản, phiên và thiết bị trên mỗi yêu cầu được bảo vệ. Khi thu hồi, chặn yêu cầu tiếp theo và ngắt kết nối SignalR liên quan, không đợi JWT hết hạn. Thiết bị offline bị từ chối khi kết nối lại. Lệnh đã chuyển cho MQTT không thể thu hồi bằng đăng xuất.

### 6. Đề xuất kỹ thuật để nhóm triển khai

Các lựa chọn dưới đây cần được đồng bộ vào [hợp đồng API](MQTT_API_CONTRACT.md) trước khi thay đổi backend và hai client. Đây là thiết kế đích, chưa phải API đang chạy.

| Nhóm | Hợp đồng dự kiến |
|---|---|
| Đăng nhập | Giữ `POST /api/auth/login`. Phân biệt thành công, chờ duyệt, cần đổi mật khẩu và cần xác thực thêm. Chỉ trả token Smart Home khi đủ điều kiện. |
| Hồ sơ và phiên | `GET /api/auth/me` trả vai trò từ server. Bổ sung gia hạn, đăng xuất, danh sách phiên và thu hồi thiết bị của chính mình. |
| Khôi phục | Tách yêu cầu OTP, xác minh, đặt mật khẩu mới và đổi mật khẩu khi đang đăng nhập. |
| Quản trị | Nhóm `/api/admin/*` chỉ chấp nhận Admin. Đối tượng cấp lại mật khẩu và khóa luôn là User duy nhất. |
| Smart Home | Cả `admin` và `user` có phiên hợp lệ được dùng API thiết bị, analytics và `/hubs/smarthome`. Từ chối vai trò lạ. |
| Lỗi | `401` khi phiên không hợp lệ, gia hạn tối đa một lần nếu đủ điều kiện. `403` khi thiếu quyền, giữ phiên hợp lệ. `429` khi vượt giới hạn. Không tự thử lại lệnh MQTT. |

- PostgreSQL lưu hai tài khoản với ràng buộc duy nhất theo vai trò, thiết bị tin cậy, yêu cầu duyệt, phiên, thông tin khôi phục và nhật ký. Dùng ASP.NET Core Identity để quản lý mật khẩu. Không lưu bí mật khôi phục dạng rõ.
- Access token giữ trong bộ nhớ. Ghi nhớ đăng nhập dùng refresh token xoay vòng, có thu hồi. Web dùng cookie HttpOnly, Secure, SameSite và bảo vệ CSRF cho thao tác dùng cookie. Mobile dùng SecureStore. Tách bằng chứng tin cậy khỏi phiên đăng nhập.
- Thông số đề xuất để chốt khi triển khai gồm JWT 30 phút, ghi nhớ tối đa 30 ngày, OTP 6 chữ số trong 5 phút, yêu cầu duyệt và mật khẩu tạm hết hạn sau 15 phút. Giữ giới hạn đăng nhập hiện tại 5 lần/phút/IP và bổ sung giới hạn theo tài khoản.

#### Chuyển từ phiên bản hiện tại

1. Hợp đồng giai đoạn 6 dùng `operator` và `viewer`. Xác minh danh tính chủ nhà, tạo riêng Admin và User qua quy trình khởi tạo một lần. Không tự nâng `viewer` lên quyền điều khiển hoặc gán `operator` làm Admin.
2. Sao lưu dữ liệu, chốt hợp đồng và phiên bản Web/Mobile tương thích. Thiết lập kênh khôi phục Admin và email gửi OTP trước khi bật quy trình mới.
3. Chuyển đồng bộ backend và client, vô hiệu phiên cũ, yêu cầu đăng nhập lại và duyệt thiết bị User. Giữ dữ liệu cảm biến và nhật ký cũ. Có phương án khôi phục nếu không đăng nhập được bằng Admin.

### 7. Tiêu chí nghiệm thu

Các kịch bản dưới đây **chưa được kiểm thử**. Kiểm tra trên Web và Mobile, đối chiếu kết quả backend với giao diện.

| ID | Tình huống | Kết quả yêu cầu |
|---|---|---|
| AC01 | Khởi tạo lại hệ thống | Chỉ một Admin và một User, không tạo trùng hoặc đăng ký công khai. |
| AC02 | Lần lượt đăng nhập hai vai trò | Cả hai dùng Dashboard, 5 nhóm lệnh, cảnh báo, thống kê và CSV. Chỉ Admin thấy Quản trị. |
| AC03 | User mở đường dẫn quản trị hoặc gọi API cấp mật khẩu | Giao diện chặn, API trả 403, không thay đổi tài khoản, phiên User vẫn dùng được. |
| AC04 | Laptop đã duyệt, điện thoại đang chờ | Laptop hoạt động. Điện thoại chưa đọc được dữ liệu, mở hub hoặc gửi lệnh. Sau duyệt cả hai dùng đồng thời. |
| AC05 | Yêu cầu bị từ chối, hủy, hết hạn hoặc xử lý hai lần | Không cấp phiên từ yêu cầu mất hiệu lực, không tạo thêm thiết bị tin cậy. |
| AC06 | Thu hồi điện thoại khi online và offline | Ngừng dữ liệu và lệnh trên điện thoại, không gia hạn được, laptop không bị đăng xuất. |
| AC07 | Admin cấp lại mật khẩu User | Mật khẩu và phiên cũ mất hiệu lực. Mật khẩu tạm dùng một lần, bắt buộc đổi trước khi vào nhà. |
| AC08 | OTP sai, hết hạn, dùng lại hoặc gửi lại | Chỉ mã mới nhất còn hạn và đúng mới cho đặt lại mật khẩu một lần. Không bỏ qua bước duyệt thiết bị. |
| AC09 | Khóa rồi mở khóa User | REST, SignalR và gia hạn bị chặn khi khóa. Mở khóa yêu cầu đăng nhập mới. |
| AC10 | Admin đăng xuất rồi User dùng cùng máy | Không còn menu, thông báo, dữ liệu hay kết nối quản trị của Admin. |
| AC11 | Mất thiết bị Admin duy nhất | Khôi phục theo phương án đã chốt mà không cần phiên Admin cũ hoặc quyền của User. |
| AC12 | Kiểm tra nhật ký sau các thao tác | Ghi đúng tác nhân, thời điểm, đối tượng và kết quả. Không chứa bí mật. |

Minh chứng theo [quy trình nhóm](TEAM_WORKFLOW_AND_GIT_RULES.md) cần ghi phiên bản, môi trường, kết quả từng kịch bản và giới hạn. Phân biệt lệnh đã chuyển tới MQTT với trạng thái thực tế do ESP32 báo về.

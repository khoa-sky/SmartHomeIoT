# Đặc tả hệ thống Smart Home & Garden IoT

Tài liệu này mô tả kiến trúc, phạm vi và tiêu chí nghiệm thu; không phải báo cáo chức năng đã chạy đạt. Hiện trạng/bằng chứng nằm ở [tracker](progress/index.html) và [báo cáo ngày](progress/DAY_RESULT_2026-12-04.md). [Hợp đồng MQTT/API](MQTT_API_CONTRACT.md) là nguồn tên trường, lệnh và endpoint; [quy trình nhóm](TEAM_WORKFLOW_AND_GIT_RULES.md) là nguồn phân công duy nhất.

## 1. Kiến trúc và nơi lưu dữ liệu

- ESP32 xử lý cảm biến, nút bấm và cơ cấu chấp hành tại chỗ, duy trì tự động khi mất mạng.
- ESP32 ↔ MQTT broker ↔ backend C#; Web React và Mobile React Native/Expo ↔ backend qua REST/SignalR. Mobile là app native Expo, Web là ứng dụng trình duyệt.
- Broker mẫu hiện tại: `broker.emqx.io:1883`; telemetry `smarthome/khoa2026/telemetry`, command `smarthome/khoa2026/command`. Đây là cấu hình phát triển, chưa nghiệm thu bảo mật triển khai Internet.
- Backend bản nền dùng MQTT worker tự triển khai qua TCP, không mặc định đã dùng MQTTnet. Cổng backend5000, SignalR `/hubs/smarthome`. Hub broadcast dữ liệu; lệnh điều khiển đi qua REST `POST /api/device/command`.
- Master vẫn bản nền JSON/in-memory. Nhánh bàn giao `khoa-sky/team-integration-20261204` đã hợp nhất PostgreSQL, migration/storage/DI/tests và Compose local dùng5433/DB smarthome. Chưa merge master. PostgreSQL nhằm lưu readings, event logs, counters và trạng thái mới nhất; không giữ trạng thái ESP32 online từ lần chạy trước như bằng chứng mạch đang kết nối.
- Không yêu cầu ESP32 và backend cùng Wi-Fi nếu đều truy cập được broker. Client phải truy cập được URL backend; dùng khác mạng cần môi trường HTTPS/WebSocket, auth và bảo mật MQTT hoàn tất theo backlog.

```mermaid
flowchart LR
    ESP[ESP32: cảm biến và điều khiển] <-->|MQTT| MQ[Broker]
    MQ <-->|MQTT| BE[Backend C#]
    BE --> DB[(JSON bản nền / PostgreSQL nhánh)]
    WEB[Web React] -->|REST đọc và gửi lệnh| BE
    MOB[Mobile Expo] -->|REST đọc và gửi lệnh| BE
    BE -->|SignalR| WEB
    BE -->|SignalR| MOB
```

## 2. Các luồng chính

1. **Telemetry:** ESP32 gửi15trường theo hợp đồng mỗi1giây hoặc khi thay đổi trạng thái. Backend nhận/chuẩn hóa, cập nhật latest state, phát ReceiveTelemetry; khi trạng thái đổi thì ghi log/counters và phát NewEventLog/ReceiveSummary theo logic worker. Lưu mẫu đọc khác với tần suất broadcast: bản nền lưu khi giá trị đổi hoặc qua5giây.
2. **Điều khiển:** Web/Mobile POST cmd/value; backend kiểm tra5nhóm lệnh và publish MQTT. Phản hồi success/brokerDelivered/optimistic state không thay thế xác nhận mạch đã thực thi; cần telemetry và log tương ứng.
3. **Thao tác tại mạch:** nút/cảm biến xử lý local trước, telemetry đưa trạng thái lên backend rồi SignalR đồng bộ các client. Mất Wi-Fi vẫn phải giữ tự động tại ESP32.
4. **Báo cháy:** ESP32 xử lý còi/đèn và ngắt bơm theo firmware; fireAlert truyền lên backend và client hiển thị cảnh báo. Rung/âm thanh trên client phải được thử trên môi trường thật; có mã chưa phải đạt nghiệm thu.
5. **Lịch sử/thống kê:** client gọi summary/history/logs/export-csv; mỗi client dùng một base URL cho REST, SignalR và CSV. Reconnect/snapshot/live events không được nhân đôi nhật ký.
6. **Mất kết nối:** backend bản nền đánh dấu ESP32 offline khi quá6giây không có gói. Client cần phân biệt backend không truy cập được với ESP32 offline; reconnect không nhân listener/timer. Chưa đo latency/FPS trên mạch và điện thoại thật.

## 3. Yêu cầu chức năng và tiêu chí nghiệm thu

Các ID FR dưới đây được giữ từ tài liệu yêu cầu cũ để không mất phạm vi khi gom tài liệu. Đây là **mục tiêu cần kiểm chứng**, không kế thừa checkbox hoặc tỷ lệ hoàn thành cũ.

### FR-01 — Nhóm FR-01: Yêu cầu Chức năng tại Bo mạch Phần cứng (`ESP32 Embedded Firmware`)

| Mã YC | Tên Chức năng | Mô tả Chi tiết Yêu cầu Kỹ thuật | Tiêu chí Nghiệm thu (Pass/Fail) |
| :-: | :--- | :--- | :--- |
| **FR-01.1** | **Giám sát môi trường & Hiển thị LCD tại chỗ** | Đọc nhiệt độ (`°C`), độ ẩm khí (`%`) từ `DHT20` mỗi `1.5s` và độ ẩm đất (`%`) mỗi `0.5s`. Hiển thị trực tiếp lên màn hình `LCD1602` dòng 1 (`T:..C Am:..%`) và dòng 2 (`Dat:..% TT`). | Màn hình LCD hiển thị rõ nét, không bị rác chữ hay treo khi máy bơm đóng/ngắt. |
| **FR-01.2** | **Báo cháy khẩn cấp đa kênh tại mạch** | Khi cảm biến lửa `IO34 < 15` liên tục trong `1.0s`: Kích hoạt Còi `IO19` kêu ngắt quãng nhanh, Cụm 2 Đèn Đỏ `IO14` chớp đồng bộ theo còi, LCD hiện `"!! CANH BAO !! / PHAT HIEN LUA!"`, ngắt máy bơm ngay nếu đang bơm. | Ban ngày không báo giả; khi dí bật lửa/đèn sát cảm biến 1 giây thì hú còi + chớp 2 đèn đỏ ngay lập tức. |
| **FR-01.3** | **Chiếu sáng thông minh & Nút bấm 2 chế độ** | - Khi `!khoaPIR`: Có người đi qua (`PIR:CO`) -> Đèn Trắng `IO32` tự bật sáng và giữ sáng luôn.<br>- **Bấm nhả ngắn nút `IO25` (`< 1.2s`):** Bật/Tắt Đèn Trắng (khi tắt sẽ khóa tạm PIR 5 giây).<br>- **Ấn đè giữ nút `IO25` (`>= 1.2s`):** Đảo chế độ `khoaPIR` (Khóa PIR: tắt đèn + kêu 1 tiếng Bíp dài `300ms`; Mở lại PIR: kêu 2 tiếng Bíp ngắn). | Quơ tay đèn tự sáng giữ nguyên; bấm nhả tắt đèn; đè giữ 1.2s nghe tiếng Bíp rõ ràng và LCD đổi sang `PIR:OFF`. |
| **FR-01.4** | **Giàn phơi tự động theo mưa chống giật** | - Khi cảm biến mưa `IO23 == LOW` liên tục `3 lần đọc (0.6s)` -> Xác nhận mưa, quay Servo `IO33` về `165°` (Thu đồ).<br>- Khi khô ráo liên tục `2.0s` -> Quay Servo ra `15°` (Phơi đồ).<br>- Sau khi quay `0.6s` phải ngắt xung giữ PWM (`ledcWrite(0)`). | Đụng nhẹ vào dây Servo không quay nhầm; nhỏ nước lên tấm kẽm 0.6s Servo thu đồ êm, không kêu rè rè. |
| **FR-01.5** | **Tưới cây tự động theo đợt & Bảo vệ bơm** | - Khi đất khô `< 30%` trong 3 lần đo liên tiếp -> Bật Relay Bơm `IO26` trong `2.5s` + Chớp 2 Đèn Đỏ `IO14` mỗi `0.25s`, sau đó nghỉ `12s` chờ nước ngấm.<br>- Nếu tưới đủ `5 đợt` mà đất chưa lên `>= 40%` -> Tự động khóa bơm (`khoaBom = true`, LCD hiện `LOI:DAT`). | Máy bơm chạy đúng 2.5s rồi nghỉ 12s; chớp 2 đèn đỏ khi bơm; tự khóa sau 5 lần nếu rút cảm biến đất ra ngoài. |
| **FR-01.6** | **Kết nối Wi-Fi / MQTT Không chặn (`Offline-First`)** | Kết nối Wi-Fi và MQTT Broker ở chế độ chạy ngầm. Gửi gói tin JSON `telemetry` mỗi `1s` (hoặc ngay khi có sự kiện đổi trạng thái) và nhận lệnh tại `command`. | Khi tắt Wi-Fi hoặc mất mạng, nút bấm vật lý và mọi cảm biến trên mạch vẫn phản hồi tức thì 100%, không bị đơ. |

---

### FR-02 — Nhóm FR-02: Yêu cầu Chức năng Giao diện Điều khiển Từ xa (`Web & Mobile Remote Control`)

| Mã YC | Tên Chức năng | Mô tả Chi tiết Yêu cầu Kỹ thuật | Tiêu chí Nghiệm thu (Pass/Fail) |
| :-: | :--- | :--- | :--- |
| **FR-02.1** | **Hiển thị Trạng thái Kết nối Mạch (`Online/Offline`)** | Hiển thị huy hiệu `ESP32 ONLINE` (Xanh) khi nhận được gói tin MQTT đều đặn, và tự chuyển sang `CHỜ DỮ LIỆU / OFFLINE` (Cam/Đỏ) nếu quá 6 giây mạch không phản hồi. | Rút nguồn ESP32 sau 6s Web báo Offline; cắm nguồn lại Web tự báo Online màu xanh. |
| **FR-02.2** | **Giám sát 4 Thẻ Cảm biến Thời gian thực** | Hiển thị trực tiếp Nhiệt độ (`°C`), Độ ẩm không khí (`%`), Độ ẩm đất (`%` kèm thanh tiến trình màu) và Trạng thái Lửa / Thời tiết mưa qua `SignalR`. | Nhiệt độ, độ ẩm, đất, mưa trên Web khớp 100% với màn hình LCD1602 và Serial Monitor. |
| **FR-02.3** | **Điều khiển Đèn Trắng & Khóa/Mở PIR 2 Chiều** | - Có nút `Bật Đèn Trắng` / `Tắt Đèn Trắng` từ xa.<br>- Có nút `Khóa PIR (Chế độ Đi ngủ)` / `Mở Lại PIR` từ xa.<br>- Đồng bộ 2 chiều: Bấm nút vật lý `IO25` trên mạch thì trạng thái trên Web/Mobile tự nhảy theo ngay lập tức. | Bấm Khóa PIR trên Web/Điện thoại -> Còi trên mạch kêu Bíp dài và LCD hiện `PIR:OFF`. Bấm nút trên mạch -> Web tự đổi màu nút. |
| **FR-02.4** | **Điều khiển Giàn phơi Servo 3 Chế độ** | Cung cấp 3 nút chế độ: `Tự Động Theo Mưa (AUTO)`, `Cưỡng Bức Đưa Đồ Ra (15°)`, `Cưỡng Bức Thu Đồ Vào (165°)`. Hiển thị góc hiện tại của Servo trên giao diện. | Bấm `Thu Đồ Vào (165°)` trên Web -> Servo trên mạch quay ngay về 165°; bấm `Tự Động` -> Servo quay lại theo cảm biến mưa. |
| **FR-02.5** | **Điều khiển Máy bơm & Mở khóa Lỗi từ xa** | Cung cấp 3 nút: `Tưới Ngay (2.5s)`, `Dừng Bơm`, và `Mở Khóa Bơm` (để reset trạng thái `khoaBom` từ xa sau khi châm thêm nước). Hiển thị số đợt tưới hiện tại (`0/5`). | Bấm `Tưới Ngay` trên Web -> Máy bơm trên mạch chạy 2.5s và 2 Đèn Đỏ chớp nháy. |
| **FR-02.6** | **Cảnh báo Cháy Khẩn cấp & Test Báo động từ xa** | - Khi `fireAlert == true`: Tự động bung hộp thoại Đỏ chớp nháy toàn màn hình trên Web & Điện thoại.<br>- Có nút `Test Còi & 2 Đèn Đỏ (2s)` để kiểm tra hệ thống báo động từ xa. | Khi đốt lửa gần cảm biến -> Màn hình Web đỏ rực cảnh báo ngay. Khi bấm nút `Test Còi & 2 Đèn Đỏ` -> Mạch kêu bíp và chớp đèn đỏ 2 giây. |

---

### FR-03 — Nhóm FR-03: Yêu cầu Chức năng Dashboard Quản lý & Thống kê (`Analytics Dashboard`)

| Mã YC | Tên Chức năng | Mô tả Chi tiết Yêu cầu Kỹ thuật | Tiêu chí Nghiệm thu (Pass/Fail) |
| :-: | :--- | :--- | :--- |
| **FR-03.1** | **Thẻ Thống kê Tổng hợp (`KPI Summary Cards`)** | Tính toán và hiển thị: Nhiệt độ `Cao nhất (Max) / Thấp nhất (Min) / Trung bình (Avg)`, Độ ẩm khí & đất trung bình, Tổng số đợt máy bơm đã tưới, Lượng nước ước tính (`ml`), Số lần phát hiện người (`PIR`), Số lần mưa, Số lần báo cháy. | Các con số thống kê tự động tăng lên chính xác mỗi khi có sự kiện phát sinh. |
| **FR-03.2** | **Biểu đồ Biến thiên Môi trường Thời gian thực** | Vẽ biểu đồ trực quan so sánh sự biến thiên của Nhiệt độ (`°C`), Độ ẩm không khí (`%`) và Độ ẩm đất (`%`) qua các mốc thời gian gần nhất. | Biểu đồ tự động cập nhật thêm cột/điểm mới khi dữ liệu từ mạch gửi về mà không cần tải lại trang. |
| **FR-03.3** | **Bảng Nhật ký Hoạt động (`System Audit Logs`) & Bộ lọc** | Tự động ghi lại thời gian, phân loại (`[BAO_CHAY]`, `[TUOI_CAY]`, `[GIAN_PHOI]`, `[PIR]`, `[DIEU_KHIEN]`), nguồn kích hoạt và nội dung chi tiết. Có thanh nút lọc nhanh theo từng loại sự kiện. | Mọi thao tác bấm nút trên Web hoặc cảm biến kích hoạt trên mạch đều xuất hiện thành dòng lịch sử mới trên đầu bảng. |
| **FR-03.4** | **Xuất Báo cáo Thống kê ra File Excel (`.CSV`)** | Cung cấp nút `Xuất Báo Cáo Excel (.CSV)` tải về file tổng hợp toàn bộ Nhật ký sự kiện và Lịch sử đo đạc cảm biến (định dạng `UTF-8 with BOM`). | Tải file `.csv` về mở bằng Microsoft Excel hiển thị rõ ràng, không bị lỗi font chữ tiếng Việt có dấu. |

---


## 4. Yêu cầu vận hành và kiểm chứng

- Mục tiêu độ trễ điều khiển dưới200ms khi môi trường mạng/broker ổn định được giữ từ yêu cầu cũ; chưa đo, cần ghi điều kiện và số liệu thực. Không tuyên bố0ms hay realtime tuyệt đối.
- ESP32 tiếp tục tự động khi mất Wi-Fi/MQTT; không chặn vòng xử lý khi chờ reconnect.
- Web hiển thị được trên màn hình laptop/điện thoại; Mobile cần đo trên thiết bị. Unit test/bundle không chứng minh UX hoặc FPS.
- Cài đặt theo README, phiên bản project và lockfile. Bản PostgreSQL cần DB, migration và biến môi trường; dotnet không tự đọc .env. Tài liệu zero-config JSON cũ không áp dụng cho PostgreSQL.
- Chỉ nghiệm thu dữ liệu bền vững khi đã kiểm tra restart, sao lưu/khôi phục và nhất quán ID/counters.
- HTTPS/WebSocket, bảo vệ API/MQTT, cấu hình URL, bản cài và hướng dẫn bàn giao nằm trong backlog tracker; chưa mở thêm UI/OTA/push notification ngoài phạm vi đã giao.

Checklist phần cứng thực thi theo [bản chụp kiểm thử](progress/evidence/firmware-checklist-snapshot.md); chi tiết chân dây theo [HARDWARE_PINOUT](HARDWARE_PINOUT.md). Khi đặc tả và hành vi đang có khác nhau, ghi issue/tiêu chí còn thiếu, không tự coi cả hai đã đạt.

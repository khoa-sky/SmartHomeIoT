# Phone 4G Manual Test Checklist — Mobile Remote HTTPS / Login / SignalR

> Scope: `4-mobile-react-native/` only. This is a **manual checklist for a real phone on 4G**;
> no physical-device or IoT acceptance is claimed by the agent that prepared it.
> Prepared for branch `khoa-sky/stage6-mobile` (review commit recorded in
> `evidence-mobile-device/remote-review-2026-12-07/report.md`).
> Contracts: [MQTT_API_CONTRACT.md](../docs/MQTT_API_CONTRACT.md) — keep the 15 `Telemetry`
> fields and 5 commands (`LIGHT`, `PIR_LOCK`, `SERVO`, `PUMP`, `ALARM_TEST`) unchanged.

## 0. Thông tin phải ghi lại trước khi test (bắt buộc)

| Mục | Giá trị |
| --- | --- |
| Task ID / owner / nhánh | `task_93d28f16f58d` / Mobile (Thành viên 4) / `khoa-sky/stage6-mobile` |
| Base → head SHA | ghi trong `evidence-mobile-device/remote-review-2026-12-07/report.md` |
| Điện thoại | Hãng + model + OS version (Android / iOS) |
| Expo Go | phiên bản (phải tương thích `expo` 58.x trong `package.json`) |
| Mạng | Nhà mạng 4G, **đã tắt Wi-Fi**, tín hiệu (thanh) |
| Backend URL công khai | `https://…` (có chứng chỉ TLS hợp lệ, không phải IP LAN) |
| Tài khoản | `viewer` và `operator` do điều phối cung cấp (không lưu mật khẩu vào repo) |
| Topic kiểm thử | xác nhận với điều phối để không điều khiển nhầm mạch đang chạy |
| Bắt đầu / kết thúc | thời gian (giờ + ngày) và ảnh chụp màn hình / video |

> **Không** dùng `192.168.x.x`, `10.x.x.x`, `localhost` hoặc `127.0.0.1` cho bài 4G —
> các địa chỉ này chỉ đúng trên Wi-Fi LAN. Expo tunnel **không** tự public backend.

## 1. Chuẩn bị

- [ ] Cài Expo Go từ App Store / Google Play, đăng nhập Expo nếu được yêu cầu.
- [ ] Tắt Wi-Fi trên điện thoại, chỉ bật 4G. Tắt VPN nếu có.
- [ ] Truy cập thử `https://…/api/system/info` bằng trình duyệt điện thoại → thấy JSON có `authRequired`.
- [ ] Nếu chứng chỉ tự ký / hết hạn → **BLOCKED**, báo điều phối; không bỏ qua cảnh báo TLS.
- [ ] Khởi chạy Metro bằng `npx expo start` trên máy dev; quét QR bằng Expo Go.
- [ ] Ghi lại `scriptURL` hiển thị trong Metro log (IP Metro có thể khác IP backend).

## 2. Nhập endpoint HTTPS và đăng nhập

- [ ] Vào tab **Cấu hình** → ô địa chỉ máy chủ → nhập `https://…` (có thể kèm path, ví dụ `https://host/smarthome`).
- [ ] Nhấn áp dụng địa chỉ. Quan sát "Đang kiểm tra máy chủ…" → hiện form đăng nhập nếu `authRequired=true`.
- [ ] Điền `operator` / mật khẩu → **Đăng nhập**. Kết quả mong đợi: vào dashboard, toast "Đã kết nối Aura Home Server (…)".
- [ ] Sai mật khẩu → thông báo lỗi rõ ràng, **không** vào dashboard.
- [ ] Đăng nhập `viewer` → bấm một lệnh bất kỳ → mong đợi **403**, không đổi trạng thái thiết bị.
- [ ] Xác nhận token **không** được lưu ở localStorage/AsyncStorage (quay lại app vẫn phải đăng nhập).
- [ ] Kiểm tra URL trong Cấu hình: REST, SignalR (`/hubs/smarthome`) và CSV (`/api/analytics/export-csv`) cùng một base `https://…`, **không** có `:5000`.

## 3. Dữ liệu REST trên 4G

- [ ] GET `/api/device/status` → đủ 15 trường telemetry + `online`, `lastUpdated`.
- [ ] GET `/api/device/connection` → thông tin broker (ghi rõ `brokerConnected`, topic).
- [ ] GET `/api/analytics/summary` → các trường tổng hợp có số hợp lệ.
- [ ] GET `/api/analytics/history?limit=50` → biểu đồ hiển thị; đổi 30/50 mẫu vẫn đúng số cột.
- [ ] GET `/api/analytics/logs?category=ALL&limit=100` → nhật ký hiển thị, không trùng dòng khi làm mới 3 lần.
- [ ] Kéo làm mới (pull-to-refresh) → toast thành công; không có lỗi 401 lặp.

## 4. SignalR realtime + reconnect (trọng tâm)

- [ ] Chỉ báo hub chuyển **đã kết nối**; số liệu nhảy liên tục (~1 s) qua `ReceiveTelemetry`.
- [ ] Bật/tắt đèn từ nguồn khác (MQTTX nếu có) → toast đổi trạng thái xuất hiện đúng 1 lần (không nhân đôi).
- [ ] **Test mất mạng ngắn**: bật chế độ máy bay 10 s → chỉ báo hub mất kết nối → tắt máy bay → đợi ≤ 5 s → chỉ báo kết nối lại, snapshot được tải lại, nhật ký **không** nhân đôi.
- [ ] **Test rớt WebSocket nhưng vẫn có 4G**: nếu có cách stop hub từ backend, dừng hub → app tự retry sau ~3.5–4 s (`onclose` → `reconnectTick`), cuối cùng kết nối lại.
- [ ] **Test restart backend**: restart server C# → app tự reconnect; ghi lại thời gian reconnect và toast lỗi (nếu có).
- [ ] **Test token hết hạn**: dùng token ngắn hạn hoặc đợi ~30 phút → mong đợi quay lại màn hình đăng nhập, đăng nhập lại dùng được.
- [ ] **Test `/api/system/info` không tới được**: bật máy bay lúc mở app hoặc nhập URL sai → mong đợi màn hình hiện "Chưa kết nối được máy chủ" + thông báo lỗi + nút "Kiểm tra địa chỉ này"; **không** được tự vào dashboard kiểu "không cần đăng nhập". Ghi rõ nếu gặp hành vi khác.
- [ ] Ghi logcat (Android) / console (iOS Safari) trong suốt bài reconnect; đính kèm timestamp.

## 5. Lệnh điều khiển (có phối hợp thiết bị)

- [ ] `LIGHT ON/OFF`, `PIR_LOCK LOCK/UNLOCK`, `SERVO OUT/IN/AUTO`, `PUMP START/STOP/UNLOCK`, `ALARM_TEST ON/OFF`.
- [ ] Với mỗi lệnh: `202` + `brokerDelivered` chỉ là "đã ghi vào broker"; **chỉ** coi là thành công khi telemetry mới xác nhận trạng thái.
- [ ] Không bấm lệnh khi chưa có điều phối xác nhận topic/DB riêng.

## 6. Xuất CSV (đã sửa client — cần xác nhận trên thiết bị)

- [ ] Vào tab **Phân tích** → bấm **Xuất CSV**, và tab **Cấu hình** → **Tải báo cáo (.CSV)**.
- [ ] Kỳ vọng: app dùng `fetch` có `Authorization: Bearer` để tải `/api/analytics/export-csv`, ghi tệp `smarthome-report.csv` (giữ UTF-8 BOM) vào cache và mở share sheet của Expo (`expo-sharing`).
- [ ] Kết quả mong đợi: share sheet hiện, lưu/chia sẻ được file `.csv`, header tiếng Việt đúng, không có token trong URL.
- [ ] Hết hạn token: app hiện alert "Phiên đăng nhập hết hạn…" và quay lại màn hình đăng nhập; đăng nhập lại rồi xuất lại được.
- [ ] Offline/4G yếu: app hiện alert lỗi rõ ràng (timeout 5 s hoặc không kết nối được), không treo nút xuất.
- [ ] Ghi lại nếu share sheet không hỗ trợ trên thiết bị; đây là giới hạn Expo Go/OS, báo điều phối.

## 7. Cảnh báo cháy / rung (mô phỏng không cần mạch)

- [ ] Nhờ điều phối publish Kịch bản 6 (`fireAlert: true`, `flame: 4`) vào topic telemetry test.
- [ ] Điện thoại rung theo pattern `[0,450,220,450]`, lặp ~1.6 s; modal cảnh báo hiện.
- [ ] Tắt rung trong modal → rung dừng; đóng modal → thanh đỏ nhắc vẫn hiện; mở lại được.
- [ ] Publish telemetry an toàn → modal tự ẩn, rung dừng.

## 8. Ghi kết quả và báo cáo

| Nhóm | Pass | Fail | Blocked |
| --- | --- | --- | --- |
| Endpoint HTTPS + login |  |  |  |
| REST 4G |  |  |  |
| SignalR realtime/reconnect |  |  |  |
| Lệnh điều khiển |  |  |  |
| CSV export |  |  |  |
| Rung / cảnh báo cháy |  |  |  |

- Mỗi ô Fail/Blocked: ghi lệnh/môi trường, timestamp, ảnh chụp, fingerprint Expo, giới hạn.
- Gửi báo cáo cho điều phối để tổng hợp tracker; **không** tự tick E2E/MOB nghiệm thu khi mới chỉ client đạt.
- Không commit log có token/mật khẩu thật.

# Hiện trạng — 05/12/2026

Nhánh `khoa-sky/stage6` phát triển từ bản tích hợp Stage5. `master` vẫn `5bd1209`; Stage6 chưa merge hoặc triển khai công khai. **17/34 việc toàn dự án đạt tiêu chí nguồn, 0/7 việc ngày 05/12 đạt đủ tiêu chí, 0 nghiệm thu toàn luồng.** Đây là số task, không phải phần trăm chất lượng sản phẩm.

| Phần | Đã kiểm tra | Còn thiếu |
| --- | --- | --- |
| ESP32 | Compile thường và cấu hình TLS giả đạt; người dùng báo mạch đã bình thường | Nạp với CA/broker riêng; log toàn bộ cảm biến và 5 lệnh |
| Backend/DB | 38/38 API tests; auth 401/403/429; MQTT TLS8883 bắt tay; LAN telemetry/LIGHT qua PostgreSQL | HTTPS/WSS Production, broker ACL, ACK thiết bị, backup/restore |
| Web | 19/19 test, build Production đạt; có màn hình đăng nhập | Thử qua domain HTTPS và điều khiển thật |
| Mobile | 19/19 helper tests, bundle Android/iOS đạt; có đăng nhập/URL HTTPS | Điện thoại 4G thật; APK/IPA và lưu phiên thuộc giai đoạn sau |
| Vận hành | Compose config và cả hai Docker image API/Web build đạt | VPS/domain, secret thật và chạy Production |

**Blocker chính:** chưa có VPS/domain/broker MQTT riêng; chưa có bằng chứng Web/Mobile 4G hay test mạch toàn luồng. Xem [index](index.html), [bằng chứng Stage6](evidence/stage6-preparation-2026-12-05.md) và [hướng dẫn triển khai](../../deploy/README.md). Không tick OPS-002/E2E-002 cho tới khi có HTTPS/WSS và thử 4G thực.

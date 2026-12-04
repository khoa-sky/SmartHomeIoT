# Giai đoạn 6 — cấu hình triển khai khác mạng

Trạng thái: **đã chuẩn bị cấu hình, chưa triển khai công khai**. Cần VPS, tên miền và broker MQTT riêng trước khi nghiệm thu 4G. Không dùng `broker.emqx.io`/topic công khai để điều khiển thiết bị thật.

**Đề xuất triển khai:** một [DigitalOcean Basic Droplet](https://www.digitalocean.com/pricing/droplets) Linux 2 vCPU/4 GB RAM cho Caddy + API + PostgreSQL, kèm domain riêng; dùng [EMQX Cloud Serverless](https://docs.emqx.com/en/cloud/latest/deployments/port_guide_serverless.html) làm broker MQTT riêng vì hỗ trợ TLS 8883 và không cho anonymous. Kiểm tra hạn mức/giá tại lúc đăng ký. [Caddy](https://caddyserver.com/docs/automatic-https) xử lý HTTPS cho domain. Đây là lựa chọn khởi đầu, cần đo tải và kiểm tra khả năng thanh toán/khu vực của tài khoản trước khi mua.

## Kiến trúc

ESP32 kết nối MQTT qua TLS 8883 tới broker riêng. API cũng kết nối broker qua TLS; API và PostgreSQL nằm trong mạng Docker nội bộ. Caddy phục vụ Web và chuyển tiếp `/api/*`, `/hubs/*` qua HTTPS/WSS cùng domain. Mobile dùng URL `https://<domain>`; token JWT được lưu **trong bộ nhớ**, nên đăng nhập lại khi mở app. Đây là giới hạn hiện tại của MOB-002.

## Khi đã có VPS/domain

1. Chọn VPS Linux có Docker Compose, DNS A trỏ domain về IP VPS, mở TCP 80/443. Nên bắt đầu với VPS ít nhất 2 vCPU, 2 GB RAM; đo lại tải thực tế trước khi chốt cấu hình lâu dài.
2. Tạo deployment MQTT riêng có TLS 8883, xác thực username/password và ACL: ESP32 chỉ `publish` telemetry, `subscribe` command; backend chỉ `subscribe` telemetry, `publish` command. Dùng **hai tài khoản khác nhau**. Tải root CA PEM của broker cho firmware. Các topic phải là chuỗi riêng, khớp giữa ESP32 và API.
3. `Copy-Item deploy/.env.example deploy/.env` (Windows) hoặc `cp deploy/.env.example deploy/.env` (Linux); thay toàn bộ `REPLACE`, host/domain, topic và mật khẩu. Sinh secret ngẫu nhiên dài, không đưa `.env`/`secrets.h` lên Git. Cấu hình bảo mật Production sẽ từ chối khởi động nếu thiếu signing key, user/password hoặc MQTT TLS.
4. Tạo `1-firmware-esp32/SmartHome_ESP32_WiFi_MQTT/secrets.h` từ `secrets.example.h`, điền Wi-Fi 2.4 GHz, broker, tài khoản thiết bị và root CA. Compile và kiểm tra mạch an toàn trước khi nạp; không nạp firmware chỉ dựa vào bản build.
5. Trên VPS, từ thư mục gốc repo: `docker compose --env-file deploy/.env -f deploy/compose.yml up -d --build`. Caddy tự xin chứng chỉ khi DNS/80/443 đúng. Không mở cổng PostgreSQL hay cổng API ra Internet.
6. Kiểm tra `https://<domain>/api/system/info` có `authRequired: true`; `GET /api/device/status` không token trả 401; đăng nhập `/api/auth/login`, kiểm tra REST, SignalR và điều khiển trên 4G. Thử tắt/bật lại broker, API và Wi-Fi ESP32; so sánh telemetry vật lý, log và cơ cấu chấp hành. Lưu log/video và phiên bản commit vào bằng chứng E2E-002.
7. Thiết lập sao lưu PostgreSQL định kỳ và **thử restore vào DB trống** trước khi coi OPS-003 đạt. Các volume `postgres_data` và `caddy_data` cần được giữ khi cập nhật.

## Đường dẫn và giới hạn

- Web: `https://<domain>/`.
- API: `https://<domain>/api/...`.
- SignalR: `https://<domain>/hubs/smarthome`; access token được SignalR gửi qua query string cho WebSocket, nên không ghi query string vào access log.
- Mobile: nhập `https://<domain>` ở màn hình cấu hình/đăng nhập. Expo Go còn phụ thuộc Metro; phát hành app cài đặt riêng thuộc giai đoạn 7.
- API trả HTTP 202 khi đã ghi gói MQTT QoS 0 vào socket broker, **không phải xác nhận ESP32 đã thực thi**. Trạng thái thật chỉ cập nhật khi có telemetry mới.
- Sau 30 phút, token hết hạn và ứng dụng yêu cầu đăng nhập lại. Chưa có refresh token, lưu phiên an toàn hay quản lý nhiều tài khoản.

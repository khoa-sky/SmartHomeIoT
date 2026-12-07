# Giai đoạn 6 — cấu hình triển khai khác mạng

Trạng thái: **đã chuẩn bị cấu hình, chưa triển khai công khai**. Cần VPS, tên miền và bước chạy script tạo chứng chỉ trước khi nghiệm thu 4G. Không dùng `broker.emqx.io`/topic công khai để điều khiển thiết bị thật.

**Đề xuất triển khai:** một [DigitalOcean Basic Droplet](https://www.digitalocean.com/pricing/droplets) Linux 2 vCPU/4 GB RAM cho Caddy + API + PostgreSQL + Mosquitto, kèm domain riêng. Broker là **Mosquitto tự dựng trên cùng VPS**: chỉ mở TLS `8883`, cấm anonymous, mỗi vai trò một tài khoản và ACL topic. [Caddy](https://caddyserver.com/docs/automatic-https) xử lý HTTPS cho domain. Đây là lựa chọn khởi đầu, cần đo tải và kiểm tra khả năng thanh toán/khu vực của tài khoản trước khi mua.

## Kiến trúc

ESP32 kết nối MQTT qua TLS `8883` tới `MQTT_HOST` (domain công khai trỏ về VPS). API kết nối cùng broker qua mạng Docker nội bộ bằng hostname `mosquitto` (cũng TLS, dùng chung CA riêng). API và PostgreSQL nằm trong mạng Docker nội bộ. Caddy phục vụ Web và chuyển tiếp `/api/*`, `/hubs/*` qua HTTPS/WSS cùng domain. Mobile dùng URL `https://<domain>`; token JWT được lưu **trong bộ nhớ**, nên đăng nhập lại khi mở app. Đây là giới hạn hiện tại của MOB-002.

```
Internet ── TLS 8883 ──► Mosquitto (eclipse-mosquitto:2)
                              ▲            ▲
ESP32 (device account) ───────┘            │ internal TLS, backend account
                                           └── API (ASP.NET) ── Postgres
Web/Mobile ── HTTPS 443 ──► Caddy ──► API
```

## Tài khoản và ACL

Hai tài khoản tách biệt, không dùng chung. ACL render từ `deploy/mosquitto/acl.template` với đúng cặp topic trong `docs/MQTT_API_CONTRACT.md` (15 trường telemetry, 5 lệnh). Mọi topic không khai báo đều bị từ chối mặc định.

| Tài khoản | Publish | Subscribe | Dùng bởi |
| --- | --- | --- | --- |
| `MQTT_BACKEND_USER` | `MQTT_COMMAND_TOPIC` | `MQTT_TELEMETRY_TOPIC` | Backend API |
| `MQTT_DEVICE_USER` | `MQTT_TELEMETRY_TOPIC` | `MQTT_COMMAND_TOPIC` | ESP32 |

Vì vậy lệnh chỉ đi backend → device, telemetry chỉ đi device → backend. Không có tài khoản nào đọc được cả hai topic, không có anonymous, không mở `1883` plaintext.

## Chuẩn bị và triển khai

1. Chọn VPS Linux có Docker Compose, DNS A trỏ `DOMAIN` và `MQTT_HOST` về IP VPS, mở TCP `80/443` (Caddy) và `8883` (MQTT TLS). **Không mở `1883`, không mở cổng PostgreSQL hay cổng API.**
2. `Copy-Item deploy/.env.example deploy/.env` (Windows) hoặc `cp deploy/.env.example deploy/.env` (Linux). Thay toàn bộ giá trị `REPLACE`/`example.com`, đặt `MQTT_HOST` là hostname broker thật (phải khớp SAN chứng chỉ, không kết thúc bằng `.example.com`), giữ `MQTT_INTERNAL_HOST=mosquitto`, chọn `MQTT_TELEMETRY_TOPIC`/`MQTT_COMMAND_TOPIC` riêng. Sinh mật khẩu ngẫu nhiên dài (ví dụ `openssl rand -base64 24`); nếu mật khẩu có ký tự đặc biệt thì đặt trong dấu nháy trong `.env`. Không commit `.env`.
3. Tạo chứng chỉ, hash mật khẩu và render ACL (một lần, sau mỗi lần đổi mật khẩu/topic):
   - Linux (khuyến nghị chạy bằng root để `mosquitto` đọc được file): `sudo -E deploy/scripts/setup-mosquitto.sh`
   - Windows (dùng Docker để chạy openssl/mosquitto_passwd): `powershell -ExecutionPolicy Bypass -File deploy/scripts/setup-mosquitto.ps1`
   Script sinh `deploy/mosquitto/generated/` (đã git-ignore, **không commit**): `certs/ca.crt`, `certs/server.crt`, `certs/server.key`, `passwd`, `acl`. CA được giữ ổn định giữa các lần chạy lại để thiết bị đã nạp vẫn tin cậy; chỉ server cert được cấp lại.
4. Đưa `deploy/mosquitto/generated/certs/ca.crt` vào `1-firmware-esp32/SmartHome_ESP32_WiFi_MQTT/secrets.h` (trường `SMARTHOME_MQTT_CA_CERT`, do thành viên firmware quản lý), cùng `MQTT_HOST`, `8883` và tài khoản device. Compile và kiểm tra mạch an toàn trước khi nạp; không nạp firmware chỉ dựa vào bản build.
5. Từ thư mục gốc repo: `docker compose --env-file deploy/.env -f deploy/compose.yml up -d --build`. API nhận CA qua `SSL_CERT_FILE=/etc/smarthome/mqtt-ca.crt` (được mount từ `generated/certs/ca.crt`) để xác thực chứng chỉ self-signed của broker; Linux/.NET đọc CA từ biến này.
6. Kiểm tra `https://<domain>/api/system/info` có `authRequired: true`; `GET /api/device/status` không token trả 401; đăng nhập `/api/auth/login`, kiểm tra REST, SignalR và điều khiển trên 4G. Thử tắt/bật lại broker, API và Wi-Fi ESP32; so sánh telemetry vật lý, log và cơ cấu chấp hành. Lưu log/video và phiên bản commit vào bằng chứng E2E-002.
7. Thiết lập sao lưu PostgreSQL định kỳ và **thử restore vào DB trống** trước khi coi OPS-003 đạt. Giữ volume `postgres_data`, `caddy_data` và `mosquitto_data` khi cập nhật.

## Kiểm chứng không cần phần cứng

Sau khi đã chạy bước 3, kiểm tra TLS + ACL cục bộ (chỉ khởi động service `mosquitto`, không cần ESP32, không cần VPS):

```bash
# Linux
deploy/scripts/mqtt-smoke-test.sh

# Windows
powershell -ExecutionPolicy Bypass -File deploy/scripts/mqtt-smoke-test.ps1
```

Bộ probe chạy bên trong container broker và phải in **8 passed, 0 failed**:

| Nhóm | Kỳ vọng |
| --- | --- |
| `device -> backend telemetry` | Cho phép, nhận đúng payload |
| `backend -> device command` | Cho phép, nhận đúng payload |
| `backend cannot publish telemetry` | Không giao |
| `device cannot publish command` | Không giao |
| `device cannot subscribe telemetry` | Không nhận |
| anonymous / wrong password / plaintext on 8883 | Bị từ chối |

Kiểm tra thêm đường đi nội bộ của API (hostname `mosquitto` + CA + tài khoản backend) từ một container cùng network:

```bash
docker run --rm --network deploy_default --entrypoint sh \
  -v "$PWD/deploy/mosquitto/generated/certs:/certs:ro" \
  -e BU=backend -e BP='<backend-password>' -e CMD=smarthome/khoa2026/command \
  eclipse-mosquitto:2 -c 'mosquitto_pub -h mosquitto -p 8883 --cafile /certs/ca.crt -u "$BU" -P "$BP" -t "$CMD" -m ping'
```

Nếu lệnh trên thành công, chứng chỉ có SAN `mosquitto` và CA được tin cậy đúng như API sẽ dùng. Đây **không** thay thế kiểm thử ESP32 thật/4G.

## Vận hành

- **Đổi mật khẩu/topic:** sửa `.env` → chạy lại `setup-mosquitto.*` → `docker compose ... restart mosquitto` và `... restart api`.
- **Gia hạn server cert (CA không đổi):** chạy lại `setup-mosquitto.*` → `docker compose ... restart mosquitto`; thiết bị không cần nạp lại vì vẫn tin CA cũ.
- **Đổi CA:** chỉ khi cần; mọi thiết bị phải nạp lại `ca.crt` mới, nếu không sẽ mất kết nối TLS.
- **Sau khi sửa `compose.yml`/`mosquitto.conf`:** dùng `up -d --force-recreate mosquitto` hoặc restart để container nạp lại cấu hình/ACL.
- **Log broker:** `docker compose --env-file deploy/.env -f deploy/compose.yml logs -f mosquitto`.

## Đường dẫn và giới hạn

- Web: `https://<domain>/`.
- API: `https://<domain>/api/...`.
- SignalR: `https://<domain>/hubs/smarthome`; access token được SignalR gửi qua query string cho WebSocket, nên không ghi query string vào access log.
- Mobile: nhập `https://<domain>` ở màn hình cấu hình/đăng nhập. Expo Go còn phụ thuộc Metro; phát hành app cài đặt riêng thuộc giai đoạn 7.
- MQTT: `MQTT_HOST:8883`, TLS 1.2+, username/password, ACL hai vai trò. TLS/4G + phần cứng thật vẫn phải kiểm thử trên hạ tầng thật.
- API trả HTTP 202 khi đã ghi gói MQTT QoS 0 vào socket broker, **không phải xác nhận ESP32 đã thực thi**. Trạng thái thật chỉ cập nhật khi có telemetry mới.
- Sau 30 phút, token hết hạn và ứng dụng yêu cầu đăng nhập lại. Chưa có refresh token, lưu phiên an toàn hay quản lý nhiều tài khoản.
- **Giới hạn broker hiện tại:** một broker đơn (không HA/cluster, không rate-limit theo client), xác thực username/password chứ chưa dùng client certificate (mTLS), và một tài khoản device dùng chung cho mọi mạch. Muốn tách từng thiết bị cần thêm `user` + ACL riêng trong template và cấp mật khẩu riêng.
- Broker chạy trong container `eclipse-mosquitto:2`; process `mosquitto` hạ quyền xuống user `mosquitto` (uid 1883). Vì vậy trên VPS nên chạy script setup bằng root để `chown` file trong `generated/` cho uid 1883.
- Các file trong `deploy/mosquitto/generated/` và `deploy/.env` là secret cục bộ, đã git-ignore. Không đưa lên Git/PR.

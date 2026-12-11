# Giai đoạn 6 — Runbook triển khai VPS Ubuntu 24.04 & Kiểm chứng

Trạng thái: **cấu hình và kịch bản đã được harden ở nhánh deploy; việc triển khai và nghiệm thu thật trên VPS do điều phối thực hiện sau review.** Không dùng `broker.emqx.io` hay topic công khai cho thiết bị thật.

- **Mục tiêu hạ tầng:** VPS Ubuntu 24.04 LTS, **2 vCPU / 4 GB RAM / 30 GB SSD**, domain **`smarthome-4ae.duckdns.org`**.
- **Hợp đồng dữ liệu giữ nguyên 100%:** 15 trường `Telemetry` và 5 nhóm lệnh `LIGHT`, `PIR_LOCK`, `SERVO`, `PUMP`, `ALARM_TEST` theo [`docs/MQTT_API_CONTRACT.md`](../docs/MQTT_API_CONTRACT.md).

---

## 1. Kiến trúc & cô lập mạng

```text
Internet ── TCP 80/443 (HTTPS/WSS) ──► Caddy (web) ──[backend: internal]──► API (ASP.NET) ──► PostgreSQL
Internet ── TCP 8883 (MQTT TLS)   ──► Mosquitto   ◄──[backend: internal]───┘
```

- **Hai mạng Docker tách biệt:**
  - `public`: chỉ gắn vào `web` (Caddy cần Let's Encrypt ACME + cổng `80/443`) và `mosquitto` (mở TLS `8883` cho ESP32/4G).
  - `backend` (`internal: true`): gắn cho `db`, `api`, `mosquitto`, `web`. **`db` (5432) và `api` (8080) hoàn toàn nội bộ**, không publish cổng ra host, không có đường đi trực tiếp ra Internet.
- **Bảo vệ khóa riêng & tài nguyên VPS 2 vCPU / 4 GB / 30 GB:**
  - `mosquitto` chỉ mount `ca.crt`, `server.crt`, `server.key` (read-only); **`ca.key` không bao giờ được mount vào container** và giữ quyền `root:root 0600` trên host.
  - Giới hạn bộ nhớ (`db` 768m, `api` 768m, `mosquitto` 256m, `web` 256m), giới hạn PIDs, `no-new-privileges:true`, và xoay log Docker (`max-size: 10m`, `max-file: 3`) để tránh đầy ổ 30 GB.
  - Caddy tắt HTTP/3 (`protocols h1 h2`) vì chỉ mở TCP 443, bật security headers (`HSTS`, `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`), giới hạn body `/api/*` ở `1MB`, đặt `flush_interval -1` cho `/hubs/*` (SignalR WSS/SSE), và **không ghi access log** để tránh lộ `?access_token=` của SignalR WebSocket.

---

## 2. Tài khoản MQTT & ACL

Hai tài khoản tách biệt, ACL render từ `deploy/mosquitto/acl.template`. Mọi topic khác và `$SYS` đều bị từ chối mặc định:

| Tài khoản | Publish | Subscribe | Dùng bởi |
| --- | --- | --- | --- |
| `MQTT_BACKEND_USER` | `MQTT_COMMAND_TOPIC` | `MQTT_TELEMETRY_TOPIC` | Backend API (internal TLS `mosquitto:8883`) |
| `MQTT_DEVICE_USER` | `MQTT_TELEMETRY_TOPIC` | `MQTT_COMMAND_TOPIC` | ESP32 (`smarthome-4ae.duckdns.org:8883`) |

---

## 3. Runbook triển khai trên VPS Ubuntu 24.04

> Thực hiện tuần tự các bước sau trên VPS (không chạy từ máy dev và không commit `deploy/.env` hoặc `deploy/mosquitto/generated/`).

### Bước 1 — Chuẩn bị OS, Swap 2 GB và Firewall (UFW)

```bash
# 1) Tạo swap 2 GB phòng đỉnh RAM khi build .NET/Vite trên VPS 4 GB
if ! swapon --show | grep -q '/swapfile'; then
  sudo fallocate -l 2G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
fi

# 2) Cài công cụ cần thiết (nếu chưa có Docker Engine + Compose plugin)
sudo apt-get update
sudo apt-get install -y openssl curl python3 ufw

# 3) Tường lửa UFW: CHỈ mở 22 (SSH), 80/443 (Caddy), 8883 (MQTT TLS)
# TUYỆT ĐỐI KHÔNG mở 1883, 5432, 8080
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 8883/tcp
sudo ufw enable
sudo ufw status verbose
```

### Bước 2 — Xác nhận DNS DuckDNS

Kiểm tra `smarthome-4ae.duckdns.org` trỏ đúng IP công khai của VPS trước khi chạy Caddy (để Let's Encrypt cấp chứng chỉ ngay lần đầu):

```bash
dig +short A smarthome-4ae.duckdns.org
curl -s https://api.ipify.org; echo
```

### Bước 3 — Tạo `deploy/.env` an toàn (không chứa `$`, `;` hay placeholder)

```bash
cp deploy/.env.example deploy/.env
chmod 600 deploy/.env
```

Sinh mật khẩu ngẫu nhiên dạng hex (an toàn với Docker Compose, Npgsql và bash):

```bash
echo "POSTGRES_PASSWORD=$(openssl rand -hex 24)"
echo "AUTH_OPERATOR_PASSWORD=$(openssl rand -hex 18)"
echo "AUTH_SIGNING_KEY=$(openssl rand -hex 32)"
echo "MQTT_BACKEND_PASSWORD=$(openssl rand -hex 18)"
echo "MQTT_DEVICE_PASSWORD=$(openssl rand -hex 18)"
```

Điền vào `deploy/.env`:
- `DOMAIN=smarthome-4ae.duckdns.org`
- `MQTT_HOST=smarthome-4ae.duckdns.org` *(dùng chung hostname DuckDNS trên cùng VPS; `MQTT_INTERNAL_HOST=mosquitto` giữ nguyên)*
- `MQTT_TELEMETRY_TOPIC=smarthome/khoa2026/telemetry`
- `MQTT_COMMAND_TOPIC=smarthome/khoa2026/command`
- Tùy chọn: điền `AUTH_VIEWER_USER` + `AUTH_VIEWER_PASSWORD` (>= 12 ký tự) nếu muốn kiểm thử RBAC `viewer` -> `403`.

### Bước 4 — Sinh chứng chỉ TLS, password hash và ACL cho Mosquitto

**Bắt buộc chạy trước `docker compose up`** (nếu chạy `up` trước, Docker sẽ tạo thư mục rỗng tại đường dẫn bind-mount):

```bash
sudo -E deploy/scripts/setup-mosquitto.sh
```

Script tạo `deploy/mosquitto/generated/` (đã git-ignore):
- `certs/ca.crt`, `certs/server.crt`, `certs/server.key`, `passwd`, `acl` thuộc `1883:1883`.
- `certs/ca.key` giữ quyền `root:root 0600` (không mount vào container).
- CA được giữ ổn định giữa các lần chạy lại để ESP32 đã nạp vẫn tin cậy khi gia hạn `server.crt`.

### Bước 5 — Build và khởi động toàn bộ stack

Từ thư mục gốc repo:

```bash
docker compose --env-file deploy/.env -f deploy/compose.yml up -d --build
docker compose --env-file deploy/.env -f deploy/compose.yml ps
```

Chờ 4 service (`db`, `mosquitto`, `api`, `web`) chuyển sang trạng thái `healthy`.

---

## 4. Smoke check không cần ESP32 (VPS Acceptance cho HTTPS/WSS, MQTT ACL, Backup/Restore, Restart)

### Chạy trọn bộ tự động (khuyến nghị)

```bash
# Kiểm thử HTTPS + Security Headers + Auth/RBAC + WSS SignalR 101 + MQTT ACL (10/10)
# + Giả lập telemetry 15 trường -> API -> Command 202 + Backup/Restore không phá hủy:
sudo deploy/scripts/stack-smoke-test.sh

# Kèm kiểm thử chịu lỗi khởi động lại (restart mosquitto + api):
sudo deploy/scripts/stack-smoke-test.sh --with-restart
```

Script **không in mật khẩu hay JWT token** ra màn hình.

### Chạy riêng từng phần khi cần gỡ lỗi

1. **Chỉ MQTT TLS + ACL (10 probe):**
   ```bash
   sudo deploy/scripts/mqtt-smoke-test.sh
   # Windows (dev): powershell -ExecutionPolicy Bypass -File deploy/scripts/mqtt-smoke-test.ps1
   ```
   Phải đạt **10 passed, 0 failed**:
   - Cho phép: `device -> backend telemetry`, `backend -> device command`.
   - Từ chối ACL: `backend publish telemetry`, `device publish command`, `device subscribe telemetry`, `backend subscribe command`, `foreign topic`.
   - Từ chối kết nối: anonymous, sai mật khẩu, plaintext trên 8883.

2. **Kiểm tra cổng lắng nghe trên host (xác nhận không lộ Postgres/API/1883):**
   ```bash
   sudo ss -tulpn | grep -E ':(80|443|8883|1883|5432|8080)\b'
   ```
   Chỉ được thấy `80`, `443`, `8883`.

---

## 5. Backup, Restore & Cron định kỳ (OPS-003)

### Sao lưu thủ công & kiểm chứng khôi phục an toàn (không ảnh hưởng DB live)

```bash
DUMP_FILE="$(sudo deploy/scripts/backup-postgres.sh)"
sudo deploy/scripts/restore-postgres.sh --verify "$DUMP_FILE"
```

- `backup-postgres.sh` xuất định dạng custom (`pg_dump -Fc`) vào `/var/backups/smarthome/smarthome-<UTC>.dump` (quyền `600`), tạo file `.sha256`, và tự xóa bản cũ quá `14` ngày (`RETENTION_DAYS=14`).
- `restore-postgres.sh --verify` yêu cầu checksum SHA-256 khớp, nạp vào một DB tạm riêng cho mỗi lần chạy, đếm số dòng 4 bảng (`Readings`, `Logs`, `State`, `__EFMigrationsHistory`) rồi xóa DB tạm. Chế độ `--apply` cũng chạy bước này trước khi dừng API.

### Khôi phục thảm họa (ghi đè DB live)

```bash
sudo deploy/scripts/restore-postgres.sh --apply /var/backups/smarthome/smarthome-<timestamp>.dump --yes-overwrite-live
```

### Lịch Cron sao lưu hằng ngày lúc 02:30 UTC

```bash
sudo crontab -e
# Thêm dòng sau (thay /opt/SmartHomeIoT bằng đường dẫn repo thật trên VPS):
30 2 * * * /opt/SmartHomeIoT/deploy/scripts/backup-postgres.sh >> /var/log/smarthome-backup.log 2>&1
```

---

## 6. Vận hành & Khởi động lại

- **Đổi mật khẩu/topic MQTT:** sửa `deploy/.env` → `sudo -E deploy/scripts/setup-mosquitto.sh` → `docker compose --env-file deploy/.env -f deploy/compose.yml up -d --force-recreate mosquitto api`.
- **Gia hạn `server.crt` (giữ nguyên CA):** chạy lại `sudo -E deploy/scripts/setup-mosquitto.sh` → `docker compose --env-file deploy/.env -f deploy/compose.yml restart mosquitto` (ESP32 không cần nạp lại).
- **Đổi CA:** xóa `deploy/mosquitto/generated/certs/ca.{crt,key}` → chạy lại `setup-mosquitto.sh` → recreate `mosquitto` và `api` → cập nhật `SMARTHOME_MQTT_CA_CERT` trong `secrets.h` của ESP32.
- **Xem log:** `docker compose --env-file deploy/.env -f deploy/compose.yml logs -f --tail 100 mosquitto api web`.
- **Giữ dữ liệu khi cập nhật code:** không chạy `docker compose down -v` (sẽ xóa `postgres_data`, `caddy_data`, `mosquitto_data`).

---

## 7. Phân biệt kiểm tra cục bộ vs nghiệm thu VPS & giới hạn

- **Kiểm tra cục bộ (máy dev):** `docker compose --env-file deploy/.env.example -f deploy/compose.yml config`, `bash -n deploy/scripts/*.sh`, kiểm tra PowerShell syntax và LF/CRLF. **Không** thay thế nghiệm thu VPS.
- **Nghiệm thu VPS (OPS-002 / OPS-003):** phải chạy trên VPS Ubuntu 24.04 thật với DNS `smarthome-4ae.duckdns.org`, chứng chỉ Let's Encrypt thật, `stack-smoke-test.sh --with-restart`, và lưu log + SHA commit.
- **Nghiệm thu E2E-002 (phần cứng & 4G):** sau khi nạp `ca.crt` + tài khoản device vào `secrets.h` của ESP32, cần kiểm thử mạch vật lý, 4G, và xác nhận cơ cấu chấp hành thực tế (API trả `202` chỉ xác nhận đã ghi MQTT QoS 0 tới broker, không xác nhận mạch đã thực thi).
- **Lưu ý bảo mật đã ghi nhận ngoài `deploy/`:**
  - `Program.cs` hiện chưa cấu hình `KnownIPNetworks` cho Docker bridge trong `ForwardedHeadersOptions`; `compose.yml` đã bật `ASPNETCORE_FORWARDEDHEADERS_ENABLED=true` (an toàn vì `api` nằm trên mạng `backend` nội bộ chỉ Caddy truy cập được) để rate-limit `/api/auth/login` hoạt động theo IP thật của client. Khuyến nghị backend bổ sung cấu hình `KnownIPNetworks` tường minh ở đợt sau.
  - Mỗi Dockerfile có danh sách build context riêng. Khóa CA và mật khẩu broker nằm ngoài context của cả hai image.

### Phát hành bản Android thử nghiệm

Chép APK đã kiểm thử vào `deploy/downloads/SmartHome-Stage6-Android-Preview.apk` trên VPS, đối chiếu SHA-256 với bản build, rồi chạy `docker compose --env-file deploy/.env -f deploy/compose.yml up -d web`. Caddy phục vụ tệp tại `https://<DOMAIN>/downloads/SmartHome-Stage6-Android-Preview.apk`; đường dẫn không tồn tại trả 404. Thư mục `downloads` được mount chỉ đọc và APK không được đưa vào Git.

Đây là APK preview ký bằng khóa Android debug để cài trực tiếp trên Android. Trước khi phát hành rộng rãi hoặc cập nhật qua Play Store, tạo khóa phát hành riêng và quy trình ký, lưu khóa an toàn, rồi phát hành bản mới với cùng application ID.

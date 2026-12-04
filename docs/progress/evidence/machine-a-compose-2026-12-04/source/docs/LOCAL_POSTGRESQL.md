# Hướng dẫn Local PostgreSQL (Docker) — nhánh DB `127.0.0.1:5433`

## Mục đích

Cung cấp môi trường **PostgreSQL local** cho Backend C# (`2-backend-csharp/SmartHome.Api`) theo đúng nhánh cấu hình DB đang dùng: `127.0.0.1:5433`, `Database=smarthome`, `Username=smarthome`, `Storage__Provider=Postgres`.

Tài liệu này **chỉ dành cho local development**. Không áp dụng cho production. Không dùng dịch vụ PostgreSQL cài đặt trên Windows (native service), không đụng tới port `5432` của DB native và không đụng tới DB test PostgreSQL 18 riêng ở port `55439`.

## Thông tin kết nối (local development)

| Thành phần | Giá trị |
| :--- | :--- |
| Image | `postgres:16-alpine` (giữ nguyên, không nâng cấp loạt) |
| Container | `smarthome-plan-postgres-5433` |
| Host / Port | `127.0.0.1:5433` (container nghe `5432`) |
| Database | `smarthome` |
| Username | `smarthome` |
| Password | Biến môi trường `POSTGRES_PASSWORD` (xem `.env.example`) |
| Volume | `smarthome-plan-pg-5433-data` (tên compose nội bộ) |

> Password mẫu trong `.env.example` (`SmartHomeDevOnly2026`) **chỉ làDevelopment sample**. Compose không hardcode password: `POSTGRES_PASSWORD` phải được truyền vào lúc chạy. Không dùng secret production trong file này.

## Yêu cầu hệ thống

- Docker Desktop đang chạy (`docker info` thành công).
- Port `5433` chưa bị chiếm. Kiểm tra: `Get-NetTCPConnection -LocalPort 5433`.

## 1. Kiểm tra compose config

Trước khi chạy, đặt biến môi trường rồi validate file compose:

```powershell
$env:POSTGRES_PASSWORD = 'SmartHomeDevOnly2026'
docker compose -f compose.postgres.yml config
```

Có thể dùng mẫu có sẵn thay vì gõ tay:

```powershell
docker compose -f compose.postgres.yml --env-file .env.example config
```

## 2. Khởi động container

```powershell
$env:POSTGRES_PASSWORD = 'SmartHomeDevOnly2026'
docker compose -f compose.postgres.yml up -d
```

## 3. Kiểm tra trạng thái & Healthcheck (`SELECT 1`)

Healthcheck trong compose dùng trực tiếp `psql ... -tAc "SELECT 1" | grep -qx 1`:

```powershell
docker compose -f compose.postgres.yml ps
docker compose -f compose.postgres.yml exec -T postgres psql -U smarthome -d smarthome -v ON_ERROR_STOP=1 -c 'SELECT 1'
```

Kết quả mong đợi: `1`, cột `STATUS` của container là `Up ... (healthy)`.

Kiểm tra từ host qua port đã bind (dùng `psql` local nếu có):

```powershell
$env:PGPASSWORD = $env:POSTGRES_PASSWORD
psql -h 127.0.0.1 -p 5433 -U smarthome -d smarthome -tAc 'SELECT 1'
```

## 4. Kiểm tra persistence sau `restart` (bảng probe riêng, không phải dữ liệu người dùng)

Dùng **tên riêng** `smarthome_ops_probe_20261204`, không dùng tên chung chung. `CREATE` **không** có `IF NOT EXISTS`: nếu bảng đã tồn tại thì lệnh phải lỗi ngay, không âm thầm dùng lại bảng có sẵn. Mọi lệnh `psql` đều nằm trong chuỗi PowerShell đặt trong dấu nháy đơn, không dùng `sh -lc` với nháy kép kiểu bash.

```powershell
docker compose -f compose.postgres.yml exec -T postgres psql -U smarthome -d smarthome -v ON_ERROR_STOP=1 -c 'CREATE TABLE smarthome_ops_probe_20261204 (id serial PRIMARY KEY, marker text NOT NULL); INSERT INTO smarthome_ops_probe_20261204 (marker) VALUES (current_timestamp::text);'
docker compose -f compose.postgres.yml restart postgres
docker compose -f compose.postgres.yml exec -T postgres psql -U smarthome -d smarthome -v ON_ERROR_STOP=1 -c 'SELECT count(*) AS rows_after_restart FROM smarthome_ops_probe_20261204;'
```

Dòng marker phải còn sau restart (`1` row). Chỉ dọn đúng bảng probe do chính bạn tạo ở trên; nếu `CREATE` báo đã tồn tại thì dừng lại và kiểm tra, không drop bảng có trước:

```powershell
docker compose -f compose.postgres.yml exec -T postgres psql -U smarthome -d smarthome -v ON_ERROR_STOP=1 -c 'DROP TABLE smarthome_ops_probe_20261204;'
```

## 5. Dừng container (GIỮ volume)

```powershell
docker compose -f compose.postgres.yml down
```

**Không chạy `down -v`** cho nhánh DB này: lệnh đó xóa volume và toàn bộ dữ liệu local. Volume `smarthome-plan-pg-5433-data` và các volume/container cũ (`plan-deployment_smart-home-postgres-data`, DB test `55439`, DB native `5432`) phải được giữ nguyên.

## 6. Cấu hình cho Backend C# (environment variables)

`dotnet` **không tự đọc file `.env`**, nên phải đặt biến môi trường trong cùng phiên PowerShell trước khi chạy backend:

```powershell
$env:Storage__Provider = 'Postgres'
$env:ConnectionStrings__SmartHome = 'Host=127.0.0.1;Port=5433;Database=smarthome;Username=smarthome;Password=SmartHomeDevOnly2026'
dotnet run --project 2-backend-csharp/SmartHome.Api
```

File `.env.example` chỉ là mẫu development để copy sang runtime/IDE launch profile; thay password bằng giá trị local, không commit secret thật.

## Ghi chú về phạm vi

- Không chỉnh sửa source backend/client; chỉ dùng compose/env/docs này để chạy DB local.
- Image giữ `postgres:16-alpine`; DB test PostgreSQL 18 ở port `55439` là môi trường riêng, không liên quan compose này.
- Bằng chứng chạy thực tế (raw log, exit code, SHA256 compose, runbook) nằm trong `docs/progress/evidence/machine-a-compose-2026-12-04/`.

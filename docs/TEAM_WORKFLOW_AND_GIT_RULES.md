# Sora Home · Phát triển, kiểm thử và vận hành

[Hệ thống và hướng dẫn Wi-Fi](SYSTEM_SPECIFICATION.md) · [Hợp đồng giao tiếp](MQTT_API_CONTRACT.md) · [Bảng tiến độ](progress/index.html)

- **Nhận việc** — [Phân công và Git](#phan-cong) · [Bàn giao](#ban-giao) · [Graphify](#graphify)
- **Chạy và phát hành** — [PostgreSQL cục bộ](#postgres) · [Tài khoản](#chuyen-tai-khoan) · [Vận hành](#van-hanh)
- **Lập kế hoạch** — [Danh mục V111](#lo-trinh) · [Bản đối chứng](#doi-chieu)

<a id="phan-cong"></a>

Đọc [AGENTS](../AGENTS.md), [hợp đồng MQTT/API](MQTT_API_CONTRACT.md) và [tracker](progress/index.html). Mỗi thành viên nhận một phân hệ, một nhánh/worktree chỉ một người hoặc agent ghi; điều phối giữ bảng tiến độ chung.

## 1. Base chung để nhận việc

**Dùng `origin/khoa-sky/team-integration-20261204` làm base.** Nhánh này đã hợp nhất PostgreSQL, server tests, Compose, Web, Mobile, checklist firmware và tài liệu. [Commit nguồn](progress/evidence/integration-2026-12-04/source-commits.json), [kết quả kiểm chứng](progress/evidence/integration-2026-12-04/summary.json).

Base tích hợp ngày 04/12 là mốc kiểm thử lịch sử. Các bản thử mới hơn có thay đổi cục bộ ngoài master. Trước khi tạo nhánh hoặc build lại, xác nhận nguồn bàn giao và phiên bản với điều phối.

Để bảo toàn ownership, điều phối tạo snapshot/commit ở các nhánh handoff/* trong checkout tích hợp; không sửa, commit hoặc reset checkout plan-* của người khác. Vì vậy plan-* gốc vẫn có dirty files; thành viên bắt đầu task mới từ nhánh tích hợp đã publish thay vì tạo base từ dirty worktree.

## 2. Phân công tiếp theo

| Người nhận | Nhánh tiếp tục gợi ý | Phạm vi được sửa | Công việc và đầu ra |
| --- | --- | --- | --- |
| Nhóm trưởng / Backend | tv1/backend-data | 2-backend-csharp, Compose, docs theo phân công | DB-003 chuyển dữ liệu cũ; OPS-003 backup/restore; API/bảo mật theo dependency. Log truy vấn, kiểm đếm/khôi phục và regression tests |
| Thành viên2 / Firmware | tv2/firmware-acceptance | 1-firmware-esp32, tài liệu phần cứng/MQTT được giao | FW-002 thử mạch/offline/tự động; phối hợp FW-001 bảo mật. Serial log/video và đối chiếu15trường/5lệnh |
| Thành viên3 / Web | tv3/web-runtime | Chỉ3-frontend-react và bằng chứng riêng | Thử UI với backend test, reconnect/dedup/CSV/cảnh báo; sửa lỗi client được tái hiện. Tests/build và log/video |
| Thành viên4 / Mobile | tv4/mobile-device | Chỉ4-mobile-react-native và bằng chứng riêng | Thử Android/iPhone hoặc emulator ghi rõ; URL/reconnect/chart30/50/CSV/rung. Tests/export, log thiết bị và giới hạn |
| Điều phối / QA | tv1/integration-acceptance | Bảng chung, review tích hợp, docs | INT-003 review merge master khi được duyệt; E2E-001/E2E-002 sau khi đủ backend/mạch/mạng |

Không tự tick E2E khi chỉ client đạt. MOB-002 phụ thuộc auth/API-003; MOB-003 phụ thuộc môi trường backend/OPS-002. Không tự mở thêm OTA/push notification/redesign hoặc auth client ngoài task đã giao.

## 3. Nhận repository và tạo worktree

Trên máy đã có repo, fetch và kiểm tra nhánh bàn giao:
```powershell
git fetch origin
git show --no-patch --oneline origin/khoa-sky/team-integration-20261204
git rev-parse origin/khoa-sky/team-integration-20261204
```

Nếu chưa có repo:
```powershell
git clone https://github.com/khoa-sky/SmartHomeIoT.git
cd SmartHomeIoT
git fetch origin
```

Trong Orca mở/thêm repository, tạo Worktree mới với **Base ref = origin/khoa-sky/team-integration-20261204**, đặt tên/nhánh theo vai trò ở bảng trên. Lưu SHA base. Nếu dùng CLI phải đọc skill orca-cli và help phiên bản đang cài; không lấy mặc định master cũ. Trên cùng máy cũng tạo checkout riêng từ base này cho task mới; không cho hai người cùng sửa checkout tích hợp.

Sau khi tạo: kiểm tra branch/HEAD/status, đọc quy tắc, cài dependency theo lockfile và chạy baseline checks trong [README](../README.md). Không copy .git/worktree qua thư mục đồng bộ. Các worktree plan-* cũ chỉ là nguồn lưu đối chiếu; chưa xóa chúng hoặc thu hồi thay đổi dở.

## 4. Ownership và luồng Git sau khi nhận

- Backend/QA chia file cụ thể nếu cùng làm; không cùng sửa Data/Program/appsettings hoặc một test project.
- Giữ nguyên tên15trường telemetry và5nhóm LIGHT/PIR_LOCK/SERVO/PUMP/ALARM_TEST. Thay endpoint/field cần chốt hợp đồng và consumer trước khi code.
- Người dùng chọn model online free thì kiểm tra catalog/quota và giao đúng checkout; không có hai agent sửa cùng phần. Worker chỉ sửa checkout của mình.
- Trước commit xem diff, staged diff và untracked; stage đúng file được review. Không gom AnalyticsCard.js thử chữ của người dùng hoặc thay đổi ngoài task.
- Không commit .env, secret/token/signing key thật, node_modules, dist, .git hay dữ liệu DB. .env.example chỉ là mẫu phát triển.
- Push nhánh riêng của thành viên và gửi PR vào nhánh tích hợp, kèm ID/tiêu chí/commit/checks/giới hạn/dependency. Nhóm trưởng review và chạy checks trước khi gộp.
- Cập nhật base khi checkout sạch/đã chốt công việc: fetch, review diff rồi merge/rebase theo thống nhất; không pull master mù vào phần đang dở, reset/clean/stash công việc người khác hoặc force push.
- Merge master là bước riêng INT-003 sau review, không được suy ra từ việc merge nhánh tích hợp hoặc có PR.

## 5. Tiến độ và môi trường test

Thành viên lưu báo cáo/evidence trong checkout của mình rồi gửi điều phối. Một điều phối duy nhất cập nhật docs/progress/data.js; giữ ID, tăng revision, todo ngày tham chiếu cùng ID và giữ snapshot lịch sử. Trước báo cáo cuối, cập nhật index/todo/blocker/nhật ký. Xem [tracker README](progress/README.md).

Mỗi báo cáo ghi task ID/owner/nhánh, base/head SHA, file đổi gồm cả untracked, lệnh/exitcode/pass-fail-skipped, fingerprint, môi trường và giới hạn. Phân biệt code/test nhánh/merge master/nghiệm thu thiết bị. Trong tracker cột Master vẫn chưa tick cho phần mới dù đã merge vào nhánh tích hợp.

GitHub chuyển code, không chuyển tiếp API. Điều phối cung cấp URL backend/môi trường test truy cập được và topic/DB riêng. Không để nhiều backend cùng điều khiển một mạch chưa phối hợp. Metro tunnel không tự public backend. Không có backend/thiết bị thì tiếp tục unit/build và ghi blocker phần runtime; không giả bằng chứng.

<a id="ban-giao"></a>

## Bàn giao giữa các phiên

Mỗi người hoặc agent giữ một checkout riêng. Phân công theo phạm vi đã thống nhất ở trên. Những nhiệm vụ giao riêng cho Codex và Antigravity trong đợt chuyển tài khoản 1.0 không mặc nhiên áp dụng cho lần triển khai tiếp theo.

Xem [quy trình tiếp quản](memory/README.md), [ngữ cảnh hiện tại](memory/CURRENT_TASK.md) và [nhật ký chính thức](progress/index.html). Ghi rõ nhánh, HEAD, thay đổi chưa commit, lệnh đã chạy, bằng chứng, giới hạn và hành động tiếp theo. Trước khi làm lại một thao tác bị gián đoạn, kiểm tra trạng thái thực tế của nơi nhận.

<a id="graphify"></a>

## Tra cứu mã bằng Graphify

Graphify tạo bản đồ quan hệ mã nguồn để agent tìm đúng thành phần trước khi đọc nhiều file. Cấu hình chung nằm ở `.graphifyrc`, skill ở `.agents/skills/graphify/`, quy tắc Antigravity ở `.agents/rules/graphify.md`. Graph chia sẻ nằm trong `graphify-out/graph.json`; `GRAPH_REPORT.md` và `graph.html` giúp xem tổng quan.

### Cài CLI trên mỗi máy

Graphify cần Python 3.11.5–3.14. `uv` có thể tải Python tương thích vào môi trường riêng:

```powershell
winget install --id astral-sh.uv --exact --scope user
uv tool install graphifyy
graphify --version
```

Mở terminal mới nếu `uv` hoặc `graphify` chưa có trong PATH. Gói chính thức là **`graphifyy`** (hai chữ `y`); lệnh sử dụng là `graphify`. Skill đã được cài theo phạm vi dự án cho agent đọc `.agents/skills/`; Antigravity có thêm workflow `/graphify`. Nếu agent chạy ở máy khác, cần cài CLI trên máy đó.

### Dùng graph tiết kiệm ngữ cảnh

Trong thư mục gốc của **checkout đang làm việc**:

```powershell
graphify query "MqttWorkerService gọi repository như thế nào?" --budget 400
graphify explain "MqttWorkerService"
graphify path "DeviceController" "SmartHomeRepository"
```

Truy vấn nên nêu tên thành phần cụ thể và đặt `--budget` nhỏ. Nếu kết quả bị cắt, thu hẹp câu hỏi trước khi tăng budget. Agent đọc kết quả graph rồi mở đúng đoạn mã nguồn để xác nhận hành vi. Graph không thay thế hợp đồng MQTT/API, test hoặc log chạy thật.

### Khi đổi nhánh hoặc sửa mã

Graph được commit là ảnh chụp từ `team/integration-stage5` tại `08af154` với Graphify `0.9.126`. Các worktree có mã khác nhau phải cập nhật graph **trong checkout của mình**:

```powershell
graphify extract . --code-only
graphify cluster-only . --no-label
```

`--code-only` phân tích AST cục bộ, bỏ qua tài liệu và ảnh nên không gọi API/LLM. `.graphifyrc` ánh xạ firmware Arduino `.ino` sang C++ để hai sketch ESP32 có mặt trong graph. Lượt tạo đầu đã quét 151 file mã, 1.223 node và 2.473 quan hệ. Các tệp cache/trạng thái máy được Git bỏ qua. Không commit graph được tạo từ checkout có dữ liệu nhạy cảm hoặc thay đổi dở ngoài phạm vi được giao.

Graphify giúp giảm lượng mã phải đưa vào ngữ cảnh agent; **không thể bảo đảm làm việc hoàn toàn không tốn token**. Tài liệu Markdown không nằm trong graph code-only nên vẫn cần đọc trực tiếp tài liệu kiến trúc và quy tắc dự án khi công việc yêu cầu.

<a id="postgres"></a>

## PostgreSQL cục bộ

### Mục đích

Cung cấp môi trường **PostgreSQL local** cho Backend C# (`2-backend-csharp/SmartHome.Api`) theo đúng nhánh cấu hình DB đang dùng: `127.0.0.1:5433`, `Database=smarthome`, `Username=smarthome`, `Storage__Provider=Postgres`.

Tài liệu này **chỉ dành cho local development**. Không áp dụng cho production. Không dùng dịch vụ PostgreSQL cài đặt trên Windows (native service), không đụng tới port `5432` của DB native và không đụng tới DB test PostgreSQL 18 riêng ở port `55439`.

### Thông tin kết nối (local development)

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

### Yêu cầu hệ thống

- Docker Desktop đang chạy (`docker info` thành công).
- Port `5433` chưa bị chiếm. Kiểm tra: `Get-NetTCPConnection -LocalPort 5433`.

### 1. Kiểm tra compose config

Trước khi chạy, đặt biến môi trường rồi validate file compose:

```powershell
$env:POSTGRES_PASSWORD = 'SmartHomeDevOnly2026'
docker compose -f compose.postgres.yml config
```

Có thể dùng mẫu có sẵn thay vì gõ tay:

```powershell
docker compose -f compose.postgres.yml --env-file .env.example config
```

### 2. Khởi động container

```powershell
$env:POSTGRES_PASSWORD = 'SmartHomeDevOnly2026'
docker compose -f compose.postgres.yml up -d
```

### 3. Kiểm tra trạng thái & Healthcheck (`SELECT 1`)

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

### 4. Kiểm tra persistence sau `restart` (bảng probe riêng, không phải dữ liệu người dùng)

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

### 5. Dừng container (GIỮ volume)

```powershell
docker compose -f compose.postgres.yml down
```

**Không chạy `down -v`** cho nhánh DB này: lệnh đó xóa volume và toàn bộ dữ liệu local. Volume `smarthome-plan-pg-5433-data` và các volume/container cũ (`plan-deployment_smart-home-postgres-data`, DB test `55439`, DB native `5432`) phải được giữ nguyên.

### 6. Cấu hình cho Backend C# (environment variables)

`dotnet` **không tự đọc file `.env`**, nên phải đặt biến môi trường trong cùng phiên PowerShell trước khi chạy backend:

```powershell
$env:Storage__Provider = 'Postgres'
$env:ConnectionStrings__SmartHome = 'Host=127.0.0.1;Port=5433;Database=smarthome;Username=smarthome;Password=SmartHomeDevOnly2026'
dotnet run --project 2-backend-csharp/SmartHome.Api
```

File `.env.example` chỉ là mẫu development để copy sang runtime/IDE launch profile; thay password bằng giá trị local, không commit secret thật.

### Ghi chú về phạm vi

- Không chỉnh sửa source backend/client; chỉ dùng compose/env/docs này để chạy DB local.
- Image giữ `postgres:16-alpine`; DB test PostgreSQL 18 ở port `55439` là môi trường riêng, không liên quan compose này.
- Bằng chứng chạy thực tế (raw log, exit code, SHA256 compose, runbook) nằm trong `docs/progress/evidence/machine-a-compose-2026-12-04/`.

<a id="chuyen-tai-khoan"></a>

## Chuyển đổi tài khoản và khôi phục

### Trước khi chuyển

1. Xác nhận danh tính và email riêng của Admin và chủ nhà. Không tự nâng quyền tài khoản cũ. Thống nhất cách khôi phục khi mất cả ứng dụng xác thực lẫn mã dự phòng. Xác minh chủ sở hữu qua kênh độc lập trước khi vận hành can thiệp.
2. Hoàn thiện Mobile tương thích hoặc hoãn chuyển. API Web mới bắt buộc header riêng và cookie. Kiểm tra Mobile, SignalR, thu hồi khi offline và 4G theo AC01–AC12. Không đánh dấu đạt chỉ từ test trình duyệt.
3. API chỉ ở mạng backend nội bộ. Chuẩn bị relay SMTP nội bộ với STARTTLS, thử gửi và nhận OTP trên staging. Không mở cổng cơ sở dữ liệu hay MQTT thường. Kiểm tra không ghi payload đăng nhập vào log. Chỉ dùng một API instance với cơ chế ngắt SignalR hiện tại.
4. Sao lưu PostgreSQL và thử phục hồi ở DB riêng. Ghi image ID của Web và API đang chạy. Giữ cấu hình cũ ngoài Git. Kiểm tra đồng hồ UTC, cấu hình origin HTTPS chính xác. Dùng khóa ký JWT mới khi chuyển.

### Cấu hình riêng cho API

Truyền cấu hình bằng secret runtime trong override riêng ngoài Git. Không in cấu hình đã nội suy. Giữ các biến bắt buộc của Compose cũ để có thể quay lại.

- Accounts__Enabled=true, Storage__Provider=Postgres, ConnectionStrings__SmartHome, Public__BaseUrl trùng origin, Auth__SigningKey và Accounts__Pepper độc lập, ngẫu nhiên ít nhất 32 byte.
- Accounts__TotpSecret là khóa Base32 từ ít nhất 20 byte ngẫu nhiên. Cài trên ứng dụng xác thực của Admin qua kênh riêng. Accounts__Mail__Host, Port, Username, Password, From cấu hình relay.
- Chỉ khởi tạo lần đầu trên schema access_v2 rỗng với Accounts__Bootstrap=true. Cần Accounts__Admin__Username, Password, Email và bộ tương ứng Accounts__User__Username, Password, Email (giữ nguyên tiền tố từng vai trò). Mật khẩu riêng ít nhất 12 ký tự. Accounts__BackupCode ngẫu nhiên ít nhất 20 ký tự, chuyển riêng và lưu ngoại tuyến. Khởi động lại với Bootstrap=false, bỏ các giá trị khởi tạo và mã dự phòng khỏi môi trường. Giữ khóa TOTP và pepper. Xác minh không tạo lại tài khoản.

### Chuyển và quay lại

Kiểm tra trên staging trước. Đưa Web và Mobile tương thích lên cùng đợt, bật API mới trong cửa sổ bảo trì. Thử Admin trên trình duyệt mới, duyệt User, kiểm tra phân quyền, email, phiên, WSS và nhật ký. Không gửi lệnh vật lý chỉ để kiểm tra tài khoản. Nếu Admin không vào được, dừng chuyển, phục hồi cặp image và cấu hình cũ với Accounts__Enabled=false, dùng khóa ký mới để không hồi sinh phiên cũ. Không ghi đè dữ liệu cảm biến. Vô hiệu phiên và yêu cầu thử trước lần chuyển tiếp theo.

### Chạy kiểm thử tách biệt

Trong 2-backend-csharp chạy dotnet test SmartHome.Api.Tests với SORA_ACCESS_TEST_DB trỏ tới DB trống trên 127.0.0.1 có tên bắt đầu bằng sora_test_. Mỗi lượt tạo DB mới. Đặt SORA_BROWSER_TEST=1, PW là đường dẫn module Playwright, WEB là đường dẫn tuyệt đối đến dist của Web sau npm run build. Cần Node và Chrome. Test dùng API tài khoản trên Kestrel cổng ngẫu nhiên, PostgreSQL thật, hai ngữ cảnh Chrome và mail giả lập. Không khởi động dịch vụ MQTT, hub hay API điều khiển thật.

<a id="van-hanh"></a>

## Phát hành và vận hành

1. Chốt phạm vi, phiên bản từng thành phần và bản có thể quay lại. Kiểm tra [quy trình triển khai](../deploy/README.md), sao lưu dữ liệu và cấu hình ngoài Git. Không tải firmware chứa cấu hình riêng lên VPS.
2. Chạy kiểm thử theo phân hệ, phân biệt dữ liệu giả, máy ảo và phần cứng thật. Kiểm tra phân quyền Admin/User, luồng duyệt thiết bị, MQTT TLS, API và SignalR.
3. Khi được phép phát hành, kiểm tra chữ ký APK, checksum và phiên bản. Chỉ thay dịch vụ liên quan. Xác minh qua HTTPS từ bên ngoài, đối chiếu trạng thái dịch vụ và thời điểm dữ liệu mới.
4. Nếu có lỗi, khôi phục đúng artifact và cấu hình đã lưu, kiểm tra lại trước khi báo kết quả. Không mặc định hạ cấp ứng dụng trên điện thoại hoặc xóa dữ liệu. Xem [biên bản 1.1.8](progress/evidence/NET-001-v118.md) và [1.1.9](progress/evidence/NET-001-v119.md).
5. Kiểm tra bằng điện thoại thật qua 4G, thử mất mạng, khởi động lại, tự động hóa, cảnh báo, quay lui và chạy bền. Cập nhật [tracker](progress/README.md) bằng bằng chứng tương ứng. Không dùng tỷ lệ ước tính trong kế hoạch cũ làm kết quả nghiệm thu.

<a id="lo-trinh"></a>

## Danh mục công việc V111

Giữ các mã gốc để đối chiếu lịch sử. Đợt A tập trung kết nối và an toàn, B dành cho sử dụng trong gia đình, C dành cho phát hành. Đây là phạm vi kế hoạch, không phải danh sách đã hoàn tất. Theo dõi trạng thái, phụ thuộc và minh chứng từng ID ở [bảng tiến độ](progress/index.html). Xem [48 ca kiểm thử](SYSTEM_SPECIFICATION.md#tc-wifi) và [phụ lục hợp đồng](v111/README.md).

| ID | Đợt | Vấn đề gốc | Đầu ra chính | Chủ trì | Phụ thuộc |
|---|---|---|---|---|---|
| V111-001 | A | Nền tảng | Chốt hợp đồng và bản đối chứng | Điều phối / QA | — |
| V111-002 | A | 1, 7 | Ghép nối không RESET và quản lý RAM | Firmware | V111-001 |
| V111-003 | A | 2 | Đổi Wi-Fi và phục hồi mạng | Firmware / API / App | V111-001, V111-002 |
| V111-004 | A | 8 | Trạng thái và xác nhận lệnh | API / Web / App | V111-001 |
| V111-005 | A | 9 | Điều khiển LAN và tự động hóa khi mất mạng | Firmware / API / App | V111-001, V111-004, V111-006 |
| V111-006 | A | 4 | Định danh thiết bị và cô lập từng nhà | API / Firmware | V111-001 |
| V111-007 | B | 5 | QR, liên kết và chuyển chủ | API / Mobile / Vận hành | V111-002, V111-006 |
| V111-008 | B | 3, UX | Hướng dẫn cài đặt và giao diện thống nhất | Web / Mobile | V111-003, V111-004, V111-007 |
| V111-009 | B | 10 | Thành viên, khách và thu hồi quyền | API / Web / Mobile | V111-006, V111-007 |
| V111-010 | B | 11 | Cảnh báo tại chỗ và thông báo điện thoại | Firmware / API / Mobile | V111-004, V111-006, V111-009 |
| V111-011 | B | 12 | Web cài lên màn hình chính và hỗ trợ iPhone | Web / QA | V111-004, V111-006 |
| V111-012 | C | 12 | Ứng dụng iOS, BLE và TestFlight | Mobile iOS | V111-002, V111-007, V111-008, V111-009, V111-010 |
| V111-013 | C | 6 | OTA có chữ ký và khôi phục | Firmware / Vận hành | V111-001, V111-002, V111-006 |
| V111-014 | C | 3, 4, UX | Ký bản phát hành, hỗ trợ và vận hành đội thiết bị | Vận hành / QA | V111-006, V111-008, V111-009, V111-013 |
| V111-015 | C | 1–12 | Nghiệm thu toàn luồng và triển khai có kiểm soát | Điều phối / QA | V111-002, V111-003, V111-004, V111-005, V111-006, V111-007, V111-008, V111-009, V111-010, V111-011, V111-012, V111-013, V111-014 |

<details>
<summary>Tiêu chí chi tiết V111-001 đến V111-014 theo đề xuất ngày 25/12 (chưa nghiệm thu)</summary>

### 4. Đợt A · Kết nối và an toàn

#### V111-001 · Khóa hợp đồng trước khi ghép các nhánh

1. Lập bộ mẫu dùng chung cho thiết bị chưa liên kết, đã liên kết, mất mạng và firmware cũ. Kiểm tra cùng mẫu trên C++, C#, Web và Mobile. Ghi thiết bị, phiên bản, khả năng hỗ trợ, cấu hình và kết quả mà không ghi bí mật.
2. Giữ [hợp đồng MQTT/API](MQTT_API_CONTRACT.md) với đúng 15 trường `temp, hum, soil, flame, fireAlert, pir, pirLocked, rain, servoAngle, servoMode, lightOn, redLedOn, pumpOn, pumpLocked, pumpCount` và năm lệnh `LIGHT, PIR_LOCK, SERVO, PUMP, ALARM_TEST`. Không thêm lệnh quản trị vào kênh điều khiển này.
3. Soạn phụ lục có phiên bản cho quản trị mạng, OTA và ghép nối. Dùng kênh riêng, ACL từng thiết bị, lệnh không lưu trên broker. Chốt `deviceId`, `networkId` ổn định, `requestId`, hạn yêu cầu, phiên bản cấu hình, trạng thái và lỗi. SSID dùng để hiển thị, không suy ra ID bằng vị trí trong danh sách. Với firmware chỉ biết SSID, chỉ cho phép luồng cũ đã kiểm chứng. Chặn ghi nếu ánh xạ không duy nhất.
4. Đối chiếu điểm cuối HTTPS, MQTT và BLE, mẫu thành công, sai quyền, hết hạn, mất phản hồi, thiết bị bận và đổi khóa. Thử hợp đồng cũ lẫn mới. Không bật khả năng mới khi chưa qua kiểm thử liên thông.

**Bàn giao:** ma trận phiên bản tương thích, bộ mẫu sạch, bảng phân quyền, số đo bản gốc và hướng dẫn phục hồi đã thử trên bo dự phòng. Không dùng ảnh flash của bo này cho bo khác.

#### V111-002 · Ghép nối đúng lúc, không buộc khách hàng RESET

| Trạng thái | Cách vào | Hành vi và cách thoát |
|---|---|---|
| Thiết bị mới | Chưa có chủ và chưa lưu mạng | Mở ghép nối 5 phút. Quét QR riêng, xác thực trước khi đọc hoặc ghi. Hết giờ đóng phiên và cho phép mở lại an toàn |
| Trực tuyến | Chủ nhà chọn Thêm điện thoại hoặc Đổi Wi-Fi | Ưu tiên quản lý từ xa đã xác thực. Khi chọn ở gần, yêu cầu mở BLE có thời hạn qua kênh quản trị. Không chuyển kênh ngầm |
| Còn LAN, mất Internet | App phát hiện cùng mạng, chủ nhà có quyền còn hạn | Cho phép yêu cầu ghép nối cục bộ có xác thực. Đóng phiên khi hết hạn hoặc hủy |
| Mất toàn bộ mạng | Đã thử hết hồ sơ trong thời hạn phục hồi | Mở BLE cứu hộ giới hạn thời gian, tiếp tục thử lại Wi-Fi có giãn cách. Không xóa chủ hoặc tự cấp quyền |
| Đang cấu hình | Mã hợp lệ và có khóa ghi | LCD hiển thị thời gian, app báo kênh và trạng thái. Không ngắt giữa giao dịch. Khi kết thúc giải phóng RAM, khôi phục MQTT và cập nhật dữ liệu |

**Thử kỹ thuật theo thứ tự:**

- Đo lúc khởi động, quét, xác thực, mở SoftAP, bắt tay TLS và sau khi đóng từng dịch vụ. Ghi heap tối thiểu, khối trống lớn nhất, mức stack còn lại, thời gian vòng lặp, lý do reset và thời gian mất cloud. Không dùng dung lượng flash để suy ra RAM.
- So sánh cùng tải trên bản hiện tại, bản giảm cấp phát và bản dùng NimBLE nếu SDK hỗ trợ đầy đủ Security 2. Tách kết nối mạng khỏi vòng an toàn. Chạy 100 lượt mở, hủy và kết nối lại. Không lỗi cấp phát, không giảm bộ nhớ kéo dài. Đặt ngưỡng cảnh báo dựa trên tải đỉnh đo được và khoảng dự phòng do nhóm firmware duyệt.
- Nếu phải luân phiên BLE và TLS, gửi trạng thái bảo trì trước khi ngắt, khóa điều khiển từ xa, giữ tự động hóa tại chỗ. Hết phiên phải tự nối lại, không thực thi lệnh cũ. Không mở cả SoftAP lẫn BLE nếu chưa chứng minh đủ RAM.
- Bo hiện tại chỉ có RESET theo hồ sơ. Không gán giữ RESET hoặc chiếm thao tác bật đèn, khóa PIR. Với nhà đã đổi router, phải kiểm tra cách mở lại ghép nối khi 5 phút đã hết và điện thoại mới chưa có quyền LAN. Thử cửa sổ cứu hộ định kỳ có giới hạn, vẫn bắt buộc mã riêng. Nếu không đáp ứng, trình phương án nút ghép nối độc lập hoặc bo có thêm RAM, kèm chi phí và thử lại. Không đóng việc khi còn phải rút nguồn.
- Quét theo tên và UUID, xác minh danh tính sau bắt tay. Thử từ chối quyền, sai mã, hai điện thoại, mất kết nối, hết giờ và điện thoại khóa màn hình. Giới hạn thử sai, phân biệt không thấy thiết bị với sai quyền. Không dùng kết quả đọc GATT thay cho xác thực.

#### V111-003 · Một quy trình đổi mạng trên ba kênh

**Hành trình:** chọn đúng thiết bị → Đổi Wi-Fi → chọn mạng 2,4 GHz do ESP32 quét hoặc nhập tên → nhập mật khẩu → theo dõi kết quả. Ẩn lựa chọn nâng cao dưới Mạng dự phòng. Nêu rõ hotspot dùng dữ liệu di động và mạng yêu cầu đăng nhập trình duyệt chưa hỗ trợ.

- Dùng chung tối đa 5 hồ sơ, bảo toàn Unicode và khoảng trắng, chặn tên vượt 32 byte. Hỗ trợ đổi mật khẩu, ưu tiên, lưu chưa xác minh. Khi đầy, yêu cầu chọn mạng phụ để xóa. Không âm thầm thay thế. Chỉ cho xóa mạng cuối hoặc đang dùng tại chỗ sau xác nhận.
- Trước khi đổi, giữ bản cấu hình hợp lệ gần nhất. Thử cấu hình ứng viên, kiểm tra IP, dịch vụ và xác nhận của chính mạch. Đổi từ xa chỉ hoàn tất khi mạch kết nối lại dịch vụ qua mạng mới. Nếu mất Internet khi cài gần, hiển thị “Đã vào Wi-Fi, chưa xác nhận dịch vụ”, cho phép lưu dự phòng theo quyết định rõ ràng.
- Một lần ghi cho mỗi thiết bị. Khi mất phản hồi, lưu ID yêu cầu, mở lại app và tra kết quả. Không tự gửi lại, không tự đổi kênh. Khi quá hạn phải có trạng thái cuối hoặc quy trình đối soát tại chỗ. Kiểm tra mất nguồn ở từng bước ghi A/B, kiểm tra tính toàn vẹn trước khi chọn bản mới.
- Thử router mất sóng, còn sóng mất Internet, broker lỗi, VPS lỗi và mất cả hai mạng. Khi đang dùng dự phòng, quét mạng ưu tiên mỗi 60 giây, đòi hỏi 2 lượt ổn định rồi mới quay lại. Không xoay mạng liên tục nếu cả hai đều không đến được dịch vụ.
- Bảo vệ mật khẩu qua kênh đã xác minh đầu cuối. Chỉ chuyển dữ liệu đã mã hóa qua dịch vụ trung gian. Không lưu mật khẩu ở Web, telemetry, nhật ký, ảnh lỗi hoặc phân tích sử dụng. Chặn thiết bị chưa liên kết, yêu cầu quá hạn và sai phiên bản.
- Trang cứu hộ chỉ mở từ mạng tạm riêng của thiết bị, xác thực bằng phiên ngắn theo mã tại chỗ, chặn LAN, yêu cầu giả mạo và phiên hết hạn. Hướng dẫn kết nối kể cả khi hệ điều hành báo mạng không có Internet. Nếu chưa chứng minh kênh an toàn, khóa nhập bí mật qua trang đó.

#### V111-004 · Màn hình phải trả lời được “Nhà tôi có đang hoạt động không?”

| Tình huống | Nội dung hiển thị | Người dùng có thể làm gì |
|---|---|---|
| Đang khởi động hoặc ghép nối | Đang thiết lập, thời gian còn lại, dịch vụ bị gián đoạn | Theo dõi, hủy khi an toàn |
| Thiếu quyền, Bluetooth tắt | Nêu đúng quyền hoặc cài đặt thiếu | Mở cài đặt, thử lại, nhập mã thay QR |
| Không thấy thiết bị | Chưa thấy thiết bị trong chế độ ghép nối | Mở ghép nối hoặc xem cách cứu hộ, không chỉ khuyên đứng gần |
| Nhập sai mật khẩu đã xác nhận | Không vào được mạng mới, nêu mạng đang giữ | Nhập lại, kiểm tra mạng 2,4 GHz |
| Có IP nhưng chưa có dịch vụ | Đã vào Wi-Fi, chưa kết nối được Sora Home | Kiểm tra Internet, xem hướng dẫn tại chỗ |
| Chỉ biết mất liên lạc | Chưa nhận dữ liệu mới, hiển thị thời điểm và kênh | Kiểm tra tại nhà. Không khẳng định sai mật khẩu hay mất điện khi thiếu bằng chứng |
| Đã gửi, chưa thấy kết quả | Đang chờ thiết bị xác nhận | Khóa nút liên quan, tra lại theo ID, không báo thành công sớm |
| Đã xác nhận | Hiện trạng thái thiết bị, nguồn và giờ cập nhật | Điều khiển tiếp nếu quyền và dữ liệu còn hiệu lực |

Dùng thời điểm nhận dữ liệu và nhịp gửi thực tế để đặt ngưỡng quá cũ. Mốc thử là cảnh báo sau 5 giây, ngắt quyền gửi từ xa sau 15 giây không có tín hiệu với nhịp 1 giây. Kiểm tra khi app vào nền rồi mở lại. Không suy ra cơ cấu đã quay từ việc gửi lệnh. Nếu thiếu cảm biến phản hồi, ghi “Mạch đã nhận” hoặc “Mạch báo trạng thái”. Sửa nhật ký PIR để chỉ khẳng định bật đèn khi quan sát được chuyển trạng thái.

#### V111-005 · Khi mất Internet

- Thử luồng cloud, LAN đã xác thực, BLE cứu hộ và tự động hóa độc lập. App công khai kênh hiện tại. Chỉ chuyển kênh sau khi đối soát yêu cầu đang chờ. Không cho trang Web HTTPS tự gọi HTTP nội bộ thiếu bảo vệ.
- Thiết bị và điện thoại xác minh danh tính trước khi điều khiển LAN. Quyền cục bộ giới hạn theo nhà, thiết bị, tác vụ và thời hạn. Khi không kiểm tra được thu hồi, không cấp quyền mới. Khi quyền hết hạn, đồng hồ không đáng tin hoặc thao tác nhạy cảm, từ chối và hướng dẫn thao tác tại chỗ.
- Thử với tải giả trước, sau đó có người giám sát. Mất mạng trong khi bơm chạy vẫn phải dừng đúng giới hạn, khóa bơm còn hiệu lực, mưa ưu tiên ở chế độ tự động, PIR tuân thủ khóa, servo không nhận lệnh ngoài ý muốn. Cảnh báo cháy mô phỏng ưu tiên hơn màn hình ghép nối. Không dùng lửa thật.
- Khi có mạng, lấy trạng thái hiện tại, đối soát ID rồi đồng bộ lịch sử theo thứ tự. Không phát lại lệnh cũ. Thử router cách ly thiết bị, đổi địa chỉ IP, chặn quyền mạng nội bộ và hai điện thoại gửi cùng lúc.

#### V111-006 · Tách dữ liệu nhà trước khi mở rộng

- Mô hình gồm tài khoản, nhà, thành viên, phòng, thiết bị, khóa thiết bị, phiên và nhật ký. Một thiết bị có một nhà sở hữu ở một thời điểm. Người dùng có vai trò riêng cho từng nhà. Thiết bị dùng định danh ổn định và thông tin xác thực riêng.
- API xác minh quyền trên từng tài nguyên. Áp dụng cùng phạm vi cho SignalR, lịch sử, CSV, thông báo, bản sao và ACL MQTT. Không phát dữ liệu tới mọi phiên khi bật nhiều nhà. Từ chối mặc định, không dựa vào bộ lọc giao diện.
- Di chuyển dữ liệu cũ bằng bản sao PostgreSQL phục hồi được. Tạo nhà mặc định sau khi xác minh chủ, gắn dữ liệu theo ánh xạ đã duyệt, cách ly bản ghi không xác định. Đếm trước và sau, kiểm tra hai chiều, thử quay lui trước khi bật.
- Dùng ít nhất hai nhà, hai bo và một tài khoản tham gia cả hai nhà với vai trò khác nhau. Kiểm tra không lọt dữ liệu hoặc lệnh khi đổi nhà, thay quyền, đăng xuất, khôi phục phiên và khi ứng dụng chạy nền.

### 5. Đợt B · Sử dụng trong gia đình

#### V111-007 · Từ xuất xưởng đến chuyển chủ

1. **Xuất xưởng.** Cấp mã thiết bị, khóa và thông tin ghép nối riêng. Tách số sê-ri công khai khỏi QR bí mật đặt trong hộp. In thẻ dự phòng và hướng dẫn ngắn, kiểm tra QR khớp mạch trước đóng gói. Không có mật khẩu chung cho cả lô.
2. **Nhận thiết bị.** Chủ nhà chọn Thêm thiết bị, quét QR hoặc nhập mã, xác thực Security 2, đối chiếu đúng mạch, chọn Wi-Fi, đặt tên và phòng. Ghi nhận sở hữu một lần bằng giao dịch nguyên tử. Khi ngoại tuyến chỉ cấu hình tại chỗ, không tự xác lập quyền cloud.
3. **Mất mã hoặc điện thoại.** Thu hồi phiên, xác minh chủ và bằng chứng có mặt tại thiết bị trước khi cấp lại. Không để ảnh QR cũ đủ để chiếm thiết bị đã được nhận. Nhân viên hỗ trợ không xem mật khẩu Wi-Fi hoặc mã bí mật.
4. **Chuyển nhà hoặc bảo hành.** Xác minh lại chủ cũ, xác nhận chủ mới, vô hiệu hóa quyền và mã cũ, xóa cấu hình mạng riêng tư khi chuyển chủ. Chỉ chuyển lịch sử khi được phép. Thay bo bằng định danh mới, thu hồi bo cũ. Khi mất kết nối giữa chừng, một bên duy nhất còn quyền hoặc tạm khóa đến khi đối soát.

**Thử bắt buộc:** quét nhầm hộp, QR mất, camera bị từ chối, hai người cùng nhận, mã dùng lại, nhượng nhà, mất điện thoại và thay bo. Không còn quyền từ phiên cũ sau khi chuyển hoàn tất.

#### V111-008 · Cài đặt, thiết kế và tự hỗ trợ

- Lần đầu mở app hiển thị Đăng nhập, Tạo tài khoản hoặc Nhận lời mời theo chính sách đăng ký, và Thiết lập khi chưa có Internet. Ẩn IP, port, MQTT và URL máy chủ khỏi luồng gia đình. Bản phân phối dùng điểm cuối HTTPS tin cậy. Khu vực kỹ thuật tách quyền, không chuyển token sang máy chủ khác.
- Luồng chính là quét QR → xác nhận thiết bị → chọn mạng → tên và phòng → kiểm tra dữ liệu mới. Cho phép quay lại, sửa, hủy và tiếp tục sau mất kết nối. Không giữ mật khẩu trong lịch sử màn hình. Người dùng hằng ngày vào đúng nhà gần nhất, chạm điều khiển và nhận phản hồi ngay trên thẻ.
- Chuẩn hóa tên, ảnh, vùng cắt, màu, biểu tượng, khoảng cách, trạng thái tải, bật, tắt, mất mạng và cảnh báo. Bảo đảm nút chạm tối thiểu 44 pt trên iOS, 48 dp trên Android. Kiểm tra tương phản, đọc màn hình, chữ lớn, bàn phím, vùng an toàn, sáng/tối và giảm chuyển động. Không chỉ dùng màu để báo lỗi.
- So ảnh Web 320/390/768/1440 px, Android nhỏ/lớn và iPhone thật cho đăng nhập, tổng quan, thiết bị, Wi-Fi, lỗi và cảnh báo. Đối chiếu năm ảnh bằng mã băm và kiểm tra bằng mắt. Dùng một bộ trạng thái mẫu, thử lại với dữ liệu thật.
- Trung tâm trợ giúp cho biết phiên bản Web, app, firmware, lần cuối nhận dữ liệu, chẩn đoán và hành động kế tiếp. Cho xem trước báo cáo đã che dữ liệu trước khi chia sẻ. Thử người dùng mới với các nhiệm vụ tìm thiết bị, đổi mạng sai, mất Internet và khôi phục tài khoản. Ghi thời gian, số lần bấm sai và bước phải nhờ trợ giúp.

#### V111-009 · Gia đình và khách

| Quyền mặc định | Chủ nhà | Thành viên | Khách có hạn |
|---|---|---|---|
| Xem và điều khiển đèn | Toàn nhà | Phòng được cấp | Chỉ khi được mời rõ ràng |
| Bơm, servo, khóa PIR | Theo điều kiện an toàn | Cần cấp riêng | Từ chối |
| Xem lịch sử, xuất CSV | Có | Cấp riêng | Từ chối |
| Quản lý mạng, OTA, thành viên, chuyển chủ | Xác thực lại cho thao tác nhạy cảm | Từ chối | Từ chối |

Không tự nâng User cũ thành chủ hoặc đổi vai trò Admin toàn hệ thống. Chốt ánh xạ trước di chuyển. Lời mời dùng một lần, có hạn và có thể hủy. Chủ xem phiên điện thoại, thu hồi từng phiên và không thể vô tình xóa chủ cuối. Thử khi đang mở SignalR và khi điện thoại ngoại tuyến. Ghi rõ thời gian tối đa quyền LAN cũ còn hiệu lực, trình chủ dự án duyệt trước khi phát hành.

#### V111-010 · Cảnh báo

- Tại mạch, ưu tiên cảnh báo, LCD và quy tắc dừng bơm ngay cả khi mất mạng, ghép nối hoặc cập nhật. Dùng tín hiệu mô phỏng an toàn. Sora Home chưa được chứng nhận thay thế hệ thống báo cháy chuyên dụng.
- Tạo sự kiện theo nhà, thiết bị, loại và thời điểm. Phân mức dấu hiệu cháy, bơm khóa, mất kết nối kéo dài, mưa và trạng thái giàn phơi, điện thoại đăng nhập mới. Chống lặp, có trạng thái đã xem và đã khôi phục riêng biệt.
- Khi người dùng cho phép, gửi thông báo đến đúng thành viên. Phân biệt máy chủ tiếp nhận, dịch vụ chuyển tiếp và điện thoại thực sự hiển thị. Không hiển thị bí mật trên màn hình khóa. Bỏ token hết hiệu lực, đăng xuất và thu hồi quyền phải ngừng nhận.
- Kiểm thử app mở, nền, đóng, bị buộc dừng, máy khóa, Wi-Fi, 4G, từ chối quyền, mất Internet và nhiều nhà cùng cảnh báo. Ghi rõ giới hạn hệ điều hành, không hứa luôn nhận push. Khi offline không thể gửi ngay, hiển thị lịch sử có giờ gốc lúc kết nối lại.

#### V111-011 · Web cài trên iPhone

Thêm manifest, icon, tên ứng dụng, khung an toàn, hướng dẫn Safari và trang ngoại tuyến. Chỉ lưu tài nguyên giao diện có phiên bản. Không cache API, phiên, mã QR, lịch sử riêng tư hay lệnh. Không phát lại ghi khi có mạng. Kiểm tra cập nhật service worker, xóa cache khi đổi tài khoản, mở từ màn hình chính, đăng nhập, SignalR và xuất CSV trên iPhone thật. Nếu trình duyệt thiếu BLE, dẫn tới app hoặc hướng dẫn cứu hộ. Không coi WebKit mô phỏng là nghiệm thu iPhone.

### 6. Đợt C · Phát hành và vận hành thương mại

#### V111-012 · iOS native

- Chốt mã ứng dụng, đội ký, chứng thư, hồ sơ cấp phép và thiết bị thử. Chọn máy Mac/Xcode hoặc EAS Build theo hạ tầng được duyệt. Expo export chỉ kiểm chứng gói JavaScript.
- Tách giao diện kết nối dùng chung khỏi mô-đun Android. Triển khai CoreBluetooth, camera, nhập mã thay thế, lưu khóa an toàn, quyền LAN, giới hạn HTTPS và thông báo. Đối chiếu Security 2, UUID, tên điểm GATT, QR và mẫu phản hồi với Android. Không hạ bảo mật khi thiếu thư viện.
- Build ký cho nhóm thử TestFlight. Kiểm tra trên ít nhất hai cỡ iPhone và hai phiên bản iOS được hỗ trợ. Chạy lại cài mới, nâng cấp, 4G, ghép nối, đổi mạng, khôi phục, thông báo và thu hồi. Chỉ đóng việc khi có biên bản máy thật, lưu build number và phiên bản hệ điều hành.

#### V111-013 · OTA an toàn

1. Khảo sát bảng phân vùng thực tế theo từng lô, kích thước ứng dụng, hai vùng boot, cơ chế quay lui của bootloader và NVS. Không suy ra khả năng OTA chỉ từ dung lượng 16 MB. Bo không đủ điều kiện phải có quy trình bảo trì riêng.
2. Quản lý khóa ký ngoài kho mã. Bản kê có model, phiên bản, yêu cầu tối thiểu, hash và chữ ký. Kiểm tra tương thích, đường truyền, nguồn, không có cảnh báo hoặc cơ cấu đang hoạt động. Người dùng chọn thời điểm hoặc hoãn. Từ chối cập nhật không hợp lệ.
3. Ghi vùng không hoạt động, xác minh ảnh, khởi động thử và chỉ đánh dấu hợp lệ khi tự kiểm tra cảm biến, vòng an toàn, cấu hình và dịch vụ đạt theo chính sách. Không bắt buộc Internet để duy trì chức năng an toàn. Có bản cấu hình tương thích khi quay lui.
4. Thử trên bo dự phòng với lỗi tải, mất điện ở các giai đoạn, chữ ký không hợp lệ, sai model, thiếu dung lượng và ứng dụng không khởi động. Tiêu chí là tự trở về bản dùng được, không mất chủ hoặc mạng, không lặp khởi động, không chạy cơ cấu ngoài ý muốn. Xác minh cả trường hợp mất VPS và cách phục hồi USB cuối cùng.

#### V111-014 · Phát hành, bảo hành và hỗ trợ

- Thống nhất phiên bản hiển thị, package, build number và thông tin tương thích. Kiểm kê chữ ký APK hiện tại trước khi chọn khóa phát hành. Nếu đổi khóa không cài đè được, chuẩn bị chuyển ứng dụng có hướng dẫn, đăng nhập lại và bảo toàn dữ liệu máy chủ. Không yêu cầu gỡ bản cũ trước khi xác minh đường chuyển.
- Tên miền ổn định, HTTPS tự gia hạn, cấu hình theo môi trường, giám sát hạn chứng thư, MQTT, API, DB và tỷ lệ thiết bị ngoại tuyến. Tách quyền nhân viên hỗ trợ. Tìm theo mã sản phẩm, xem tình trạng kết nối, lịch sử bảo hành và thay thế, ghi nhật ký mọi truy cập. Không cấp quyền điều khiển nhà mặc định cho hỗ trợ.
- Thử tải 100 thiết bị giả lập trước khi thử quy mô đó, đo độ trễ, chi phí lưu trữ, số kết nối và quyền chéo nhà. Thống nhất thời hạn lưu, xóa và xuất dữ liệu. Đặt mục tiêu khôi phục đề xuất trong 4 giờ, mất tối đa 24 giờ dữ liệu lịch sử. Thử phục hồi DB trong môi trường tách biệt và kiểm lại quyền thu hồi để không hồi sinh phiên cũ.
- Bàn giao thẻ một trang trong hộp, hướng dẫn đổi router, mất mã, chuyển nhà, khôi phục, liên hệ hỗ trợ và danh sách chức năng hoạt động khi offline. Theo dõi tỷ lệ cài thành công, số yêu cầu hỗ trợ trên 100 bộ, lý do trả hàng, lỗi ghép nối và phục hồi. Chỉ thu dữ liệu tối thiểu đã được phép.

</details>

<a id="doi-chieu"></a>

## Đối chứng tích hợp V111 ngày 25/12/2026

Ngày 25/12/2026, dùng bản sao tách biệt trong D:/orca-worktrees. Đối chiếu SHA-256 các tệp thay đổi khi sao chép, không lấy tệp bị Git bỏ qua hay bí mật trên mạch.

| Thư mục | Nguồn | Phần tiếp nhận | Người thực hiện |
|---|---|---|---|
| sora-fw111 | SmartHomeIoT-com6-ble ab6de36 + 10 tệp | BLE, mạng và bản dựng | Codex |
| sora-api111 | sora-mqtt-api c4439bd + 4 tệp | API và MQTT | Codex |
| sora-mobile111 | sora-mqtt-mobile 9105658 + 9 tệp | Android và iOS | Codex |
| sora-web111 | sora-sync110 8cd11ae | Giao diện Web | Antigravity viết ca thử, Codex đối chiếu và tích hợp |

### Thứ tự kiểm tra

1. Trong 3-frontend-react chạy `node --test tests/commandOutcome.test.js` trước khi thêm src/commandOutcome.mjs. Dùng các giá trị chuỗi của firmware và bổ sung trường hợp gói tin cũ, mất phản hồi, thiếu dữ liệu, báo động không có xác nhận.
2. Tích hợp vào src/App.jsx. Không coi trạng thái đính kèm HTTP 202 là phản hồi từ mạch. Kiểm tra bằng `npm test`, `npm run build` và trình duyệt. Đối chiếu lại với dữ liệu thật trước nghiệm thu.
3. Khóa mẫu quản trị trong docs/v111/fixtures.json và kiểm tra bằng `node --test docs/v111/contract.test.cjs`. So sánh từng bộ đọc trên bốn nền tảng trước khi cho phép ghi.
4. Thử chính sách cứu hộ tách khỏi phần cứng trong 1-firmware-esp32/SmartHome_ESP32_WiFi_MQTT/SoraRecovery.h trước khi nối với SoraNetwork.cpp, SoraBle.cpp và SmartHome_ESP32_WiFi_MQTT.ino. Chạy compile_firmware.ps1 -TlsProbe. Đo trên bo dự phòng riêng trước khi phát hành.

Các nhánh cục bộ chưa tích hợp. Bản sao mã không thay thế ảnh phục hồi flash. Giữ nguyên yêu cầu nghiệm thu của [kế hoạch](TEAM_WORKFLOW_AND_GIT_RULES.md#lo-trinh).

### Kết quả ngày 25/12/2026

Trên Windows, Node 24.22.3, .NET 10, PostgreSQL 18. Các thay đổi nằm ở worktree cục bộ trên các SHA nêu trên.

| Phạm vi | Lệnh | Kết quả và giới hạn |
|---|---|---|
| Điều phối | `node --test docs/progress/tests/state.test.cjs docs/v111/contract.test.cjs` | 13/13, gồm 3 kiểm tra cấu trúc [mẫu v2](v111/README.md). Chưa bật giao thức mới |
| Web | `npm test`, `npm run build` | 49/49, Vite tạo index-B5ZczQUZ.js. Rollup cảnh báo chú thích của SignalR |
| Mobile | `npm test`, phân tích JSX bằng @babel/parser | 73/73, App.js và DeviceControlPanels.js hợp lệ. Chưa dựng APK hoặc chạy AVD cho thay đổi này |
| API | `dotnet test SmartHome.Api.Tests --filter MotionLogOnlyReportsObservedLightTransition` trước sửa, `dotnet test SmartHome.Api.Tests --no-build` sau dựng lại | Tái hiện 4/4 lỗi PIR. Sau sửa đạt 49/49, không bỏ qua ca nào khi dùng SORA_ACCESS_TEST_DB trên cụm riêng 127.0.0.1, đã dừng cụm |

Antigravity CLI trả mã kiểm thử dạng văn bản. Codex chuyển các giá trị giả định thành đúng chuỗi lệnh theo hợp đồng, tích hợp và chạy thử. Hai tệp src/commandOutcome.mjs có cùng SHA-256 `7560E8C3C6EFC4B7D3C0BAE5BC5D6C4D526B10409D3B2E6E9453417EADBB4AE6`.

Mốc thử là 5 giây báo chậm, 15 giây chặn thao tác thường và 10 giây chờ trạng thái. Cho phép thử dừng bơm và tắt thử báo động khi dữ liệu cũ. Mẫu khớp chỉ chứng minh trạng thái mạch báo, không xác nhận nguyên nhân hay chuyển động vật lý. Cần thử chênh lệch đồng hồ máy chủ và điện thoại, nhiều lệnh đồng thời, chuyển nền, mất mạng và truy vấn theo ID. Chưa kiểm tra toàn luồng.

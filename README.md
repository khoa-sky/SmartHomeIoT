# Smart Home & Garden IoT

Dự án gồm ESP32, backend C#/.NET, Web React và Mobile React Native/Expo. ESP32 trao đổi qua MQTT; Web/Mobile dùng REST và SignalR.

## Bản bàn giao hiện tại

Nhánh đã hợp nhất và kiểm thử: **`khoa-sky/team-integration-20261204`**. Dùng nhánh này làm base cho công việc mới; `master` vẫn ở `5bd1209`, chưa được merge hoặc triển khai production.

Nhánh **`khoa-sky/stage6`** trong checkout này đang chuẩn bị truy cập khác mạng: JWT cho REST/SignalR, MQTT TLS, cấu hình Docker/Caddy và đăng nhập Web/Mobile. Đã kiểm tra local nhưng **chưa có VPS/domain/broker riêng, chưa nghiệm thu 4G**. Xem [hướng dẫn triển khai](deploy/README.md) và [bằng chứng Stage6](docs/progress/evidence/stage6-preparation-2026-12-05.md).

Các snapshot nguồn đã được commit riêng vào `handoff/*-20261204` và merge vào nhánh tích hợp. Worktree `plan-*` gốc giữ nguyên để bảo toàn công việc; không dùng dirty files ở đó thay cho SHA bàn giao.

| Cần biết | Tài liệu |
| --- | --- |
| Cách thành viên tạo nhánh/worktree và nhận việc | [Quy trình nhóm](docs/TEAM_WORKFLOW_AND_GIT_RULES.md) |
| Todo, blocker, nhật ký | [Trang tiến độ](docs/progress/index.html), mở trực tiếp trong trình duyệt |
| Tóm tắt hiện trạng | [STATUS](docs/progress/STATUS.md) |
| Kiến trúc và yêu cầu nghiệm thu | [Đặc tả](docs/SYSTEM_SPECIFICATION.md) |
| Telemetry/lệnh/REST/SignalR | [Hợp đồng MQTT/API](docs/MQTT_API_CONTRACT.md) |
| Đấu nối ESP32 | [Sơ đồ chân](docs/HARDWARE_PINOUT.md) |
| Cập nhật tiến độ | [Hướng dẫn tracker](docs/progress/README.md) |
| Cấu hình Production/HTTPS | [Hướng dẫn triển khai Stage6](deploy/README.md) |
| Quy tắc agent | [AGENTS](AGENTS.md) |

## Kiểm chứng trên nhánh tích hợp

Cài dependency bằng lockfile trên checkout mới rồi chạy: backend build đạt,38/38 controller tests,12/12 PostgreSQL tests,15/15 Web tests và build,18/18 Mobile helper tests và export Android/iOS. API thật + PostgreSQL test đạt25assertion; sau restart tiến trình thêm2assertion nhật ký và3assertion offline đạt. Xem [bằng chứng](docs/progress/evidence/integration-2026-12-04/summary.json) và [commit nguồn](docs/progress/evidence/integration-2026-12-04/source-commits.json).

MQTT trong smoke test bị cô lập ở127.0.0.1:1. Chưa nghiệm thu broker/mạch thật, stream SignalR toàn luồng, điện thoại hoặc4G. Export Mobile chưa phải APK/IPA. Tick task không phải tỷ lệ chất lượng.

## Chạy phát triển trên đúng nhánh bàn giao

Đọc phiên bản .NET/Node/Expo trong project và lockfile, cài công cụ tương thích; không tự nâng framework hàng loạt. Mở terminal ở root của worktree nhận việc.

PostgreSQL phát triển (5433, database/user smarthome):
```powershell
docker compose --env-file .env.example -f compose.postgres.yml up -d --wait
$env:Storage__Provider = 'Postgres'
$env:ConnectionStrings__SmartHome = 'Host=127.0.0.1;Port=5433;Database=smarthome;Username=smarthome;Password=SmartHomeDevOnly2026'
dotnet run --project 2-backend-csharp/SmartHome.Api --no-launch-profile --urls http://0.0.0.0:5000
```

Password trên chỉ là mẫu local. Dotnet không tự đọc .env. Trước khi bật backend, điều phối thống nhất MQTT host/topics test và phần cứng để các máy không cùng điều khiển một mạch ngoài ý muốn. Cấu hình mặc định broker public chưa phải cấu hình production.

Web: từ `3-frontend-react` của worktree:
```powershell
npm ci
npm test
npm run dev
```

Mobile: từ `4-mobile-react-native`:
```powershell
npm ci
npm test
npx expo start
```

Điện thoại cần truy cập được cả Metro và URL backend. Expo tunnel không tự public backend. Firmware đọc [checklist](docs/FIRMWARE_ACCEPTANCE_CHECKLIST.md) trước khi nạp/thử mạch.

## Chạy lại kiểm tra API/PostgreSQL cô lập

Dùng test DB riêng `smarthome_repository_tests`, port55440; không trỏ tests vào dữ liệu cần giữ.
```powershell
$env:POSTGRES_PASSWORD = 'SmartHomeDevOnly2026'
docker compose -p smarthome-team-integration -f compose.postgres.yml -f docs/progress/evidence/integration-2026-12-04/compose-test.override.yml up -d --wait
$env:SMARTHOME_POSTGRES_TEST_CONNECTION = 'Host=127.0.0.1;Port=55440;Database=smarthome_repository_tests;Username=smarthome;Password=SmartHomeDevOnly2026'
dotnet build SmartHomeIoT.sln
dotnet test 2-backend-csharp/SmartHome.Api.Tests/SmartHome.Api.Tests.csproj
dotnet test 2-backend-csharp/SmartHome.Postgres.Tests/SmartHome.Postgres.Tests.csproj
node scripts/verify-integration-api.cjs
docker compose -p smarthome-team-integration -f compose.postgres.yml -f docs/progress/evidence/integration-2026-12-04/compose-test.override.yml down
```

Cần Postman CLI; collection nằm ở `postman/collections/integration-smoke`. Runner dùng port HTTP loopback tạm, MQTT loopback port1, tự dừng API và lưu log/exit code; không cần đăng nhập Postman/cloud report. Không dùng `down -v` nếu muốn giữ volume.

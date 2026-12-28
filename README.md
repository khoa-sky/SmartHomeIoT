# Sora Home 1.4.3 · Smart Home & Garden IoT

**[Đọc trước khi làm việc · Tình hình dự án và việc cần làm](TINH_HINH_DU_AN.md)**

ESP32 trao đổi qua MQTT với máy chủ ASP.NET Core. Web React dùng REST và SignalR trên máy tính và điện thoại. Mã React Native và APK thuộc các phiên bản trước.

## Tài liệu chính

[Web Sora Home](https://smarthome-4ae.duckdns.org/) · [Tiến độ và minh chứng](docs/progress/index.html) · [139 ảnh giao diện Web và Android 1.1.10](docs/progress/evidence/ui-120/index.html)

| Tài liệu | Nội dung |
|---|---|
| [Hệ thống và hướng dẫn sử dụng](docs/SYSTEM_SPECIFICATION.md) | Hiện trạng, kết nối Wi-Fi, sơ đồ chân và nghiệm thu |
| [Hợp đồng giao tiếp](docs/MQTT_API_CONTRACT.md) | MQTT, REST, SignalR, tài khoản và phân quyền |
| [Phát triển và vận hành](docs/TEAM_WORKFLOW_AND_GIT_RULES.md) | Git, PostgreSQL, kiểm thử, phát hành và bàn giao |

Ngày 26/12/2026, Web và Android đã phát hành thử. Firmware NET120 chưa nạp lên bo. Bản thử có thay đổi ở worktree riêng, chưa hợp nhất vào master. [Bộ nhớ agent](docs/memory/README.md) được quản lý riêng.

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

Điện thoại cần truy cập được cả Metro và URL backend. Expo tunnel không tự public backend. Firmware đọc [checklist](docs/SYSTEM_SPECIFICATION.md#kiem-thu-esp32) trước khi nạp/thử mạch.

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

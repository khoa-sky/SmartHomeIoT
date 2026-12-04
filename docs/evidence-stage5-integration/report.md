# Báo cáo kiểm chứng tích hợp Giai đoạn 5 & Hiện trạng Giai đoạn 6

- **Ngày kiểm chứng:** 2026-12-04 (`22:53 +07:00`)
- **Nhánh tích hợp:** `team/integration-stage5`
- **Base tích hợp:** `origin/khoa-sky/team-integration-20261204` (`15d50d5f4274fcd0497fb644e0e6f0cdea297438`)
- **SHA bản ghép được kiểm chứng:** `3c52045aee9a45760fad06c1fa2e40cd34e40007`
- **Nhánh `master`:** Giữ nguyên `5bd120905cdc02f26e2e0bb7c06807762e1bd08d` (không merge trong bước này).
- **Tracker `docs/progress/data.js`:** Giữ nguyên để không ghi đè thay đổi trên checkout `gorgonian`.

## 1. Bốn nhánh nguồn đã ghép (`--no-ff`, 0 xung đột, 51 file)

| Nhánh nguồn | Commit SHA | Số file | Nội dung chính |
| :--- | :--- | :---: | :--- |
| `origin/team/backend-data` | `c74aa78130d1fa33d1c1a65e20187dd0bda7c1b7` | 24 | Tool DB-003 `SmartHome.LegacyMigration`, 4 test mới Postgres, script OPS-003 backup/restore/verify, bằng chứng `evidence-backend-data/`. |
| `origin/team/firmware-acceptance` | `0019c90779edd0c3344f554f8d2e09d13f92c0df` | 6 | Ma trận đối chiếu tĩnh 15/15 trường & 5/5 lệnh, bộ ca thử FW2-01..FW2-15, log kiểm tra COM/toolchain (không sửa mã firmware). |
| `origin/team/web-runtime` | `3513422f495ab3745cbec7ce6c081dd90afaae4a` | 7 | Sửa lỗi modal báo cháy không mở lại qua REST polling (`dfd6407`) + script & báo cáo kiểm thử runtime/Edge CDP. |
| `origin/team/mobile-device` | `aece6a9c60f8e990dcee5d353e535851ddc77110` | 14 | Báo cáo runtime REST/SignalR WebSocket, raw logs (`00`–`09`), metadata Expo Android/iOS (không sửa `package.json`/source). |

## 2. Kết quả chạy lại build & test trên cùng SHA bản ghép `3c52045`

- **Môi trường:** Windows, `.NET 10.0.402`, `Node v24.21.0`, `PostgreSQL 18.6` cô lập tại `127.0.0.1:55441` (`Database=smarthome_repository_tests`), không đụng dữ liệu thật hay mạch thật.

| Phân hệ | Lệnh kiểm chứng | Exit | Kết quả | Log thô |
| :--- | :--- | :---: | :--- | :--- |
| Backend Solution | `dotnet build SmartHomeIoT.sln` | `0` | 0 Warning, 0 Error | `logs/backend-build.log` |
| Migration Tool | `dotnet build 2-backend-csharp/SmartHome.LegacyMigration/SmartHome.LegacyMigration.csproj` | `0` | 0 Warning, 0 Error | `logs/migration-build.log` |
| API Controller Tests | `dotnet test 2-backend-csharp/SmartHome.Api.Tests/SmartHome.Api.Tests.csproj` | `0` | **38/38 pass** | `logs/api-tests.log` |
| PostgreSQL Tests | `dotnet test 2-backend-csharp/SmartHome.Postgres.Tests/SmartHome.Postgres.Tests.csproj` | `0` | **16/16 pass** (12 repo + 4 DB-003) | `logs/pg-tests.log` |
| Web React | `npm ci`, `npm test`, `npm run build` | `0/0/0` | **18/18 pass**, Vite production build OK | `logs/web-npm-ci.log`, `logs/web-tests.log`, `logs/web-build.log` |
| Mobile Expo | `npm ci`, `npm test`, `expo export --platform android`, `expo export --platform ios` | `0/0/0/0` | **18/18 pass**, 2 bundle Hermes `.hbc` (`1.7 MB` mỗi bản) | `logs/mobile-npm-ci.log`, `logs/mobile-tests.log`, `logs/mobile-export-android.log`, `logs/mobile-export-ios.log` |

## 3. Hiện trạng & Blocker cho Giai đoạn 6 (6 tiêu chí nghiệm thu khác mạng + ESP32 thật)

Cả 6 tiêu chí Giai đoạn 6 hiện **CHƯA ĐẠT / BLOCKED** trên máy này (không tự đánh dấu đạt khi chưa có bằng chứng chạy thật):

1. **Thiếu bo mạch ESP32 thật & cổng COM:** `COM_PORTS` trống, `arduino-cli` và `pio` không cài trên máy → chặn mục 3 (telemetry từ ESP32 thật) và mục 4 (điều khiển 2 chiều & xác nhận từ mạch thật).
2. **Thiếu hạ tầng HTTPS công khai & bảo mật Internet:** `cloudflared`, `ngrok`, `tailscale`, `docker` đều chưa cài; chưa có VPS/tên miền HTTPS và broker MQTT riêng có auth/TLS; backlog bảo mật/độ tin cậy (`API-002`, `API-003`, `FW-001`, `MOB-002`) chưa triển khai → chặn mục 1, 2, 5.
3. **Thiếu thiết bị điện thoại 4G & bản cài độc lập:** `adb`, Android SDK/AVD, `eas` đều chưa có; Expo export chỉ là JS/Hermes bundle (`.hbc`), chưa phải file cài APK/IPA.

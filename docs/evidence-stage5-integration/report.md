# Báo cáo kiểm chứng tích hợp Giai đoạn 5 & Đánh giá điều kiện Merge (sau sửa lỗi review)

- **Nhánh review:** `team/integration-stage5`
- **Base tích hợp:** `origin/khoa-sky/team-integration-20261204` (`15d50d5f4274fcd0497fb644e0e6f0cdea297438`)
- **SHA trước sửa (vòng review trước):** `c58a50d` (trên bản ghép `3c52045`)
- **SHA mã nguồn sau sửa được kiểm chứng:** `846993b299d4c1aaa20a30dfbd31ceb9f0dbd193`
- **Nhánh `master`:** Giữ nguyên `5bd120905cdc02f26e2e0bb7c06807762e1bd08d` (không merge trong lượt này).
- **Tracker `docs/progress/data.js`:** Không sửa để giữ nguyên checkout `gorgonian` của điều phối; mục 5 bên dưới ghi đề xuất cập nhật cho điều phối.

## 1. Xử lý 2 lỗi migration (`2-backend-csharp/SmartHome.LegacyMigration`)

1. **Lỗi 1 — Transaction vẫn commit dù kiểm tra toàn vẹn trả về `false`:**
   - **Đã sửa (`LegacyMigrationRunner.cs`):** Trước `transaction.Commit()`, kiểm tra toàn bộ `report.Checks` và `report.Errors`. Nếu có bất kỳ kiểm tra bắt buộc nào thất bại (`!kv.Value`) hoặc phát sinh lỗi, gọi ngay `transaction.Rollback()`, đặt `report.Checks["transaction-committed"] = false`, ghi danh sách check lỗi vào `report.Errors`, và trả về `Passed = false, ExitCode = 1`. Chỉ gọi `transaction.Commit()` khi toàn bộ kiểm tra đạt.
   - **Kiểm tra tự động (`IntegrityCheckFailureRollsBackTransactionAndCommitsNothing`):** Dùng `BeforeVerificationHook` làm sai lệch 1 dòng `"Readings"` ngay trong transaction trước bước `VerifyReadings`; xác nhận `Passed == false`, `ExitCode == 1`, `no-missing-or-mismatched-readings == false`, `transaction-committed == false`, và sau khi `Run()` kết thúc DB có **0 dòng** `"Readings"`, **0 dòng** `"Logs"`, **0 dòng** `"LegacyMigrationLedger"`, bộ đếm `"State"` giữ `0,0,0,0`, `LatestTelemetryJson == "{}"`.

2. **Lỗi 2 — `ApplyState` ghi đè bộ đếm và telemetry khi DB đích đã có dữ liệu:**
   - **Đã sửa (`LegacyMigrationRunner.cs` + `Program.cs`):** Trước khi ghi dữ liệu vào DB (khi chưa có mục `state/counters` trong ledger), đọc số dòng `"Readings"`/`"Logs"`, bộ đếm `"State"` và `"LatestTelemetryJson"`.
     - **Mặc định (`AllowNonEmptyTarget = false`):** Nếu DB đích đã có bất kỳ dòng readings/logs, bộ đếm khác 0, hoặc telemetry có dữ liệu → **từ chối ngay**, rollback transaction, đặt `target-empty-or-opted-in = false`, `transaction-committed = false`, trả `ExitCode = 1`, không ghi hay ghi đè bất kỳ dòng/bộ đếm/telemetry nào.
     - **Chế độ opt-in rõ ràng (`--allow-non-empty-target` / `AllowNonEmptyTarget = true`):** Cho phép nhập bổ sung vào DB đã có dữ liệu, **cộng dồn** bộ đếm cũ + bộ đếm legacy (không ghi đè), giữ nguyên `LatestTelemetryJson` hiện có của DB đích nếu đã có, và đối chiếu `counters-preserved-exactly` với tổng kỳ vọng; vẫn giữ nguyên backup nguồn có hash SHA256 và `LegacyMigrationLedger` chống nhập trùng khi chạy lại.
   - **Kiểm tra tự động:**
     - `NonEmptyTargetDatabaseIsRefusedByDefaultWithoutOverwritingExistingState`: DB có sẵn 1 reading, 1 log, bộ đếm `(10,20,30,40)`, telemetry `temp=25.5` → bị từ chối (`ExitCode = 1`), toàn bộ dữ liệu cũ còn nguyên vẹn.
     - `NonEmptyTargetWithExplicitOptInPreservesExistingDataAndReRunsIdempotently`: Bật `AllowNonEmptyTarget = true` → nhập thành công (`8` readings, `7` logs, bộ đếm cộng dồn `17,32,33,42`, telemetry `temp=25.5` được giữ); chạy lại cùng nguồn → `0` dòng mới, `StateAlreadyApplied = true`, không nhân đôi dòng hay cộng trùng bộ đếm.

## 2. Kết quả chạy thật trên SHA bản ghép sau sửa (`846993b`)

Toàn bộ raw log bên dưới đều được commit trực tiếp trong `docs/evidence-stage5-integration/logs/` (đã quét kiểm tra không chứa mật khẩu, token hay connection string có secret). Môi trường ghi nhận trong `logs/00-environment.txt` (`.NET 10.0.402`, `Node v24.21.0`, `npm 11.19.0`, `PostgreSQL 18.6` cô lập tại `127.0.0.1:55441`).

| Phân hệ | Lệnh kiểm chứng trên `846993b` | Exit | Pass / Fail / Skipped | Raw log trong commit |
| :--- | :--- | :---: | :--- | :--- |
| Environment | Ghi phiên bản công cụ & SHA | `0` | N/A | `logs/00-environment.txt` |
| Backend Solution | `dotnet build SmartHomeIoT.sln` | `0` | 0 Warning, 0 Error | `logs/01-backend-build.txt` |
| Migration Tool | `dotnet build 2-backend-csharp/SmartHome.LegacyMigration/SmartHome.LegacyMigration.csproj` | `0` | 0 Warning, 0 Error | `logs/02-migration-build.txt` |
| API Tests | `dotnet test 2-backend-csharp/SmartHome.Api.Tests/SmartHome.Api.Tests.csproj --no-build` | `0` | **38 pass / 0 fail / 0 skipped** | `logs/03-api-tests.txt` |
| PostgreSQL Tests | `dotnet test 2-backend-csharp/SmartHome.Postgres.Tests/SmartHome.Postgres.Tests.csproj --no-build` | `0` | **19 pass / 0 fail / 0 skipped** (12 repo + 7 DB-003 gồm 3 test mới) | `logs/04-postgres-tests.txt` |
| Web Unit Tests | `npm test` (trong `3-frontend-react`) | `0` | **18 pass / 0 fail / 0 skipped** | `logs/05-web-tests.txt` |
| Web Production Build | `npm run build` (trong `3-frontend-react`) | `0` | Build thành công (`2.80s`) | `logs/06-web-build.txt` |
| Mobile Helper Tests | `npm test` (trong `4-mobile-react-native`) | `0` | **18 pass / 0 fail / 0 skipped** | `logs/07-mobile-tests.txt` |
| Mobile Android Export | `npx expo export --platform android` | `0` | Xuất bundle Hermes `.hbc` (`1.7 MB`, chưa phải APK) | `logs/08-mobile-export-android.txt` |
| Mobile iOS Export | `npx expo export --platform ios` | `0` | Xuất bundle Hermes `.hbc` (`1.7 MB`, chưa phải IPA) | `logs/09-mobile-export-ios.txt` |

## 3. Phân biệt bằng chứng chạy trên bản ghép vs bằng chứng từ nhánh nguồn

- **Chạy thật trực tiếp trên bản ghép `846993b`:** Toàn bộ bảng mục 2 ở trên (build Backend + Migration tool, 38/38 API tests, 19/19 PostgreSQL tests gồm 3 ca sửa lỗi mới, 18/18 Web tests + production build, 18/18 Mobile helper tests + Expo Android/iOS `.hbc` export).
- **Bằng chứng kế thừa từ 4 nhánh nguồn (chưa chạy lại trên `846993b`):**
  - `team/backend-data` (`2-backend-csharp/evidence-backend-data/ops003-verify.json` & `report.md`): Backup/restore `smarthome_migration_test` → DB trống `smarthome_restore_test` khớp 13/13 tiêu chí trên PG 18.6 local cô lập + từ chối ghi đè DB không rỗng (`exit 1`). **Giới hạn:** Dùng dữ liệu JSON giả lập, không chạy trên dữ liệu thật và máy không có Docker nên chưa test nhánh Compose.
  - `team/web-runtime` (`3-frontend-react/evidence-web-runtime/report.md`): 22/22 API runtime checks + 18/18 Edge CDP browser checks với backend `127.0.0.1:5199` (MQTT loopback `127.0.0.1:1`).
  - `team/mobile-device` (`4-mobile-react-native/evidence-mobile-device/report.md`): REST 200 + SignalR WebSocket `SIGNALR_CONNECTED` tại `127.0.0.1:5199` (không có ADB/Emulator/điện thoại thật).
  - `team/firmware-acceptance` (`1-firmware-esp32/evidence-firmware-acceptance/audit-matrix.md` & `fw002-test-pack.md`): Đối chiếu tĩnh 15/15 trường Telemetry, 5/5 nhóm lệnh và bộ ca thử sẵn sàng (không có bo ESP32/COM thật).

## 4. Rà soát hợp đồng & Bảo mật (Review điều kiện merge)

- **Hợp đồng MQTT/API:** Đối chiếu diff sau sửa xác nhận **không thay đổi** 15 trường Telemetry (`temp`, `hum`, `soil`, `flame`, `fireAlert`, `pir`, `pirLocked`, `rain`, `servoAngle`, `servoMode`, `lightOn`, `redLedOn`, `pumpOn`, `pumpLocked`, `pumpCount`) và 5 nhóm lệnh (`LIGHT`, `PIR_LOCK`, `SERVO`, `PUMP`, `ALARM_TEST`).
- **Blocker bảo mật bắt buộc cho Internet / Giai đoạn 6:**
  - `POST /api/device/command` trong `2-backend-csharp/SmartHome.Api/Controllers/DeviceController.cs` (và toàn bộ controller/SignalR Hub) **chưa có xác thực/phân quyền (`API-003`)**. Backend hiện **chưa sẵn sàng triển khai công khai lên Internet**.
  - `POST /api/device/command` vẫn trả `success = true` kèm `brokerDelivered`, chưa có luồng xác nhận thực thi từ mạch (`API-002`).
  - Firmware & Backend vẫn dùng broker mẫu `broker.emqx.io:1883` chưa có MQTT auth/TLS (`FW-001`).
- **Blocker phần cứng/môi trường cho Giai đoạn 6:** Thiếu bo ESP32 thật/COM (`FW-002`), thiếu hosting/tunnel HTTPS công khai (`OPS-002`), thiếu ADB/Emulator/điện thoại 4G & bản cài APK/IPA (`MOB-003`), và thiếu Docker trên máy này để kiểm chứng chế độ Compose của `OPS-003`.

## 5. Đề xuất cập nhật Tracker (`docs/progress/data.js`) cho người điều phối

Không trực tiếp sửa `docs/progress/data.js` trên nhánh này để tránh xung đột checkout `gorgonian`. Đề xuất điều phối cập nhật:
- **`DB-003`:** Giữ `doing` (`milestones: { code: true, testedBranch: true, integrated: false, accepted: false }`, `testLevel: 'verified'`). Ghi nhận đã sửa 2 lỗi review (rollback khi check lỗi + chặn ghi đè DB đích không rỗng mặc định), 19/19 Postgres tests đạt trên `team/integration-stage5` (`846993b`); giới hạn: mới chạy dữ liệu giả lập, chưa chạy dữ liệu thật.
- **`OPS-003`:** Giữ `doing` (`testedBranch: true`, chưa tick `integrated`/`accepted`); ghi rõ đã xác minh local PG 18.6 13/13 tiêu chí ở nhánh nguồn, chưa chạy chế độ Docker Compose.
- **`FW-002`, `E2E-001`, `E2E-002`, `OPS-002`:** Giữ nguyên `blocked`; **không** tick `master`, `E2E`, ESP32 thật, điện thoại thật hay truy cập khác mạng.
- **Nhật ký đề xuất:** Ghi nhận bản review `team/integration-stage5` @ `846993b` đã khắc phục 2 lỗi migration, đầy đủ raw log `.txt` sạch đã commit, không đổi hợp đồng 15 trường/5 lệnh, còn blocker bảo mật `API-003`/`API-002`/`FW-001` và phần cứng/HTTPS cho Giai đoạn 6.

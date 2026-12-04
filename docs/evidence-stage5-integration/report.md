# BÃ¡o cÃ¡o kiá»ƒm chá»©ng tÃ­ch há»£p Giai Ä‘oáº¡n 5 & ÄÃ¡nh giÃ¡ Ä‘iá»u kiá»‡n Merge (sau sá»­a lá»—i review)

- **NhÃ¡nh review:** `team/integration-stage5`
- **Base tÃ­ch há»£p:** `origin/khoa-sky/team-integration-20261204` (`15d50d5f4274fcd0497fb644e0e6f0cdea297438`)
- **SHA trÆ°á»›c sá»­a (vÃ²ng review trÆ°á»›c):** `c58a50d` (trÃªn báº£n ghÃ©p `3c52045`)
- **SHA mÃ£ nguá»“n sau sá»­a Ä‘Æ°á»£c kiá»ƒm chá»©ng:** `846993b299d4c1aaa20a30dfbd31ceb9f0dbd193`
- **NhÃ¡nh `master`:** Giá»¯ nguyÃªn `5bd120905cdc02f26e2e0bb7c06807762e1bd08d` (khÃ´ng merge trong lÆ°á»£t nÃ y).
- **Tracker `docs/progress/data.js`:** KhÃ´ng sá»­a Ä‘á»ƒ giá»¯ nguyÃªn checkout `gorgonian` cá»§a Ä‘iá»u phá»‘i; má»¥c 5 bÃªn dÆ°á»›i ghi Ä‘á» xuáº¥t cáº­p nháº­t cho Ä‘iá»u phá»‘i.

## 1. Xá»­ lÃ½ 2 lá»—i migration (`2-backend-csharp/SmartHome.LegacyMigration`)

1. **Lá»—i 1 â€” Transaction váº«n commit dÃ¹ kiá»ƒm tra toÃ n váº¹n tráº£ vá» `false`:**
   - **ÄÃ£ sá»­a (`LegacyMigrationRunner.cs`):** TrÆ°á»›c `transaction.Commit()`, kiá»ƒm tra toÃ n bá»™ `report.Checks` vÃ  `report.Errors`. Náº¿u cÃ³ báº¥t ká»³ kiá»ƒm tra báº¯t buá»™c nÃ o tháº¥t báº¡i (`!kv.Value`) hoáº·c phÃ¡t sinh lá»—i, gá»i ngay `transaction.Rollback()`, Ä‘áº·t `report.Checks["transaction-committed"] = false`, ghi danh sÃ¡ch check lá»—i vÃ o `report.Errors`, vÃ  tráº£ vá» `Passed = false, ExitCode = 1`. Chá»‰ gá»i `transaction.Commit()` khi toÃ n bá»™ kiá»ƒm tra Ä‘áº¡t.
   - **Kiá»ƒm tra tá»± Ä‘á»™ng (`IntegrityCheckFailureRollsBackTransactionAndCommitsNothing`):** DÃ¹ng `BeforeVerificationHook` lÃ m sai lá»‡ch 1 dÃ²ng `"Readings"` ngay trong transaction trÆ°á»›c bÆ°á»›c `VerifyReadings`; xÃ¡c nháº­n `Passed == false`, `ExitCode == 1`, `no-missing-or-mismatched-readings == false`, `transaction-committed == false`, vÃ  sau khi `Run()` káº¿t thÃºc DB cÃ³ **0 dÃ²ng** `"Readings"`, **0 dÃ²ng** `"Logs"`, **0 dÃ²ng** `"LegacyMigrationLedger"`, bá»™ Ä‘áº¿m `"State"` giá»¯ `0,0,0,0`, `LatestTelemetryJson == "{}"`.

2. **Lá»—i 2 â€” `ApplyState` ghi Ä‘Ã¨ bá»™ Ä‘áº¿m vÃ  telemetry khi DB Ä‘Ã­ch Ä‘Ã£ cÃ³ dá»¯ liá»‡u:**
   - **ÄÃ£ sá»­a (`LegacyMigrationRunner.cs` + `Program.cs`):** TrÆ°á»›c khi ghi dá»¯ liá»‡u vÃ o DB (khi chÆ°a cÃ³ má»¥c `state/counters` trong ledger), Ä‘á»c sá»‘ dÃ²ng `"Readings"`/`"Logs"`, bá»™ Ä‘áº¿m `"State"` vÃ  `"LatestTelemetryJson"`.
     - **Máº·c Ä‘á»‹nh (`AllowNonEmptyTarget = false`):** Náº¿u DB Ä‘Ã­ch Ä‘Ã£ cÃ³ báº¥t ká»³ dÃ²ng readings/logs, bá»™ Ä‘áº¿m khÃ¡c 0, hoáº·c telemetry cÃ³ dá»¯ liá»‡u â†’ **tá»« chá»‘i ngay**, rollback transaction, Ä‘áº·t `target-empty-or-opted-in = false`, `transaction-committed = false`, tráº£ `ExitCode = 1`, khÃ´ng ghi hay ghi Ä‘Ã¨ báº¥t ká»³ dÃ²ng/bá»™ Ä‘áº¿m/telemetry nÃ o.
     - **Cháº¿ Ä‘á»™ opt-in rÃµ rÃ ng (`--allow-non-empty-target` / `AllowNonEmptyTarget = true`):** Cho phÃ©p nháº­p bá»• sung vÃ o DB Ä‘Ã£ cÃ³ dá»¯ liá»‡u, **cá»™ng dá»“n** bá»™ Ä‘áº¿m cÅ© + bá»™ Ä‘áº¿m legacy (khÃ´ng ghi Ä‘Ã¨), giá»¯ nguyÃªn `LatestTelemetryJson` hiá»‡n cÃ³ cá»§a DB Ä‘Ã­ch náº¿u Ä‘Ã£ cÃ³, vÃ  Ä‘á»‘i chiáº¿u `counters-preserved-exactly` vá»›i tá»•ng ká»³ vá»ng; váº«n giá»¯ nguyÃªn backup nguá»“n cÃ³ hash SHA256 vÃ  `LegacyMigrationLedger` chá»‘ng nháº­p trÃ¹ng khi cháº¡y láº¡i.
   - **Kiá»ƒm tra tá»± Ä‘á»™ng:**
     - `NonEmptyTargetDatabaseIsRefusedByDefaultWithoutOverwritingExistingState`: DB cÃ³ sáºµn 1 reading, 1 log, bá»™ Ä‘áº¿m `(10,20,30,40)`, telemetry `temp=25.5` â†’ bá»‹ tá»« chá»‘i (`ExitCode = 1`), toÃ n bá»™ dá»¯ liá»‡u cÅ© cÃ²n nguyÃªn váº¹n.
     - `NonEmptyTargetWithExplicitOptInPreservesExistingDataAndReRunsIdempotently`: Báº­t `AllowNonEmptyTarget = true` â†’ nháº­p thÃ nh cÃ´ng (`8` readings, `7` logs, bá»™ Ä‘áº¿m cá»™ng dá»“n `17,32,33,42`, telemetry `temp=25.5` Ä‘Æ°á»£c giá»¯); cháº¡y láº¡i cÃ¹ng nguá»“n â†’ `0` dÃ²ng má»›i, `StateAlreadyApplied = true`, khÃ´ng nhÃ¢n Ä‘Ã´i dÃ²ng hay cá»™ng trÃ¹ng bá»™ Ä‘áº¿m.

## 2. Káº¿t quáº£ cháº¡y tháº­t trÃªn SHA báº£n ghÃ©p sau sá»­a (`846993b`)

ToÃ n bá»™ raw log bÃªn dÆ°á»›i Ä‘á»u Ä‘Æ°á»£c commit trá»±c tiáº¿p trong `docs/evidence-stage5-integration/raw-output/` (Ä‘Ã£ quÃ©t kiá»ƒm tra khÃ´ng chá»©a máº­t kháº©u, token hay connection string cÃ³ secret). MÃ´i trÆ°á»ng ghi nháº­n trong `raw-output/00-environment.txt` (`.NET 10.0.402`, `Node v24.21.0`, `npm 11.19.0`, `PostgreSQL 18.6` cÃ´ láº­p táº¡i `127.0.0.1:55441`).

| PhÃ¢n há»‡ | Lá»‡nh kiá»ƒm chá»©ng trÃªn `846993b` | Exit | Pass / Fail / Skipped | Raw log trong commit |
| :--- | :--- | :---: | :--- | :--- |
| Environment | Ghi phiÃªn báº£n cÃ´ng cá»¥ & SHA | `0` | N/A | `raw-output/00-environment.txt` |
| Backend Solution | `dotnet build SmartHomeIoT.sln` | `0` | 0 Warning, 0 Error | `raw-output/01-backend-build.txt` |
| Migration Tool | `dotnet build 2-backend-csharp/SmartHome.LegacyMigration/SmartHome.LegacyMigration.csproj` | `0` | 0 Warning, 0 Error | `raw-output/02-migration-build.txt` |
| API Tests | `dotnet test 2-backend-csharp/SmartHome.Api.Tests/SmartHome.Api.Tests.csproj --no-build` | `0` | **38 pass / 0 fail / 0 skipped** | `raw-output/03-api-tests.txt` |
| PostgreSQL Tests | `dotnet test 2-backend-csharp/SmartHome.Postgres.Tests/SmartHome.Postgres.Tests.csproj --no-build` | `0` | **19 pass / 0 fail / 0 skipped** (12 repo + 7 DB-003 gá»“m 3 test má»›i) | `raw-output/04-postgres-tests.txt` |
| Web Unit Tests | `npm test` (trong `3-frontend-react`) | `0` | **18 pass / 0 fail / 0 skipped** | `raw-output/05-web-tests.txt` |
| Web Production Build | `npm run build` (trong `3-frontend-react`) | `0` | Build thÃ nh cÃ´ng (`2.80s`) | `raw-output/06-web-build.txt` |
| Mobile Helper Tests | `npm test` (trong `4-mobile-react-native`) | `0` | **18 pass / 0 fail / 0 skipped** | `raw-output/07-mobile-tests.txt` |
| Mobile Android Export | `npx expo export --platform android` | `0` | Xuáº¥t bundle Hermes `.hbc` (`1.7 MB`, chÆ°a pháº£i APK) | `raw-output/08-mobile-export-android.txt` |
| Mobile iOS Export | `npx expo export --platform ios` | `0` | Xuáº¥t bundle Hermes `.hbc` (`1.7 MB`, chÆ°a pháº£i IPA) | `raw-output/09-mobile-export-ios.txt` |

## 3. PhÃ¢n biá»‡t báº±ng chá»©ng cháº¡y trÃªn báº£n ghÃ©p vs báº±ng chá»©ng tá»« nhÃ¡nh nguá»“n

- **Cháº¡y tháº­t trá»±c tiáº¿p trÃªn báº£n ghÃ©p `846993b`:** ToÃ n bá»™ báº£ng má»¥c 2 á»Ÿ trÃªn (build Backend + Migration tool, 38/38 API tests, 19/19 PostgreSQL tests gá»“m 3 ca sá»­a lá»—i má»›i, 18/18 Web tests + production build, 18/18 Mobile helper tests + Expo Android/iOS `.hbc` export).
- **Báº±ng chá»©ng káº¿ thá»«a tá»« 4 nhÃ¡nh nguá»“n (chÆ°a cháº¡y láº¡i trÃªn `846993b`):**
  - `team/backend-data` (`2-backend-csharp/evidence-backend-data/ops003-verify.json` & `report.md`): Backup/restore `smarthome_migration_test` â†’ DB trá»‘ng `smarthome_restore_test` khá»›p 13/13 tiÃªu chÃ­ trÃªn PG 18.6 local cÃ´ láº­p + tá»« chá»‘i ghi Ä‘Ã¨ DB khÃ´ng rá»—ng (`exit 1`). **Giá»›i háº¡n:** DÃ¹ng dá»¯ liá»‡u JSON giáº£ láº­p, khÃ´ng cháº¡y trÃªn dá»¯ liá»‡u tháº­t vÃ  mÃ¡y khÃ´ng cÃ³ Docker nÃªn chÆ°a test nhÃ¡nh Compose.
  - `team/web-runtime` (`3-frontend-react/evidence-web-runtime/report.md`): 22/22 API runtime checks + 18/18 Edge CDP browser checks vá»›i backend `127.0.0.1:5199` (MQTT loopback `127.0.0.1:1`).
  - `team/mobile-device` (`4-mobile-react-native/evidence-mobile-device/report.md`): REST 200 + SignalR WebSocket `SIGNALR_CONNECTED` táº¡i `127.0.0.1:5199` (khÃ´ng cÃ³ ADB/Emulator/Ä‘iá»‡n thoáº¡i tháº­t).
  - `team/firmware-acceptance` (`1-firmware-esp32/evidence-firmware-acceptance/audit-matrix.md` & `fw002-test-pack.md`): Äá»‘i chiáº¿u tÄ©nh 15/15 trÆ°á»ng Telemetry, 5/5 nhÃ³m lá»‡nh vÃ  bá»™ ca thá»­ sáºµn sÃ ng (khÃ´ng cÃ³ bo ESP32/COM tháº­t).

## 4. RÃ  soÃ¡t há»£p Ä‘á»“ng & Báº£o máº­t (Review Ä‘iá»u kiá»‡n merge)

- **Há»£p Ä‘á»“ng MQTT/API:** Äá»‘i chiáº¿u diff sau sá»­a xÃ¡c nháº­n **khÃ´ng thay Ä‘á»•i** 15 trÆ°á»ng Telemetry (`temp`, `hum`, `soil`, `flame`, `fireAlert`, `pir`, `pirLocked`, `rain`, `servoAngle`, `servoMode`, `lightOn`, `redLedOn`, `pumpOn`, `pumpLocked`, `pumpCount`) vÃ  5 nhÃ³m lá»‡nh (`LIGHT`, `PIR_LOCK`, `SERVO`, `PUMP`, `ALARM_TEST`).
- **Blocker báº£o máº­t báº¯t buá»™c cho Internet / Giai Ä‘oáº¡n 6:**
  - `POST /api/device/command` trong `2-backend-csharp/SmartHome.Api/Controllers/DeviceController.cs` (vÃ  toÃ n bá»™ controller/SignalR Hub) **chÆ°a cÃ³ xÃ¡c thá»±c/phÃ¢n quyá»n (`API-003`)**. Backend hiá»‡n **chÆ°a sáºµn sÃ ng triá»ƒn khai cÃ´ng khai lÃªn Internet**.
  - `POST /api/device/command` váº«n tráº£ `success = true` kÃ¨m `brokerDelivered`, chÆ°a cÃ³ luá»“ng xÃ¡c nháº­n thá»±c thi tá»« máº¡ch (`API-002`).
  - Firmware & Backend váº«n dÃ¹ng broker máº«u `broker.emqx.io:1883` chÆ°a cÃ³ MQTT auth/TLS (`FW-001`).
- **Blocker pháº§n cá»©ng/mÃ´i trÆ°á»ng cho Giai Ä‘oáº¡n 6:** Thiáº¿u bo ESP32 tháº­t/COM (`FW-002`), thiáº¿u hosting/tunnel HTTPS cÃ´ng khai (`OPS-002`), thiáº¿u ADB/Emulator/Ä‘iá»‡n thoáº¡i 4G & báº£n cÃ i APK/IPA (`MOB-003`), vÃ  thiáº¿u Docker trÃªn mÃ¡y nÃ y Ä‘á»ƒ kiá»ƒm chá»©ng cháº¿ Ä‘á»™ Compose cá»§a `OPS-003`.

## 5. Äá» xuáº¥t cáº­p nháº­t Tracker (`docs/progress/data.js`) cho ngÆ°á»i Ä‘iá»u phá»‘i

KhÃ´ng trá»±c tiáº¿p sá»­a `docs/progress/data.js` trÃªn nhÃ¡nh nÃ y Ä‘á»ƒ trÃ¡nh xung Ä‘á»™t checkout `gorgonian`. Äá» xuáº¥t Ä‘iá»u phá»‘i cáº­p nháº­t:
- **`DB-003`:** Giá»¯ `doing` (`milestones: { code: true, testedBranch: true, integrated: false, accepted: false }`, `testLevel: 'verified'`). Ghi nháº­n Ä‘Ã£ sá»­a 2 lá»—i review (rollback khi check lá»—i + cháº·n ghi Ä‘Ã¨ DB Ä‘Ã­ch khÃ´ng rá»—ng máº·c Ä‘á»‹nh), 19/19 Postgres tests Ä‘áº¡t trÃªn `team/integration-stage5` (`846993b`); giá»›i háº¡n: má»›i cháº¡y dá»¯ liá»‡u giáº£ láº­p, chÆ°a cháº¡y dá»¯ liá»‡u tháº­t.
- **`OPS-003`:** Giá»¯ `doing` (`testedBranch: true`, chÆ°a tick `integrated`/`accepted`); ghi rÃµ Ä‘Ã£ xÃ¡c minh local PG 18.6 13/13 tiÃªu chÃ­ á»Ÿ nhÃ¡nh nguá»“n, chÆ°a cháº¡y cháº¿ Ä‘á»™ Docker Compose.
- **`FW-002`, `E2E-001`, `E2E-002`, `OPS-002`:** Giá»¯ nguyÃªn `blocked`; **khÃ´ng** tick `master`, `E2E`, ESP32 tháº­t, Ä‘iá»‡n thoáº¡i tháº­t hay truy cáº­p khÃ¡c máº¡ng.
- **Nháº­t kÃ½ Ä‘á» xuáº¥t:** Ghi nháº­n báº£n review `team/integration-stage5` @ `846993b` Ä‘Ã£ kháº¯c phá»¥c 2 lá»—i migration, Ä‘áº§y Ä‘á»§ raw log `.txt` sáº¡ch Ä‘Ã£ commit, khÃ´ng Ä‘á»•i há»£p Ä‘á»“ng 15 trÆ°á»ng/5 lá»‡nh, cÃ²n blocker báº£o máº­t `API-003`/`API-002`/`FW-001` vÃ  pháº§n cá»©ng/HTTPS cho Giai Ä‘oáº¡n 6.

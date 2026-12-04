# Kết quả kế hoạch ngày 04/12/2026

Đã chốt **6/6 mốc công việc hôm nay** trong phạm vi kiểm thử trên nhánh/snapshot, chưa tích hợp master hay nghiệm thu sản phẩm. Tại thời điểm chốt đợt này, toàn dự án đạt tiêu chí **12/31 đầu việc**; số này không phải tỷ lệ chất lượng hoặc nghiệm thu hệ thống.

| ID | Phụ trách / worktree | Bằng chứng đạt |
| --- | --- | --- |
| INT-000 | Điều phối / gorgonian | Đã đối chiếu Git, phạm vi sở hữu và cập nhật phương án một máy |
| DB-002 | Flint 40B Free / plan-postgresql + điều phối | 12/12 tests PostgreSQL16, migration/ID/transaction; ghi, restart container và đọc bằng tiến trình mới đạt |
| OPS-001 | HY4 Flash Free / plan-deployment | PostgreSQL16 healthy tại5433; cấu hình DB/user khớp backend; giữ dữ liệu sau restart, down giữ volume |
| API-005 | HY4 Flash Free / plan-server + điều phối | 38/38 controller regression đạt ở nhánh và snapshot ghép mã PostgreSQL |
| WEB-001 | HY4 Flash Free / plan-web + điều phối | 15/15 tests và production build đạt; sửa URL base chứa query/hash/scheme-only, giữ path query của endpoint |
| MOB-001 | MiMo V2.6 Flash Free / plan-mobile + điều phối | 18/18 helper tests; Expo export Android và iOS đạt exit0, có bundle Hermes cho mỗi nền tảng |

## Minh chứng mới của Web/Mobile

Điều phối sao chép nguồn client vào thư mục tạm riêng, chạy lại Web15/15, Mobile18/18 và Vite build đạt. [Manifest nguồn](evidence/clients-2026-12-04/source-snapshot.json) ghi53file và SHA256; đã đối chiếu khớp checkout worker sau khi chạy. Không ghi đè source/index Git của worker. Dependency được đọc qua junction tới node_modules hiện có, không kiểm chứng fresh install/CI từ đầu.

- [Lệnh độc lập](evidence/clients-2026-12-04/commands.json), [Web tests](evidence/clients-2026-12-04/web-test.stdout.log), [Web build](evidence/clients-2026-12-04/web-build.stdout.log), [Mobile tests](evidence/clients-2026-12-04/mobile-test.stdout.log).
- [Đối chiếu và hash bundle](evidence/clients-2026-12-04/verification.json): Android1.746MB, iOS1.741MB; metadata và file bundle thực sự tồn tại, exit0 từng lệnh. Không chỉ dựa vào lời worker báo xong.
- [Web: báo cáo, phạm vi và warnings](evidence/web-local-2026-12-04/result.md). Build có cảnh báo annotation PURE của SignalR/Rollup nhưng exit0.
- [Android export raw log](evidence/mobile-local-2026-12-04/expo-export-android.raw.log), [iOS export raw log](evidence/mobile-local-2026-12-04/expo-export-ios.raw.log).
- Backend/DB/Compose: xem phần minh chứng hợp nhất bên dưới.

Mobile không cần thay nghiệp vụ mới trong đợt này: hoàn tất kiểm chứng mã URL/dedup/chart đang có. Giới hạn chart30/50 được đối chiếu tĩnh qua `history.slice(-sampleLimit)` và hai lựa chọn30/50 trong AnalyticsTab; chưa đo FPS hoặc độ mượt trên điện thoại thật. Tiêu chí ngày được ghi theo các đầu ra đo được này; độ mượt/runtime thuộc nghiệm thu thiết bị, chưa tick.

## Phạm vi chưa hoàn thành

- Mọi nâng cấp vẫn là thay đổi chưa commit ở worktree riêng; master giữ baseline5bd1209. Chưa merge/triển khai Internet.
- Unit tests dùng mocks/fakes; chưa chứng minh HTTP → PostgreSQL → MQTT → ESP32 → SignalR → Web/Mobile trong ứng dụng đang chạy.
- Expo export tạo bundle JS/Hermes, **chưa phải APK/IPA**, chưa cài thử Android/iPhone hoặc thử4G/khác mạng.
- Chưa chuyển dữ liệu JSON thật/ID cũ, thiết lập auth/MQTT TLS, backup/restore hoặc nghiệm thu phần cứng.

Tiếp theo là review các diff và chạy kiểm thử tích hợp trên môi trường riêng theo quy trình nhóm. Không mở rộng việc hôm nay thành tự commit/merge master/deploy hoặc thêm tính năng mới. Các worktree đã có kết quả giữ để review, không xóa/reset.

## Minh chứng Backend/DB/Compose được hợp nhất

### Kiểm chứng độc lập

Để kiểm tra khả năng ghép mã mà không ghi đè checkout khác, điều phối tạo bản sao tạm của backend từ `plan-postgresql` và bộ test từ `plan-server`. Danh sách file, SHA256 và đường dẫn bản sao nằm ở [snapshot.json](evidence/machine-a-combined-2026-12-04/snapshot.json).

- `dotnet test <snapshot>/2-backend-csharp/SmartHome.Api.Tests/SmartHome.Api.Tests.csproj --logger "trx;LogFileName=combined.trx" --results-directory <evidence>`: **38/38 đạt**, exit 0. Xem [log](evidence/machine-a-combined-2026-12-04/test-raw.log), [TRX](evidence/machine-a-combined-2026-12-04/combined.trx), [exit code](evidence/machine-a-combined-2026-12-04/exitcode.txt).
- `dotnet test <snapshot>/2-backend-csharp/SmartHome.Postgres.Tests/SmartHome.Postgres.Tests.csproj --logger "trx;LogFileName=postgres16.trx" --results-directory <evidence>`: **12/12 đạt**, exit 0, kết nối từ host vào **Compose PostgreSQL 16 qua cổng 5433**. Đây là test storage/DI/migration bằng mã .NET thật, bổ sung cho `psql` của agent. Xem [log](evidence/machine-a-combined-2026-12-04/postgres16-raw.log), [TRX](evidence/machine-a-combined-2026-12-04/postgres16.trx).
- Chạy `--probe-write`, restart container, đợi healthy, chạy `--probe-read` trong **tiến trình mới**: exit **0/0**. Probe kiểm tra lịch sử, bộ đếm, 15 trường telemetry, trạng thái offline sau startup và ID tiếp tục tăng. Xem [log restart](evidence/machine-a-combined-2026-12-04/postgres16-restart-raw.log), [exit codes](evidence/machine-a-combined-2026-12-04/restart-exitcodes.json).

Test DB bị giới hạn bằng mã guard: chỉ loopback và tên `smarthome_repository_tests`. Không nhập/xóa dữ liệu JSON thật. Kết thúc đã `compose down` **không `-v`**, volume giữ lại, gồm test DB riêng do đợt xác minh tạo. PostgreSQL Windows 5432 và volume cũ được giữ nguyên. Container DB18 của nhánh test là môi trường riêng, không phải DB triển khai production.

Container test DB18 cũng đã được trả về trạng thái dừng sau xác minh, dữ liệu giữ nguyên; xem [trạng thái cuối](evidence/machine-a-combined-2026-12-04/final-container-state.txt). Ba worktree máy A được đánh dấu `in-review`, sẵn sàng review kết quả trên nhánh.

**Giới hạn:** Bộ controller regression dùng JSON constructor tương thích và MQTT giả/disconnected, kể cả khi compile cùng backend PostgreSQL. Bộ repository riêng mới thực sự dùng PostgreSQL. Chưa chứng minh request HTTP → PostgreSQL → MQTT → ESP32 → SignalR trên ứng dụng đang chạy; chưa chạy Web/Mobile hay điện thoại thật. Bản sao tạm kiểm tra ghép mã không phải merge Git, không phải tích hợp master.

### Bằng chứng worker

- [Compose: kết quả, phạm vi và lệnh](evidence/machine-a-compose-2026-12-04/RUNBOOK.md), [raw log](evidence/machine-a-compose-2026-12-04/raw-commands.log).
- [Server: kết quả](evidence/machine-a-server-2026-12-04/result.md), [TRX](evidence/machine-a-server-2026-12-04/results.trx).
- [TRX PostgreSQL18 từ worker](evidence/machine-a-db-2026-12-04/SmartHome.Postgres.Tests.trx), [fingerprint nguồn](evidence/machine-a-db-2026-12-04/source-fingerprint.sha256).
- [Đối chiếu fingerprint và kết quả](evidence/machine-a-combined-2026-12-04/verification.json).

Trang index được mở trực tiếp bằng Orca browser sau khi cập nhật dữ liệu. Tick DB-002 đồng bộ ở hai danh sách, giữ sau reload, đặt lại về nguồn và loại override revision cũ đều đạt; dữ liệu tick trình duyệt ban đầu được phục hồi. Xem [toggle](evidence/machine-a-combined-2026-12-04/tracker-toggle.json), [reload/reset/revision](evidence/machine-a-combined-2026-12-04/tracker-reload-reset.json). Bộ test logic trang đạt 10/10; `git diff --check` sạch ở checkout điều phối và ba checkout máy A.

Code dùng tiếp tại `../plan-postgresql/2-backend-csharp/`, cấu hình tại `../plan-deployment/compose.postgres.yml`, `.env.example`, `docs/LOCAL_POSTGRESQL.md`, test server tại `../plan-server/2-backend-csharp/SmartHome.Api.Tests/`. Các đường dẫn này tính từ thư mục checkout điều phối, không phải từ file Markdown. Chạy `dotnet` không tự nạp `.env`; làm theo các biến `$env:` trong runbook. Đừng khởi động backend master rồi cho rằng đang dùng bản PostgreSQL.


## Hợp tác tiếp theo

Phân công và cách nhận nhánh/worktree theo [quy trình nhóm](../TEAM_WORKFLOW_AND_GIT_RULES.md). Các kế hoạch máy A/B cũ đã được thay bằng hướng dẫn chung; kết quả kiểm thử lịch sử ở trên giữ nguyên.

## Bổ sung theo quyền duyệt: bản bàn giao nhánh tích hợp

Đã tạo khoa-sky/team-integration-20261204 từ master5bd1209; snapshot7phần nguồn được commit trên handoff/* rồi merge --no-ff. [Commit nguồn và dấu vết](evidence/integration-2026-12-04/source-commits.json). Worktree gốc giữ nguyên; chữ test AnalyticsCard.js không được đưa vào bản bàn giao. Chỉ chuẩn hóa vài dòng trắng cuối file và hard-break Markdown khi chốt commit, không đổi nghiệp vụ.

Trên chính checkout tích hợp: fresh npm ci; backend build0warning/error;38/38controller tests,12/12repository PostgreSQL16 tests,15/15Web và18/18Mobile helpers đạt; Web production build, Android/iOS export đạt. API thật với PostgreSQL guard DB đạt12requests/25assertion; restart tiến trình xác nhận ID nhật ký còn tồn tại (2assertion) và telemetry15field/offline (3assertion). MQTT127.0.0.1:1, SignalR chỉ negotiate, chưa stream/thiết bị E2E. [Summary và83fingerprint nguồn](evidence/integration-2026-12-04/summary.json).

Fixture test riêng dùng DBsmarthome_repository_tests/port55440; đã down không-v giữ volume. Lần setup đầu healthcheck còn trỏ DBsmarthome nên lỗi, đã sửa đúng tên DB test và retry đạt; giữ raw log thất bại để truy vết. Postman CLI1.77 yêu cầu login cho --output; không login/signup hoặc dùng cloud report, thay bằng saved collection + stdout/exit/lifecycle.12request-level guard được quan sát thực thi. Các cảnh báo Rollup annotation, allow-scripts và NO_COLOR không làm build/export thất bại.

INT-001 nay mô tả tích hợp đã hoàn tất; INT-003 mới giữ bước review/merge master riêng. INT-002 và DOC-002 đạt theo checks/hướng dẫn đã chạy; tổng16/33task,10/10mốc ngày. Cột Master/accepted của phần mới vẫn chưa tick. Bản nhánh này dùng để team nhận công việc tiếp, chưa production/đóng gói APK-IPA/điện thoại thật/4G.

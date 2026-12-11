/* Nguồn dữ liệu tiến độ chính thức của nhóm.
 * Khi sửa nội dung/trạng thái/minh chứng của task, giữ nguyên id và tăng revision thêm 1. */
(function (root) {
  'use strict';
  const today = '2026-12-04';
  const stage6Day = '2026-12-05';
  const audit = { label: 'Snapshot Git & worktrees', href: 'evidence/audit-2026-12-02.json' };
  const branch = name => 'khoa-sky/team-integration-20261204 (snapshot từ ' + name + ')';

  function task(id, title, owner, priority, status, criteria, extra = {}) {
    return {
      id,
      revision: 2,
      title,
      owner,
      priority,
      status,
      scope: 'Chưa bắt đầu',
      criteria,
      updated: '2026-12-02',
      branch: 'Chưa tạo nhánh / chưa có code',
      dependencies: [],
      evidence: [],
      milestones: { code: false, testedBranch: false, integrated: false, accepted: false },
      testLevel: 'not-run',
      testResult: 'Chưa chạy kiểm thử.',
      limits: 'Chờ triển khai hoặc hoàn thành đầu việc phụ thuộc.',
      ...extra
    };
  }

  const coded = { code: true, testedBranch: false, integrated: false, accepted: false };

  const tasks = [
    task('BASE-001', 'Đối chiếu khung dự án 4 phân hệ & hợp đồng MQTT/API', 'Điều phối / Backend', 'P0', 'done',
      'Xác nhận đủ 4 thư mục phân hệ, khớp 15 trường telemetry và 5 lệnh điều khiển trên nhánh master.', {
        scope: 'Đã có trên master',
        branch: 'master (5bd1209)',
        evidence: [
          audit,
          { label: 'Hợp đồng MQTT/API', href: '../MQTT_API_CONTRACT.md' },
          { label: 'Cấu trúc dự án', href: '../../README.md' }
        ],
        milestones: { ...coded, integrated: true },
        testLevel: 'static',
        testResult: 'Đã rà soát mã nguồn và tài liệu; local & remote master khớp commit 5bd1209.',
        limits: 'Mới xác nhận khung code nền, chưa tính nghiệm thu chạy thực tế.'
      }),

    task('DB-001', 'Chuyển lưu trữ sang PostgreSQL local & migration', 'Backend (plan-postgresql)', 'P0', 'done',
      'Dùng PostgreSQL thay file JSON, migration chạy lại an toàn, giữ nguyên API hiện tại.', {
        revision: 5, updated: today,
        scope: 'Đã merge và kiểm thử trên nhánh tích hợp; chưa merge master', branch: branch('plan-postgresql'),
        milestones: { ...coded, testedBranch: true },
        evidence: [{ label: 'Kiểm chứng trên checkout tích hợp', href: 'evidence/integration-2026-12-04/summary.json' }, { label: 'Commit nguồn và merge', href: 'evidence/integration-2026-12-04/source-commits.json' }],
        testLevel: 'verified',
        testResult: '12/12 repository tests PostgreSQL16 đạt; 38/38 controller regression compile cùng mã PostgreSQL đạt trong snapshot tạm; restart probe 0/0.',
        limits: 'Master vẫn5bd1209; MQTT test cô lập, chưa mạch/điện thoại/4G. Các source worktree gốc giữ nguyên; dùng nhánh tích hợp làm base bàn giao.'
      }),

    task('DB-002', 'Chạy lại & lưu log kiểm thử PostgreSQL độc lập', 'Backend / QA — máy A', 'P0', 'done',
      'Lưu lại lệnh chạy, kết quả pass cho migration, chống trùng ID và giữ dữ liệu sau khi restart.', {
        revision: 5, updated: today,
        scope: 'Đã merge và kiểm thử trên nhánh tích hợp; chưa merge master', dependencies: ['DB-001'], branch: branch('plan-postgresql'),
        milestones: { ...coded, testedBranch: true },
        evidence: [{ label: 'Kiểm chứng trên checkout tích hợp', href: 'evidence/integration-2026-12-04/summary.json' }, { label: 'Commit nguồn và merge', href: 'evidence/integration-2026-12-04/source-commits.json' }],
        testLevel: 'verified',
        testResult: 'Điều phối chạy độc lập 12/12 tests qua127.0.0.1:5433; probe-write/restart/probe-read tiến trình mới đạt0/0. Có TRX, raw log, exit code và SHA256.',
        limits: 'Master vẫn5bd1209; MQTT test cô lập, chưa mạch/điện thoại/4G. Các source worktree gốc giữ nguyên; dùng nhánh tích hợp làm base bàn giao.'
      }),

    task('DB-003', 'Chuyển dữ liệu lịch sử từ file JSON sang PostgreSQL', 'Backend / Data', 'P1', 'todo',
      'Sao lưu file JSON cũ, lọc bỏ ID trùng/mẫu rác, nhập sang DB mới và giữ đúng bộ đếm thống kê.', {
        dependencies: ['DB-002']
      }),

    task('DB-004', 'Quy định thời gian lưu trữ & phân trang lịch sử', 'Backend / Data', 'P1', 'todo',
      'Chốt tần suất lưu mẫu, đánh index và phân trang để truy vấn mượt khi dữ liệu lớn.', {
        dependencies: ['DB-002']
      }),

    task('API-001', 'Sửa lỗi trùng ID nhật ký sự kiện', 'Backend (plan-postgresql)', 'P0', 'doing',
      'Sinh ID duy nhất kể cả khi khởi động lại server; xử lý gọn dữ liệu cũ bị trùng ID.', {
        revision: 3, updated: today,
        scope: 'ID mới đã kiểm thử trên integration; dữ liệu cũ chờ DB-003',
        branch: branch('plan-postgresql'),
        milestones: { ...coded, testedBranch: true },
        evidence: [
          audit,
          { label: 'Code hiện tại trên master', href: '../../2-backend-csharp/SmartHome.Api/Data/SmartHomeRepository.cs' },
          { label: 'Báo cáo sửa lỗi', href: 'evidence/postgresql-reported-results.md' }
        ],
        testLevel: 'verified',
        testResult: 'Repository tests ID/restart đạt trên integration; API command log đọc lại sau restart đạt. Chưa nhập/làm sạch ID trùng trong dữ liệu JSON cũ.',
        limits: 'Giữ task đang làm vì xử lý dữ liệu cũ phụ thuộc DB-003; chưa merge master hoặc nghiệm thu thiết bị.'
      }),

    task('API-002', 'Phân biệt trạng thái "Đã gửi lệnh" và "Mạch đã nhận"', 'Backend + Firmware', 'P0', 'doing',
      'Giao diện hiện rõ Đang gửi / Đã xác nhận / Quá hạn; mất kết nối MQTT không được báo thành công giả.', {
        revision: 3, updated: stage6Day, branch: 'khoa-sky/stage6',
        scope: 'Đã sửa API 202/503 và thông báo UI trên nhánh; chưa có ACK/quá hạn',
        milestones: { code: true, testedBranch: false, integrated: false, accepted: false },
        evidence: [{ label: 'Kết quả giai đoạn 6', href: 'evidence/stage6-preparation-2026-12-05.md' }, { label: 'Smoke API/PostgreSQL', href: 'evidence/stage6-command-2026-12-05/api-lifecycle.json' }, { label: 'MQTT worker', href: '../../2-backend-csharp/SmartHome.Api/Services/MqttWorkerService.cs' }],
        testLevel: 'verified', testResult: '38/38 backend tests; Postman 13 request/27 assertion đạt; broker offline 503, không ghi thành công giả; Web/Mobile build/export đạt.',
        limits: 'MQTT QoS0 chưa có ACK mạch, timeout hoặc xác nhận vật lý; chưa merge master.'
      }),

    task('API-003', 'Bổ sung đăng nhập & phân quyền cho API / SignalR', 'Backend / Security', 'P0', 'doing',
      'Chặn truy cập trái phép vào REST API và SignalR Hub; xử lý khi token hết hạn.', {
        revision: 3, updated: stage6Day, branch: 'khoa-sky/stage6',
        scope: 'Đã có JWT, vai trò operator/viewer và UI đăng nhập trên nhánh; chờ thử HTTPS/hết hạn thật',
        milestones: { code: true, testedBranch: false, integrated: false, accepted: false },
        evidence: [{ label: 'Smoke auth local', href: 'evidence/stage6-preparation-2026-12-05.md' }, { label: 'Mã xác thực', href: '../../2-backend-csharp/SmartHome.Api/Security/SmartHomeAuth.cs' }],
        testLevel: 'verified', testResult: 'Local HTTP: 401/403/429/200/503 đúng, SignalR negotiate 401/200; Web/Mobile 19/19 test và build/export đạt.',
        limits: 'Chưa có host HTTPS/WSS, chưa thử phiên token 30 phút và thiết bị Mobile thực.'
      }
    ),

    task('API-004', 'Đồng bộ tính năng tìm kiếm & xóa nhật ký với giao diện', 'Backend + Web + Mobile', 'P1', 'todo',
      'Thống nhất API lọc từ khóa, phân trang và reset nhật ký khớp giữa Backend, Web và Mobile.', {
        evidence: [{ label: 'AnalyticsController hiện tại', href: '../../2-backend-csharp/SmartHome.Api/Controllers/AnalyticsController.cs' }]
      }),

    task('API-005', 'Viết & chạy bộ test kiểm tra API điều khiển / thống kê', 'Backend QA (plan-server) — máy A', 'P0', 'done',
      'Bộ test kiểm tra ràng buộc 5 lệnh và API thống kê chạy pass hoàn toàn (mock MQTT, không bắn lệnh thật).', {
        revision: 4, updated: today,
        scope: 'Đã merge và kiểm thử trên nhánh tích hợp; chưa merge master', branch: branch('plan-server'),
        milestones: { ...coded, testedBranch: true },
        evidence: [{ label: 'Kiểm chứng trên checkout tích hợp', href: 'evidence/integration-2026-12-04/summary.json' }, { label: 'Commit nguồn và merge', href: 'evidence/integration-2026-12-04/source-commits.json' }],
        testLevel: 'verified',
        testResult: '38/38 passed, 0 failed/skipped, exit0 trên plan-server và khi compile cùng mã PostgreSQL trong snapshot riêng.',
        limits: 'Master vẫn5bd1209; MQTT test cô lập, chưa mạch/điện thoại/4G. Các source worktree gốc giữ nguyên; dùng nhánh tích hợp làm base bàn giao.'
      }),

    task('WEB-001', 'Đồng bộ URL kết nối (HTTP/HTTPS) & chống lặp log trên Web', 'TV3 — Web (plan-web)', 'P0', 'done',
      'REST, SignalR và tải CSV dùng chung cấu hình URL; không bị nhân đôi dòng nhật ký; build đạt.', {
        revision: 6, updated: today,
        scope: 'Đã merge và kiểm thử trên nhánh tích hợp; chưa merge master',
        branch: branch('plan-web'),
        milestones: { ...coded, testedBranch: true },
        evidence: [{ label: 'Kiểm chứng trên checkout tích hợp', href: 'evidence/integration-2026-12-04/summary.json' }, { label: 'Commit nguồn và merge', href: 'evidence/integration-2026-12-04/source-commits.json' }],
        testLevel: 'verified',
        testResult: 'HY4 Flash Free: 15/15 test đạt; production build đạt; sửa query/hash và scheme-only trong URL base. Điều phối chạy lại helper tests trên snapshot khớp mã.',
        limits: 'Master vẫn5bd1209; MQTT test cô lập, chưa mạch/điện thoại/4G. Các source worktree gốc giữ nguyên; dùng nhánh tích hợp làm base bàn giao.'
      }),

    task('MOB-001', 'Đồng bộ URL kết nối, chống lặp log & giới hạn biểu đồ Mobile', 'TV4 — Mobile (plan-mobile)', 'P0', 'done',
      'Hỗ trợ cả IP LAN và HTTPS; nhật ký không trùng; biểu đồ cắt tối đa 30/50 điểm; xuất bundle Android/iOS đạt. Độ mượt trên thiết bị kiểm tra riêng khi nghiệm thu.', {
        revision: 6, updated: today,
        scope: 'Đã merge và kiểm thử trên nhánh tích hợp; chưa merge master',
        branch: branch('plan-mobile'),
        milestones: { ...coded, testedBranch: true },
        evidence: [{ label: 'Kiểm chứng trên checkout tích hợp', href: 'evidence/integration-2026-12-04/summary.json' }, { label: 'Commit nguồn và merge', href: 'evidence/integration-2026-12-04/source-commits.json' }],
        testLevel: 'verified',
        testResult: 'MiMo V2.6 Flash Free: 18/18 test đạt; Expo export Android/iOS exit0; có bundle Hermes và hash artifact. Điều phối chạy lại helper tests trên snapshot khớp mã.',
        limits: 'Master vẫn5bd1209; MQTT test cô lập, chưa mạch/điện thoại/4G. Các source worktree gốc giữ nguyên; dùng nhánh tích hợp làm base bàn giao.'
      }),

    task('MOB-002', 'Lưu cấu hình máy chủ & phiên đăng nhập trên Mobile', 'TV4 — Mobile', 'P1', 'todo',
      'Tự nhớ địa chỉ IP/URL, giao diện sáng/tối và token đăng nhập sau khi tắt mở lại ứng dụng.', {
        dependencies: ['API-003', 'MOB-001']
      }),

    task('MOB-003', 'Đóng gói file cài đặt Android (APK); iOS hoãn', 'TV4 — Mobile', 'P1', 'doing',
      'Xuất bản cài chạy độc lập trên điện thoại không cần bật máy tính chạy Metro kèm hướng dẫn cài.', {
        revision: 3, updated: '2026-12-11', dependencies: ['MOB-001', 'OPS-002'],
        branch: 'khoa-sky/stage6-integration-20261207 (5586c2b, 9e14a18)',
        scope: 'APK tải qua HTTPS; máy ảo Android đăng nhập và SignalR đạt; chờ điện thoại Android thật qua 4G',
        milestones: { code: true, testedBranch: true, integrated: false, accepted: false },
        evidence: [{ label: 'Bằng chứng Stage 6 chạy thật', href: 'evidence/stage6-live-2026-12-11.md' }],
        testLevel: 'verified', testResult: '29/29 test, Gradle release, cài máy ảo Android 16 và đăng nhập HTTPS/SignalR/ESP32 Online đạt; tải APK 42.9 MB qua HTTPS, SHA-256 khớp.',
        limits: 'Chưa cài trên điện thoại Android thật qua 4G; APK preview ký debug, chưa phát hành Play Store. iOS hoãn.'
      }),

    task('FW-001', 'Bảo mật kết nối MQTT & kiểm tra gói tin trên ESP32', 'TV2 / Firmware + điều phối', 'P0', 'done',
      'Cấu hình xác thực tài khoản/TLS cho Broker, tránh người lạ gửi lệnh điều khiển; giữ đúng chuẩn 15 trường/5 lệnh.', {
        revision: 5, updated: '2026-12-11', branch: 'khoa-sky/stage6-integration-20261207',
        scope: 'Firmware TLS đã nạp ESP32 COM7, kết nối broker riêng và gửi telemetry vào PostgreSQL; chưa merge master',
        milestones: { code: true, testedBranch: true, integrated: false, accepted: false },
        evidence: [{ label: 'Bằng chứng Stage 6 chạy thật', href: 'evidence/stage6-live-2026-12-11.md' }, { label: 'Mẫu secrets firmware', href: '../../1-firmware-esp32/SmartHome_ESP32_WiFi_MQTT/secrets.example.h' }],
        testLevel: 'verified', testResult: 'Compile/upload/hash đạt; COM7 MQTT:OK; 15 trường telemetry vào VPS, 5 loại lệnh qua HTTPS phản hồi trạng thái; broker TLS/ACL 10/10.',
        limits: 'Chưa thử mất Wi-Fi hoặc xác nhận mọi cơ cấu bằng mắt; mốc nghiệm thu E2E chưa tick.'
      }
    ),

    task('FW-002', 'Test thực tế các kịch bản tự động & mất Wi-Fi trên mạch thật', 'TV2 — Firmware', 'P0', 'doing',
      'Cắm mạch test đủ: báo cháy ngắt bơm, đất khô tự tưới/khóa bơm sau 5 lần, mưa thu giàn phơi, nút bấm khi rớt Wi-Fi.', {
        revision: 10, updated: '2026-12-11',
        scope: 'Đã thử firmware TLS và đủ 5 loại lệnh qua Internet; các tình huống tự động và mất Wi-Fi vẫn chờ',
        branch: 'khoa-sky/graphify-integration (theo dõi bằng chứng mạch thật)',
        dependencies: ['DOC-001'],
        evidence: [{ label: 'Checklist kiểm thử mạch', href: 'evidence/firmware-checklist-snapshot.md' }, { label: 'Bằng chứng Stage 6 chạy thật', href: 'evidence/stage6-live-2026-12-11.md' }, { label: 'Thử lệnh trực tiếp 05/12', href: 'evidence/iot-live-test-2026-12-05.md' }],
        milestones: { code: true, testedBranch: true, integrated: false, accepted: false },
        testLevel: 'verified',
        testResult: 'COM7 MQTT:OK; LIGHT, PIR_LOCK, SERVO 165°/15°, PUMP và ALARM_TEST trả telemetry phù hợp qua VPS; lửa 96–101, fireAlert=false.',
        limits: 'Chưa thử mưa, PIR thật, đất khô, lửa, bơm khóa sau 5 lần, mất Wi-Fi; chưa có xác nhận bằng mắt động cơ/bơm/còi.'
      }),

    task('OPS-001', 'Chạy ổn định PostgreSQL bằng Docker Compose ở máy local', 'Vận hành (plan-deployment) — máy A', 'P0', 'done',
      'Lệnh docker compose up lên xanh (healthy), không đụng cổng DB có sẵn trên máy và khớp cấu hình với Backend.', {
        revision: 4, updated: today,
        scope: 'Đã merge và kiểm thử trên nhánh tích hợp; chưa merge master', branch: branch('plan-deployment'),
        milestones: { ...coded, testedBranch: true },
        evidence: [{ label: 'Kiểm chứng trên checkout tích hợp', href: 'evidence/integration-2026-12-04/summary.json' }, { label: 'Commit nguồn và merge', href: 'evidence/integration-2026-12-04/source-commits.json' }],
        testLevel: 'verified',
        testResult: 'PostgreSQL16 healthy; port5433, DB/user smarthome đồng bộ;12/12 .NET tests và restart probe đạt trên DB test riêng. Down không-v giữ volume; DB Windows5432 không đổi.',
        limits: 'Master vẫn5bd1209; MQTT test cô lập, chưa mạch/điện thoại/4G. Các source worktree gốc giữ nguyên; dùng nhánh tích hợp làm base bàn giao.'
      }),

    task('OPS-002', 'Đưa Backend lên server công khai có HTTPS & WebSocket', 'Nhóm trưởng / Vận hành', 'P0', 'doing',
      'Triển khai server có tên miền HTTPS, chạy ổn định SignalR thời gian thực để điện thoại dùng 4G điều khiển được.', {
        revision: 8, updated: '2026-12-11', branch: 'khoa-sky/stage6-integration-20261207',
        scope: 'VPS công khai chạy Web/API/PostgreSQL/MQTT; ESP32 và máy ảo Android đã kết nối; chờ điện thoại 4G',
        milestones: { code: true, testedBranch: true, integrated: false, accepted: false },
        evidence: [{ label: 'Bằng chứng Stage 6 chạy thật', href: 'evidence/stage6-live-2026-12-11.md' }, { label: 'Cấu hình và bước triển khai', href: '../../deploy/README.md' }, { label: 'Đổi mật khẩu operator an toàn', href: '../../deploy/scripts/change-operator-password.sh' }],
        testLevel: 'verified', testResult: 'HTTPS 200/TLS, WSS 101, 4 container healthy; smoke 23/23, Android emulator SignalR Online, ESP32 COM7 MQTT TLS/telemetry/lệnh đạt.',
        dependencies: ['API-003', 'FW-001', 'INT-002'],
        limits: 'Chưa thử điện thoại thật trên 4G và phục hồi Wi-Fi; chưa merge master.'
      }),

    task('OPS-003', 'Thiết lập sao lưu & thử khôi phục dữ liệu Database', 'Data / điều phối', 'P0', 'done',
      'Có script sao lưu DB định kỳ và thử khôi phục thành công sang một DB trống để đảm bảo không mất dữ liệu.', {
        revision: 7, updated: '2026-12-11', dependencies: ['DB-002'],
        branch: 'khoa-sky/stage6-integration-20261207', scope: 'Script backup/restore, cron và kiểm chứng trên VPS; chưa merge master',
        milestones: { code: true, testedBranch: true, integrated: false, accepted: false },
        evidence: [{ label: 'Bằng chứng Stage 6 chạy thật', href: 'evidence/stage6-live-2026-12-11.md' }],
        testLevel: 'verified', testResult: 'VPS tạo dump + checksum; restore --verify vào DB tạm đạt, 4 bảng có số dòng; cron 02:30 UTC đã kích hoạt.',
        limits: 'Chưa diễn tập restore ghi đè DB live; cần theo dõi bản backup tự động đầu tiên.'
      }),

    task('INT-000', 'Rà soát hiện trạng các nhánh trước khi gộp code', 'Nhóm trưởng / Điều phối', 'P0', 'done',
      'Kiểm tra trạng thái Git của tất cả các nhánh/worktree, ghi nhận các xung đột cấu hình trước khi merge.', {
        revision: 7,
        updated: '2026-12-04',
        scope: 'Đã rà soát xong',
        branch: 'khoa-sky/gorgonian',
        milestones: coded,
        evidence: [{ label: 'Kiểm tra commit/merge mới nhất', href: 'evidence/merge-readiness-2026-12-04.json' }, audit, { label: 'Git kiểm tra lại 04/12', href: 'evidence/audit-2026-12-04.json' }, { label: 'Quy trình nhóm/worktree hiện tại', href: '../TEAM_WORKFLOW_AND_GIT_RULES.md' }, { label: 'Tóm tắt hiện trạng', href: 'STATUS.md' }],
        testLevel: 'static',
        testResult: 'Đã fetch origin và kiểm tra ancestry:4nhánh feat đã vào master;plan chỉ có HEAD5bd1209 và sửa chưa commit.81fingerprint nguồn khớp log đã đạt;test/full-project mô phỏng có11xung đột.',
        limits: 'Bước rà soát chuẩn bị, chưa thực hiện gộp code.'
      }),

    task('INT-001', 'Review & gộp các phần đã kiểm thử vào nhánh tích hợp', 'Nhóm trưởng + Các thành viên', 'P0', 'done',
      'Review nguồn, chốt commit riêng đúng phạm vi và merge sạch vào nhánh tích hợp để bàn giao; bước merge master theo INT-003.', {
        revision: 4, updated: today,
        scope: 'Đã chốt7commit nguồn và merge vào integration; master giữ nguyên',
        branch: 'khoa-sky/team-integration-20261204',
        testLevel: 'verified',
        testResult: '7nhánh handoff được merge --no-ff trên checkout mới; source gốc không đổi, chữ test AnalyticsCard.js không được đưa vào. Build/tests/API trên integration đạt.',
        milestones: { ...coded, testedBranch: true },
        dependencies: ['DB-002', 'API-005', 'WEB-001', 'MOB-001', 'OPS-001'],
        evidence: [{ label: 'Kiểm chứng trên checkout tích hợp', href: 'evidence/integration-2026-12-04/summary.json' }, { label: 'Commit nguồn và merge', href: 'evidence/integration-2026-12-04/source-commits.json' }],
        limits: 'Chỉ merge integration theo quyền người dùng; master/release production thuộc bước riêng INT-003 và nghiệm thu toàn luồng vẫn chưa đạt.'
      }),

    task('INT-002', 'Chạy build & kiểm thử tổng thể sau khi gộp nhánh', 'Nhóm trưởng / QA', 'P0', 'done',
      'Build lại toàn bộ Backend, Web, Mobile và chạy lại toàn bộ test trên nhánh tích hợp không phát sinh lỗi.', {
        revision: 3, updated: today,
        scope: 'Đã kiểm tra trên checkout integration với dependency cài mới',
        branch: 'khoa-sky/team-integration-20261204',
        milestones: { ...coded, testedBranch: true }, testLevel: 'verified',
        evidence: [{ label: 'Kiểm chứng trên checkout tích hợp', href: 'evidence/integration-2026-12-04/summary.json' }, { label: 'Commit nguồn và merge', href: 'evidence/integration-2026-12-04/source-commits.json' }],
        testResult: 'Build0warning/error;38/38API,12/12PG,15/15Web,18/18Mobile;Web build,Android/iOS export đạt. API/PostgreSQL25assertion +5sau restart đạt.',
        limits: 'Chưa firmware compile/flash, mạch/điện thoại thật, broker MQTT live hoặc stream E2E; Postman chỉ negotiate SignalR.',
        dependencies: ['INT-001']
      }),

    task('E2E-001', 'Nghiệm thu chạy thật toàn luồng trong mạng Wi-Fi LAN', 'Cả nhóm', 'P0', 'doing',
      'Mạch ESP32 gửi cảm biến lên Web/Mobile mỗi giây, bấm điều khiển 2 chiều và báo cháy hoạt động mượt, có video/log.', {
        revision: 3, updated: stage6Day, branch: 'khoa-sky/stage6',
        scope: 'Đã thử một phần ESP32 ↔ MQTT ↔ Backend/PostgreSQL trên LAN; chưa thử Web/Mobile thực',
        milestones: { code: false, testedBranch: false, integrated: false, accepted: false },
        evidence: [{ label: 'Quan sát LAN từng phần', href: 'evidence/stage6-preparation-2026-12-05.md' }],
        testLevel: 'verified', testResult: 'Telemetry ESP32 vào REST/PG; LIGHT OFF/ON phản ánh trong telemetry; SignalR negotiate đạt.',
        limits: 'Chưa đủ 5 lệnh/mọi cảm biến/Web/Mobile/video; phần cứng bình thường là báo cáo người dùng, chưa kiểm chứng độc lập toàn luồng.',
        dependencies: ['INT-002', 'FW-002']
      }),

    task('E2E-002', 'Nghiệm thu điều khiển khác mạng (4G) & tự phục hồi khi sự cố', 'Cả nhóm', 'P0', 'blocked',
      'Điện thoại bật 4G điều khiển được mạch ở nhà; thử tắt bật lại server/Wi-Fi hệ thống tự kết nối lại an toàn.', {
        dependencies: ['OPS-002', 'OPS-003', 'E2E-001']
      }),

    task('DOC-001', 'Soạn bảng checklist kiểm thử phần cứng & firmware ESP32', 'TV2 — Firmware / Điều phối', 'P1', 'done',
      'Có danh sách kiểm tra chi tiết cho đủ 15 thông số, 5 lệnh điều khiển và các tình huống an toàn trên mạch.', {
        revision: 3, updated: today,
        scope: 'Checklist đã commit/merge nhánh tích hợp; runtime phần cứng chưa thử',
        branch: branch('plan-firmware'),
        milestones: coded,
        evidence: [{ label: 'Bản chụp checklist firmware', href: 'evidence/firmware-checklist-snapshot.md' }],
        testLevel: 'static',
        testResult: 'Đã có tài liệu checklist rõ ràng từng bước để đem ra thử mạch.',
        limits: 'Mới xong phần tài liệu hướng dẫn, chờ cắm mạch tích kết quả ở việc FW-002.'
      }),

    task('DOC-002', 'Cập nhật hướng dẫn cài đặt & chạy dự án thống nhất', 'Nhóm trưởng + Cả nhóm', 'P1', 'done',
      'Hướng dẫn chạy Backend, DB, Web, Mobile khớp đúng cổng, tên DB và cách xử lý lỗi thường gặp.', {
        revision: 6, updated: today,
        scope: 'Đã chốt hướng dẫn chạy chung và nhận nhánh tích hợp',
        milestones: { ...coded, testedBranch: true },
        evidence: [{ label: 'Kiểm chứng trên checkout tích hợp', href: 'evidence/integration-2026-12-04/summary.json' }, { label: 'Commit nguồn và merge', href: 'evidence/integration-2026-12-04/source-commits.json' }],
        testLevel: 'verified', testResult: 'README/TEAM đã thống nhất base integration, Postgres5433 và fixture55440; fresh install/build/export/API fixture được chạy trên cùng checkout.',
        limits: 'Hướng dẫn phát triển/test, chưa khẳng định môi trường production hoặc nghiệm thu điện thoại. Điều phối duy nhất hợp nhất tracker.'
      }),

    task('DOC-003', 'Hoàn thiện báo cáo đồ án, slide thuyết trình & video demo', 'Cả nhóm', 'P1', 'todo',
      'Tổng hợp kiến trúc, kết quả chạy thực tế vào báo cáo Word/Slide và quay sẵn video demo dự phòng.', {
        dependencies: ['E2E-001']
      }),

    task('HAND-001', 'Đóng gói phiên bản cuối & bàn giao đồ án', 'Nhóm trưởng', 'P1', 'todo',
      'Gắn tag phiên bản chốt trên GitHub, kiểm tra đủ code + tài liệu + hướng dẫn chạy trước buổi bảo vệ.', {
        dependencies: ['E2E-002', 'DOC-002', 'DOC-003']
      }),

    task('TRACK-001', 'Lưu bản chụp trạng thái Git & tiến độ làm mốc đối chiếu', 'Điều phối', 'P0', 'done',
      'Ghi nhận rõ nhánh master và các nhánh đang làm dở vào thư mục evidence để cả nhóm tiện theo dõi.', {
        revision: 3,
        updated: '2026-12-03',
        scope: 'Đã lưu trong docs/progress',
        branch: 'khoa-sky/gorgonian',
        milestones: coded,
        evidence: [audit, { label: 'Tóm tắt hiện trạng', href: 'STATUS.md' }],
        testLevel: 'static',
        testResult: 'Đã lưu audit JSON và tóm tắt ngắn gọn hiện trạng 5 mảng.',
        limits: 'Cần cập nhật lại khi các thành viên gộp code mới.'
      }),

    task('TRACK-002', 'Xây dựng & tinh gọn trang theo dõi tiến độ dễ tiếp cận', 'Điều phối / Tài liệu', 'P0', 'done',
      'Mở trực tiếp bằng trình duyệt, bố cục thoáng dễ đọc, có lọc tìm kiếm, tick ghi nhớ riêng và bộ test kiểm tra dữ liệu.', {
        revision: 3,
        updated: '2026-12-03',
        scope: 'Đã kiểm thử trang & làm gọn giao diện',
        branch: 'khoa-sky/gorgonian',
        dependencies: ['TRACK-001'],
        milestones: { ...coded, testedBranch: true },
        evidence: [
          { label: 'Trang tiến độ', href: 'index.html' },
          { label: 'Hướng dẫn ngắn', href: 'README.md' },
          { label: 'Kết quả kiểm tra trang', href: 'evidence/tracker-verification.md' }
        ],
        testLevel: 'verified',
        testResult: 'Pass toàn bộ unit test kiểm tra dữ liệu & đối chiếu hiển thị trực tiếp trên trình duyệt.',
        limits: 'Đang ở nhánh hiện tại, chờ commit gộp vào master.'
      }),

    task('TRACK-003', 'Bổ sung quy tắc cập nhật tiến độ vào AGENTS.md', 'Điều phối', 'P0', 'done',
      'Ghi rõ quy định cập nhật bảng tiến độ sau khi xong việc vào AGENTS.md và liên kết từ README gốc.', {
        scope: 'Đã cập nhật tài liệu',
        branch: 'khoa-sky/gorgonian',
        milestones: coded,
        evidence: [{ label: 'Quy tắc AGENTS.md', href: '../../AGENTS.md' }],
        testLevel: 'static',
        testResult: 'Đã có mục hướng dẫn rõ trong AGENTS.md và link mở nhanh ở README.md dự án.',
        limits: 'Chờ commit lên nhánh master để áp dụng cho mọi máy.'
      }),
    task('DOC-004', 'Gọn tài liệu và chốt cách team nhận worktree/nhánh', 'Điều phối tài liệu', 'P1', 'done',
      'Gộp6báo cáo/kế hoạch trùng, giữ16FR và bằng chứng; README dẫn tới tài liệu chính; đối chiếu Git/remote và có hướng dẫn nhận việc không mất mã chưa commit.', {
        revision: 1, updated: today,
        scope: 'Đã kiểm tra tài liệu trên checkout; chưa commit/tích hợp', branch: 'khoa-sky/gorgonian',
        milestones: { ...coded, testedBranch: true }, testLevel: 'verified',
        evidence: [{ label: 'README và mục lục', href: '../../README.md' }, { label: 'Quy trình nhóm/worktree', href: '../TEAM_WORKFLOW_AND_GIT_RULES.md' }, { label: 'Đối chiếu dọn tài liệu và Git', href: 'evidence/documentation-cleanup-2026-12-04.json' }],
        testResult: 'Giữ16FR; kiểm tra links, tracker tests và diff whitespace; giữ code, log và worktree gốc. Đã đối chiếu remote master5bd1209 và seed plan chưa push.',
        limits: 'Chỉ tài liệu/quy trình; chưa tạo/publish nhánh cho thành viên, không commit/push/merge hoặc nghiệm thu ứng dụng.'
      }),
    task('INT-003', 'Review và merge nhánh tích hợp vào master', 'Nhóm trưởng / Reviewer', 'P0', 'todo',
      'Review bản tích hợp đã kiểm thử, giải quyết ý kiến rồi merge master và đồng bộ GitHub khi được duyệt riêng.', {
        revision: 1, updated: today, dependencies: ['INT-002'],
        scope: 'Chưa thực hiện; master giữ nguyên theo phạm vi bàn giao',
        evidence: [{ label: 'Base bàn giao và phân công', href: '../TEAM_WORKFLOW_AND_GIT_RULES.md' }],
        limits: 'Quyền hiện tại chỉ chốt nhánh tích hợp để team nhận việc; không tự merge master.'
      }),
    task('TRACK-004', 'Cấu hình Graphify cho agent trên nhánh tích hợp', 'Điều phối / Tài liệu', 'P1', 'done',
      'Có skill dùng chung, cấu hình Antigravity, graph code-only và truy vấn được backend cùng hai sketch ESP32.', {
        revision: 1, updated: today,
        scope: 'Đã cấu hình và kiểm tra trên nhánh graphify-integration; chưa merge master',
        branch: 'khoa-sky/graphify-integration (base team/integration-stage5 08af154)',
        milestones: { code: true, testedBranch: true, integrated: false, accepted: false },
        evidence: [{ label: 'Hướng dẫn', href: '../GRAPHIFY.md' }, { label: 'Kết quả tạo graph', href: 'evidence/graphify-2026-12-04.json' }, { label: 'Graph JSON', href: '../../graphify-out/graph.json' }],
        testLevel: 'verified',
        testResult: 'Graphify 0.9.126 quét 151 file mã, 1223 node và 2473 cạnh; explain MqttWorkerService trả về vị trí và quan hệ mã.',
        limits: 'Graph code-only bỏ qua Markdown; cần tạo lại sau khi đổi nhánh hoặc sửa mã. Không thay thế kiểm thử ứng dụng.'
      }),
    task('OPS-004', 'Chuẩn bị broker MQTT TLS trên cùng VPS', 'DevOps / Reviewer', 'P0', 'doing',
      'Broker có TLS 8883, tài khoản và ACL riêng cho ESP32/backend; Compose và probe cho phép/từ chối đạt.', {
        revision: 3, updated: '2026-12-08', branch: 'khoa-sky/stage6-integration-20261207',
        scope: 'Commit broker 1bea091 đã gộp nhánh tích hợp; Compose config đạt, TLS/ACL còn cần tái kiểm chứng',
        dependencies: ['FW-001'], evidence: [{ label: 'Cấu hình broker', href: '../../deploy/compose.yml' }],
        testLevel: 'reported', testResult: 'Agent báo Compose build/config và 8/8 probe TLS/ACL đạt; điều phối chưa tái kiểm chứng.',
        limits: 'Chưa review hoặc triển khai VPS; không có mạch để thử TLS thật.'
      }),
    task('WEB-002', 'Kiểm tra Web qua HTTPS/WSS và xác thực', 'TV3 / Antigravity', 'P1', 'doing',
      'Test/build Web đạt và có kiểm tra URL, login, realtime/reconnect với API hoặc mô phỏng; ghi giới hạn chưa có mạch.', {
        revision: 4, updated: '2026-12-08', branch: 'khoa-sky/stage6-integration-20261207',
        scope: 'Commit Web 33d2214 đã gộp nhánh tích hợp; npm test 24/24 và build đạt trên bản gộp',
        dependencies: ['WEB-001'], evidence: [{ label: 'Phân công phiên hiện tại', href: 'WORK_SESSION_2026-12-07.md' }],
        testLevel: 'verified', testResult: 'Điều phối chạy npm test 24/24 và Vite build đạt trên nhánh tích hợp; browser mock 16/16 là báo cáo nhánh, chưa chạy lại.',
        limits: 'Mock HTTPS cục bộ; chưa chạy với backend/VPS thật hoặc điện thoại.'
      }),
    task('MOB-004', 'Kiểm tra Mobile với backend HTTPS và checklist 4G', 'TV4 / OpenCode free', 'P1', 'doing',
      'Test/export Expo đạt, URL/login/reconnect được rà soát và có checklist thử điện thoại trên 4G.', {
        revision: 3, updated: '2026-12-08', branch: 'khoa-sky/stage6-integration-20261207',
        scope: 'Mobile auth/CSV và bản vá dependency đã gộp nhánh tích hợp; npm test 27/27 đạt',
        dependencies: ['MOB-001'], evidence: [{ label: 'Phân công phiên hiện tại', href: 'WORK_SESSION_2026-12-07.md' }],
        testLevel: 'verified', testResult: 'Điều phối chạy npm test 27/27 trên nhánh tích hợp; audit production còn 3 moderate, 0 critical.',
        limits: 'Expo export sau bản vá dependency chưa chạy lại trên nhánh tích hợp; chưa có thử điện thoại 4G hoặc ESP32 thật.'
      })
  ];

  root.PROGRESS_DATA = {
    schemaVersion: 1,
    revision: '2026-12-11.5',
    updatedAt: "2026-12-11T13:34:00+07:00",
    today: '2026-12-11',
    note: 'VPS HTTPS chạy Web/API/PostgreSQL/MQTT; ESP32 COM7 đã nạp TLS và gửi dữ liệu thật, đủ 5 loại lệnh có telemetry phản hồi. APK Android tải qua HTTPS và máy ảo đăng nhập SignalR đạt. Chưa nghiệm thu điện thoại thật qua 4G hoặc mọi tình huống cảm biến; Stage 6 chưa vào master.',
    components: [
      { name: '1. Firmware ESP32', code: 'TLS/CA/tài khoản đã nạp lên COM7', tests: 'Build/upload/hash, MQTT:OK, telemetry và 5 lệnh phản hồi', integrated: 'Đã gộp Stage 6; chưa vào master', accepted: 'Chưa thử hết cảm biến, mất Wi-Fi và quan sát cơ cấu' },
      { name: '2. Backend & DB', code: 'PostgreSQL, JWT, MQTT TLS trên VPS', tests: 'Smoke 23/23; backup/restore verify; dữ liệu ESP32 thật', integrated: 'Đã gộp Stage 6; chưa vào master', accepted: 'Chưa thử 4G trên điện thoại thật' },
      { name: '3. Web React', code: 'Web chạy HTTPS công khai', tests: 'HTTPS 200 và WSS 101; build đạt', integrated: 'Đã gộp Stage 6; chưa vào master', accepted: 'Chưa thao tác Web qua 4G trên máy thật' },
      { name: '4. Mobile Android', code: 'APK độc lập tải được qua HTTPS', tests: '29/29, Gradle, máy ảo login/SignalR/ESP32 Online', integrated: 'Đã gộp Stage 6; chưa vào master', accepted: 'Chưa cài và điều khiển qua 4G trên Android thật; iOS hoãn' },
      { name: '5. Docker & Cấu hình', code: 'Caddy/API/PG/MQTT trên VPS', tests: '4 container healthy, TLS/ACL, 23/23 smoke', integrated: 'Đã gộp Stage 6; chưa vào master', accepted: 'Đang chạy thử trên Internet; chưa diễn tập khôi phục live' }
    ],
    tasks,
    days: [
      {
        date: '2026-11-28',
        title: 'Khảo sát khung dự án ban đầu',
        note: 'Ghi nhận lại mốc kiểm tra tĩnh ban đầu của 4 phân hệ.',
        taskIds: ['BASE-001']
      },
      {
        date: '2026-12-02',
        title: 'Rà soát các nhánh & lập bảng theo dõi tiến độ',
        note: 'Kiểm tra trạng thái 6 worktree, lưu checklist phần cứng và dựng trang theo dõi đầu tiên.',
        taskIds: ['TRACK-001', 'BASE-001', 'DOC-001', 'INT-000', 'TRACK-002', 'TRACK-003']
      },
      {
        date: '2026-12-03',
        title: 'Tinh gọn tài liệu & giao diện trang tiến độ',
        note: 'Rút gọn README/STATUS dễ đọc, viết lại câu chữ súc tích và thiết kế lại trang theo dõi trực quan hơn.',
        taskIds: ['TRACK-001', 'TRACK-002']
      },
      {
        date: '2026-12-04',
        title: 'Chốt các đầu ra riêng trước khi tích hợp',
        note: 'Giữ kết quả10/10 mốc tích hợp cũ; Graphify và thử ESP32 qua COM7/MQTT. Cảnh báo lửa liên tục; chưa nghiệm thu.',
        taskIds: ['INT-000', 'DB-002', 'OPS-001', 'API-005', 'WEB-001', 'MOB-001', 'DOC-004', 'INT-001', 'INT-002', 'DOC-002', 'TRACK-004', 'FW-002']
      },
      {
        date: '2026-12-05',
        title: 'Chuẩn bị triển khai và nghiệm thu giai đoạn 6',
        note: 'Auth, MQTT TLS, cấu hình HTTPS và kiểm tra LAN từng phần. Không tick mốc chưa có VPS/broker/4G và log toàn luồng.',
        taskIds: ['FW-002', 'API-002', 'API-003', 'FW-001', 'OPS-002', 'E2E-001', 'E2E-002']
      },
      {
        date: '2026-12-07',
        title: 'Chuẩn bị bản tích hợp Internet khi chưa có mạch thật',
        note: 'Bốn worktree OpenCode free đang làm; chưa tick kết quả trước review/test. VPS/DuckDNS do người dùng chuẩn bị, SSH key đang chờ thêm.',
        taskIds: ['OPS-004', 'OPS-003', 'WEB-002', 'MOB-004', 'OPS-002', 'E2E-002']
      },
      {
        date: '2026-12-08',
        title: 'Hoàn thiện phần mềm Stage6 khi chưa có mạch',
        note: 'Web/DB đã có commit nhánh, Mobile và Firmware do model free tiếp tục; reviewer free rà soát trước khi điều phối tích hợp. Chưa tick nghiệm thu.',
        taskIds: ['WEB-002', 'OPS-003', 'OPS-004', 'MOB-004', 'FW-001', 'OPS-002']
      },
      {
        date: '2026-12-11',
        title: 'Tích hợp Stage6 và triển khai thử lên VPS',
        note: 'Đã triển khai VPS, nạp firmware TLS, kiểm 5 lệnh và build APK độc lập; còn điện thoại Android thật qua 4G, cảm biến/tự phục hồi và review master.',
        taskIds: ['FW-001', 'FW-002', 'OPS-003', 'OPS-004', 'OPS-002', 'WEB-002', 'MOB-004', 'MOB-003', 'E2E-001', 'E2E-002']
      }
    ],
    blockers: [
      { id: 'B-06', priority: 'P0', title: 'Chưa thử điện thoại Android thật qua 4G', owner: 'Chủ dự án / QA', tasks: ['MOB-003','OPS-002','E2E-002'], detail: 'APK và máy ảo đã đạt; cần cài APK trên Android thật, tắt Wi-Fi, đăng nhập tài khoản operator, điều khiển và quan sát ESP32.' },
      { id: 'B-03', priority: 'P0', title: 'Chưa nghiệm thu kịch bản cảm biến, phục hồi và merge master', owner: 'Firmware / QA / Reviewer', tasks: ['FW-002','E2E-001','E2E-002','INT-003'], detail: 'Đã kiểm đủ 5 loại lệnh qua VPS nhưng chưa kích thích mưa/PIR/đất khô/lửa, ngắt Wi-Fi, quan sát cơ cấu bằng mắt và review merge master.' }
    ],
    nextActions: [
      'Cài APK trên Android thật; tắt Wi-Fi và thử đăng nhập, SignalR, điều khiển qua 4G; đối chiếu Web 4G.',
      'Kích thích cảm biến mưa/PIR/đất khô, thử ngắt Wi-Fi và phục hồi; quay video servo/bơm/còi nếu cần nghiệm thu.',
      'Review bản Stage 6, kiểm thử hồi quy, cập nhật minh chứng rồi quyết định merge master.',
      'Theo dõi cron backup đầu tiên và tạo quy trình ký APK phát hành nếu cần phân phối rộng.'
    ],
    journal: [
      {
        at: '2026-11-28T00:00:00+07:00',
        title: 'Báo cáo tĩnh cũ được giữ làm lịch sử',
        result: 'Tài liệu CURRENT_PROJECT_STATUS ghi khảo sát tĩnh, không build/nạp mạch/test thiết bị. Các tỷ lệ cũ không được dùng làm tỷ lệ nghiệm thu hiện tại.',
        taskIds: ['BASE-001'],
        snapshot: 'Lúc báo cáo: có mô tả bốn phân hệ; không có bằng chứng nghiệm thu toàn luồng.',
        evidence: [{ label: 'Báo cáo cũ đã gộp; dấu vết tài liệu', href: 'evidence/documentation-cleanup-2026-12-04.json' }]
      },
      {
        at: '2026-12-02T23:40:00+07:00',
        title: 'Chụp hiện trạng Git và các worktree',
        result: 'Master local/remote 5bd1209. PostgreSQL/Web/Mobile/server/Compose có đầu ra chưa commit; không merge trong nhiệm vụ này.',
        taskIds: ['TRACK-001', 'INT-000'],
        snapshot: 'DB và Mobile được agent báo có test đạt; chưa xác minh độc lập. Compose được báo lỗi bind cổng 5432; server chưa có test pass.',
        evidence: [audit]
      },
      {
        at: '2026-12-02T23:43:00+07:00',
        title: 'Đối chiếu checklist firmware',
        result: 'Đã lưu snapshot và SHA256 nguồn. Tài liệu tách kiểm tra tĩnh khỏi runtime; mọi thử mạch còn chưa chạy.',
        taskIds: ['DOC-001'],
        snapshot: 'DOC-001 đạt tiêu chí tài liệu trên worktree; FW-002 chưa đạt nghiệm thu.',
        evidence: [{ label: 'Checklist snapshot', href: 'evidence/firmware-checklist-snapshot.md' }]
      },
      {
        at: '2026-12-02T23:57:00+07:00',
        title: 'Trang theo dõi và quy tắc cập nhật đã được kiểm tra',
        result: '10/10 test logic đạt. Mở trực tiếp file, tick đồng bộ, reload, revision mới và reset đã được thử trên trang thật. Chỉ sửa tài liệu/trang theo dõi.',
        taskIds: ['TRACK-002', 'TRACK-003'],
        snapshot: '6/31 đầu việc đạt tiêu chí nguồn; 6/6 việc tài liệu/điều phối ngày 02/12 đạt. Mốc nghiệm thu toàn luồng vẫn 0; không có tích hợp ứng dụng mới.',
        evidence: [{ label: 'Kiểm chứng trang', href: 'evidence/tracker-verification.md' }, { label: 'Log browser', href: 'evidence/browser-checks-2026-12-02.json' }]
      },
      {
        at: '2026-12-03T00:10:00+07:00',
        title: 'Tinh gọn tài liệu và giao diện trang theo dõi tiến độ',
        result: 'Rút gọn README.md và STATUS.md, chuyển VERIFICATION.md vào evidence/, biên tập lại câu chữ dễ tiếp cận và bố cục lại trang index.html gọn thoáng theo tab.',
        taskIds: ['TRACK-001', 'TRACK-002'],
        snapshot: 'Giữ nguyên cấu trúc dữ liệu 31 đầu việc (6 việc hoàn thành, 0 việc nghiệm thu toàn luồng) và pass bộ test kiểm chứng.',
        evidence: [{ label: 'Hướng dẫn ngắn', href: 'README.md' }, { label: 'Kết quả kiểm tra trang', href: 'evidence/tracker-verification.md' }]
      },
      {
        at: '2026-12-04T17:14:00+07:00',
        title: 'Đối chiếu lại Git và đầu ra các worktree',
        result: 'Master remote và sáu worktree vẫn ở 5bd1209. Các nâng cấp vẫn chưa commit/tích hợp. Đã thấy mã và test ở các worktree; không có log TRX mới trong tìm kiếm nguồn ngoài bin/obj.',
        taskIds: ['INT-000'],
        snapshot: 'Giữ nguyên 6/31 task đạt tiêu chí nguồn, 0 nghiệm thu toàn luồng. Báo cáo DB 12/12 và Mobile 18/18 vẫn là reported; chưa chạy lại test hoặc xác nhận hệ thống đang chạy.',
        evidence: [{ label: 'Git snapshot 04/12', href: 'evidence/audit-2026-12-04.json' }]
      },
      {
        at: '2026-12-04T17:20:00+07:00',
        title: 'Lập kế hoạch sáu việc hôm nay và chia quyền hai laptop',
        result: 'A1 DB; A2 cấu hình local và regression server tuần tự; B1 Web; B2 Mobile. Cần bàn giao cả thay đổi chưa commit/file mới trước khi B bắt đầu; một nhánh một người ghi.',
        taskIds: ['INT-000', 'DB-002', 'OPS-001', 'API-005', 'WEB-001', 'MOB-001'],
        snapshot: '6/31 việc nguồn đạt tiêu chí; todo 04/12 có 6 việc, 1 việc rà soát đã đạt, 5 việc kỹ thuật chưa được tick. Chưa chuyển mã, tạo worktree/agent, commit, merge hoặc deploy.',
        evidence: [{ label: 'Kế hoạch cũ đã hủy; phương án hiện tại', href: '../TEAM_WORKFLOW_AND_GIT_RULES.md' }]
      },
      {
        at: "2026-12-04T17:45:24+07:00",
        title: 'Máy A hoàn tất kiểm chứng DB/Compose/server; chuẩn bị bàn giao máy B',
        result: 'OpenCode Flint free kiểm tra DB; HY4 free sửa Compose và chạy38/38 server tests. Điều phối xác minh độc lập12/12 DB16,38/38 regression ghép mã và restart probe0/0; giữ volume và dữ liệu cũ. Hai patch Web/Mobile đủ9/12file áp dụng đúng base.',
        taskIds: ['DB-001','DB-002','API-005','OPS-001','WEB-001','MOB-001'],
        snapshot: '10/31 task nguồn đạt; todo04/12 đạt4/6 (INT-000,DB-002,API-005,OPS-001). Các thay đổi ứng dụng chưa commit/tích hợp master;0 nghiệm thu toàn luồng. B chưa bắt đầu trong lượt này.',
        evidence: [{ label: 'Kết quả máy A', href: 'DAY_RESULT_2026-12-04.md' }, { label: 'Gói cũ đã xóa theo yêu cầu; phương án mới', href: '../TEAM_WORKFLOW_AND_GIT_RULES.md' }]
      },
      {
        at: "2026-12-04T17:58:26+07:00",
        title: 'Hủy máy B, dọn gói chuyển máy và tiếp tục Web/Mobile trên máy A',
        result: 'Theo yêu cầu mới: bỏ kế hoạch hai laptop, xóa ZIP/prompt/manifest/patch chuyển máy; giữ code/worktree và mọi minh chứng. Khởi chạy OpenCode HY4 Flash Free cho WEB-001 và MiMo V2.6 Flash Free cho MOB-001 trong hai worktree hiện có.',
        taskIds: ['INT-000','WEB-001','MOB-001'],
        snapshot: 'Giữ10/31 task nguồn đạt, todo04/12 đạt4/6. WEB-001/MOB-001 vẫn đang làm; không coi khởi chạy agent là test đạt. Chưa commit/merge/deploy/nghiệm thu toàn luồng.',
        evidence: [{ label: 'Phương án một máy và phạm vi dọn', href: '../TEAM_WORKFLOW_AND_GIT_RULES.md' }]
      },
      {
        at: "2026-12-04T18:06:29+07:00",
        title: 'Chốt Web/Mobile và sáu mốc của kế hoạch hôm nay',
        result: 'HY4 free sửa URL base/query/hash Web;15/15 test và build đạt. MiMo free xuất Android/iOS exit0;18/18 Mobile helpers đạt. Điều phối chạy lại tests/build trên snapshot, so53file nguồn và kiểm tra hai bundle Hermes thực. Giới hạn30/50chart được kiểm tra tĩnh, chưa đo FPS.',
        taskIds: ['WEB-001','MOB-001'],
        snapshot: '12/31 task nguồn đạt; todo04/12 đủ6/6. Không tương đương chất lượng/nghiệm thu sản phẩm. Chưa commit/tích hợp master;0 nghiệm thu toàn luồng; export chưa phải APK/IPA.',
        evidence: [{ label: 'Báo cáo chốt ngày', href: 'DAY_RESULT_2026-12-04.md' }, { label: 'Đối chiếu', href: 'evidence/clients-2026-12-04/verification.json' }]
      },
      {
        at: "2026-12-04T18:18:19+07:00",
        title: 'Soạn bàn giao Mobile cho máy khác theo yêu cầu mới',
        result: 'Giữ12/31 và kết quả6/6 mốc cũ. Viết prompt nhận đúng mã chưa commit, tạo worktree local mới, kiểm thử thiết bị theo MOB-004 và cập nhật index local kèm đề xuất hợp nhất. Chuẩn bị patch có file mới, manifest và snapshot quy tắc/tiến độ; không commit hoặc khởi chạy máy khác.',
        taskIds: ['DOC-002'],
        snapshot: 'Chỉ chuẩn bị bàn giao; MOB-004 chưa bắt đầu/chưa thêm vào task nguồn máy gốc. Bảng chung vẫn do điều phối gốc giữ;0 nghiệm thu toàn luồng.',
        evidence: [{ label: 'Bàn giao đã hủy; phương án hiện tại', href: '../TEAM_WORKFLOW_AND_GIT_RULES.md' }]
      },
      {
        at: "2026-12-04T18:23:13+07:00",
        title: 'Hủy bàn giao máy khác và dọn bản sao chuyển máy',
        result: 'Theo yêu cầu mới nhất, xóa prompt Mobile và toàn bộ gói handoff mới (ZIP, patch, manifest, các bản sao context). Giữ nguyên tài liệu tiến độ gốc, code/worktree và mọi log kiểm thử. Tiếp tục dự án trên máy hiện tại.',
        taskIds: ['DOC-002'],
        snapshot: 'Giữ12/31 task đạt,6/6 mốc ngày04/12 và0 nghiệm thu toàn luồng. Không tạo công việc MOB-004, không chuyển mã, tạo nhánh/agent máy khác hoặc commit/push/merge.',
        evidence: [{ label: 'Phân công hiện tại', href: '../TEAM_WORKFLOW_AND_GIT_RULES.md' }]
      },
      {
        at: "2026-12-04T18:32:53+07:00",
        title: 'Gọn tài liệu và chuẩn bị quy trình thành viên nhận worktree/nhánh',
        result: 'Gộp6MD trùng/lạc hậu; giữ16FR trong SYSTEM_SPECIFICATION, gộp kiểm chứng máy A vào báo cáo ngày. Viết lại README và quy trình nhóm với chủ sở hữu, seed chưa push, nhánh mới và cập nhật tiến độ. Không xóa log, skill, code hay worktree.',
        taskIds: ['DOC-004','DOC-002','INT-000'],
        snapshot: 'Thêm đầu việc tài liệu DOC-004:13/32 task nguồn và7/7 mốc ngày, gồm6mốc kỹ thuật đã chốt. Chất lượng/nghiệm thu sản phẩm không đổi;0 nghiệm thu toàn luồng; chưa commit/push/merge hoặc tạo nhánh mới.',
        evidence: [{ label: 'Dấu vết dọn tài liệu', href: 'evidence/documentation-cleanup-2026-12-04.json' }, { label: 'Quy trình team', href: '../TEAM_WORKFLOW_AND_GIT_RULES.md' }]
      },
      {
        at: "2026-12-04T18:48:40+07:00",
        title: 'Kiểm tra commit đã merge và điều kiện bàn giao công việc tiếp theo',
        result: 'Fetch origin;4feat đã có trong master5bd1209. Sáu plan-* không có commit riêng nhưng có dirty files.81fingerprint nguồn khớp kết quả test cũ;46đường dẫn thay đổi app không trùng giữa plan. test/full-project d51b88e chưa merge và mô phỏng có11xung đột Web.',
        taskIds: ['INT-000','INT-001'],
        snapshot: 'Giữ13/32 task đạt; thêm INT-001 đang review vào ngày nên7/8 mốc. Không commit/push/merge thật, chưa chạy runtime chung,0 nghiệm thu toàn luồng. Chưa có SHA seed mới để giao máy khác.',
        evidence: [{ label: 'Audit merge', href: 'evidence/merge-readiness-2026-12-04.json' }]
      },
      {
        at: "2026-12-04T19:13:13+07:00",
        title: 'Người dùng duyệt: chốt commit, merge và kiểm thử nhánh tích hợp để bàn giao',
        result: 'Tạo checkout/nhánh integration từ master5bd1209;7snapshot nguồn được commit riêng trên handoff/* và merge --no-ff. Fresh install/build và38API/12PG/15Web/18Mobile đạt; Android/iOS export đạt. API thật+PG25assertion, restart thêm5assertion đạt; MQTTloopback, không mạch thật.',
        taskIds: ['INT-001','INT-002','DOC-002'],
        snapshot: '16/33 task đạt,10/10 mốc ngày04/12. INT-001 được tách rõ tích hợp, INT-003 mới giữ bước merge master chưa làm. Không tick Master hoặc accepted cho phần mới;0 nghiệm thu toàn luồng. Source worktree và chữ test người dùng được giữ.',
        evidence: [{ label: 'Checks tích hợp', href: 'evidence/integration-2026-12-04/summary.json' }, { label: 'Commit nguồn', href: 'evidence/integration-2026-12-04/source-commits.json' }]
      },
      {
        at: '2026-12-04T23:20:00+07:00',
        title: 'Cài Graphify và tạo graph mã nguồn dùng chung cho agent',
        result: 'Cài Graphify0.9.126; cấu hình skill dùng chung, quy tắc Antigravity và ánh xạ firmware .ino sang C++. Tạo graph code-only từ Stage5 08af154; 151 file,1223 node,2473 cạnh; truy vấn MqttWorkerService trả đúng nguồn/quan hệ.',
        taskIds: ['TRACK-004'],
        snapshot: '17/34 task nguồn đạt,11/11 mốc ngày04/12 theo dữ liệu tracker nhánh công cụ. Graph không chứng minh runtime; master và nghiệm thu toàn luồng chưa đạt.',
        evidence: [{ label: 'Hướng dẫn', href: '../GRAPHIFY.md' }, { label: 'Kết quả', href: 'evidence/graphify-2026-12-04.json' }]
      },
      {
        at: '2026-12-04T23:49:00+07:00',
        title: 'Mở COM7 và đọc log ESP32 trên mạch thật',
        result: 'Windows nhận CH340 COM7; mở 115200 trong 15 giây, thu 41 dòng. ESP32 boot, phát hiện LCD 0x27/DHT20 0x38, Serial báo Wi-Fi OK/MQTT OK và cảm biến đổi trạng thái.',
        taskIds: ['FW-002'],
        snapshot: 'FW-002 đang làm; chỉ đạt kiểm tra Serial sơ bộ. Chưa thử lệnh, tự động hóa, mất Wi-Fi hoặc Backend/Web/Mobile; không tick nghiệm thu.',
        evidence: [{ label: 'Log chọn lọc và giới hạn', href: 'evidence/com7-serial-2026-12-04.md' }]
      },
      {
        at: '2026-12-04T23:55:00+07:00',
        title: 'Đọc telemetry MQTT khi Arduino IDE giữ COM7',
        result: 'Subscribe broker nhận 13 gói/14 giây: fireAlert=true liên tục, flame chủ yếu 0, rain=true, servoAngle=165, pumpOn=false; backend chưa chạy.',
        taskIds: ['FW-002'],
        snapshot: 'FW-002 vẫn đang làm. Chưa chứng minh thiết bị vật lý hoặc nghiệm thu E2E; ưu tiên xử lý cảm biến lửa và xác nhận mưa trước khi thử cơ cấu chấp hành.',
        evidence: [{ label: 'Ma trận quan sát và giới hạn', href: 'evidence/iot-hardware-observation-2026-12-04.md' }]
      },
      {
        at: '2026-12-05T00:01:00+07:00',
        title: 'Khoanh vùng tín hiệu lửa về 0',
        result: '11 gói MQTT: flame 865→0, fireAlert=true 1/11; không cố định 0 mọi phiên. MKE-S04 là analog 0–3.3V và ví dụ nhà sản xuất dùng GPIO34; firmware checkout cũng analogRead(34).',
        taskIds: ['FW-002'],
        snapshot: 'FW-002 đang làm; nguyên nhân cuối cùng chưa xác định, chưa tick nghiệm thu. Chờ phép thử che mắt cảm biến và đo SIG/GND/đấu dây.',
        evidence: [{ label: 'Chẩn đoán và phép phân biệt', href: 'evidence/flame-diagnosis-2026-12-05.md' }]
      },
      {
        at: '2026-12-05T00:06:00+07:00',
        title: 'Kiểm tra lại tín hiệu lửa đã về bình thường',
        result: 'COM7 bị Arduino IDE giữ; MQTT chỉ đọc 8 gói trong 9 giây, tất cả flame=4095, fireAlert=false, rain=false.',
        taskIds: ['FW-002'],
        snapshot: 'FW-002 đang làm; bình thường ở mẫu ngắn không chứng minh lỗi cũ đã hết. Chưa có log Arduino trực tiếp hoặc nghiệm thu phần cứng.',
        evidence: [{ label: 'Quan sát lúc 00:06 và giới hạn', href: 'evidence/flame-diagnosis-2026-12-05.md' }]
      },
      {
        at: '2026-12-05T00:09:00+07:00',
        title: 'Serial COM7 tái hiện báo cháy khi Lua tụt về 0',
        result: 'COM7 đọc 41 dòng bình thường trong 20 giây; phiên tiếp 82 dòng/40 giây, 78 dòng Lua=0 và 76 dòng [BAO CHAY!]. Không có boot lại/MQTT reconnect, bơm OFF.',
        taskIds: ['FW-002'],
        snapshot: 'FW-002 vẫn đang làm và chưa nghiệm thu. Lỗi đã tái hiện ở đầu vào vật lý; chưa phân biệt cảm biến, dây/nguồn hoặc nguồn IR ngoài.',
        evidence: [{ label: 'Log chọn lọc COM7 và chẩn đoán', href: 'evidence/flame-diagnosis-2026-12-05.md' }]
      },
      {
        at: '2026-12-05T00:16:00+07:00',
        title: 'Thử lệnh điều khiển trên bo ESP32 thật',
        result: 'MQTT/COM7: LIGHT OFF/ON, PIR_LOCK LOCK/UNLOCK, SERVO IN/OUT/AUTO đổi trạng thái; PUMP START bị chặn khi fireAlert=true; PIR vật lý đổi trạng thái. Rain vẫn false trong 31 gói.',
        taskIds: ['FW-002'],
        snapshot: 'FW-002 đang làm, chưa nghiệm thu. Chưa xác nhận đèn/servo/còi bằng mắt tai, bơm chạy thật, kích mưa, nút, offline hoặc E2E.',
        evidence: [{ label: 'Ma trận thử trực tiếp và giới hạn', href: 'evidence/iot-live-test-2026-12-05.md' }]
      },
      {
        at: '2026-12-05T01:20:00+07:00',
        title: 'Chuẩn bị giai đoạn 6 và thử xác thực/TLS tại máy',
        result: 'Trên stage6: sửa 202/503 lệnh MQTT; thêm JWT operator/viewer, đăng nhập Web/Mobile, MQTT TLS/CA, cấu hình Compose/Caddy. LAN thật xác nhận telemetry và LIGHT OFF/ON qua backend/PG; auth local 401/403/429/200/503; Postman 13request/27assertion đạt với PG tạm; backend bắt tay TLS8883; firmware/Web/Mobile và hai Docker image build đạt.',
        taskIds: ['API-002','API-003','FW-001','FW-002','OPS-002','E2E-001','E2E-002'],
        snapshot: '17/34 task nguồn đạt, 0/7 mốc ngày05/12 đạt đủ tiêu chí. Không có VPS/domain/broker riêng; chưa merge master, chưa HTTPS/WSS/4G hoặc nghiệm thu toàn luồng. Người dùng báo phần cứng đã ổn nhưng thiếu log mới.',
        evidence: [{ label: 'Báo cáo và giới hạn kiểm chứng', href: 'evidence/stage6-preparation-2026-12-05.md' }, { label: 'Hướng dẫn triển khai', href: '../../deploy/README.md' }]
      },
      {
        at: '2026-12-07T23:05:00+07:00',
        title: 'Tạo nhánh tích hợp và giao bốn việc OpenCode miễn phí',
        result: 'Nhánh tích hợp bắt đầu từ Stage6 99722d8; broker, DB, Web và Mobile ở bốn worktree độc lập. Người dùng cho phép deploy thử sau review và chọn broker cùng VPS; chờ SSH key.',
        taskIds: ['OPS-004','OPS-003','WEB-002','MOB-004','OPS-002','E2E-002'],
        snapshot: 'Chỉ có phân công và khởi động agent. Chưa có commit mới, kết quả test mới, deploy, điện thoại 4G hoặc phần cứng ở đây; không tick mốc kỹ thuật.',
        evidence: [{ label: 'Phân công và cổng kiểm tra', href: 'WORK_SESSION_2026-12-07.md' }]
      },
      {
        at: '2026-12-08T00:07:00+07:00',
        title: 'Antigravity tiếp quản công việc Web và DB còn tồn',
        result: 'OpenCode Web hết quota khi có thay đổi chưa commit; OpenCode DB bàn giao, không có thay đổi mã. Antigravity đã nhận việc trên stage6-web và stage6-db với phạm vi file riêng.',
        taskIds: ['WEB-002', 'OPS-003'],
        snapshot: 'Cả hai việc vẫn đang làm; chưa có commit/review đạt hoặc test tích hợp. Không tick thêm mốc.',
        evidence: [{ label: 'Ghi chú phân công trước đó', href: 'WORK_SESSION_2026-12-07.md' }]
      },
      {
        at: '2026-12-08T21:45:00+07:00',
        title: 'Giao ba việc model free để hoàn tất phần mềm khi chưa có mạch',
        result: 'Nemotron 3.5 Lightning Free tiếp quản Mobile, DeepSeek V4.1 Flash Free kiểm tra Firmware và Iceman Free review độc lập Web/DB/Broker. Web 33d2214, DB 0e15abc và broker 1bea091 có commit nhánh; Mobile còn thay đổi dở.',
        taskIds: ['MOB-004', 'FW-001', 'WEB-002', 'OPS-003', 'OPS-004'],
        snapshot: 'Chưa tích hợp các nhánh vào stage6-integration, chưa deploy VPS hoặc thử mạch. Các kết quả agent báo vẫn ở mức reported; không tick mốc nghiệm thu.',
        evidence: [{ label: 'Nhánh tích hợp và kế hoạch', href: 'WORK_SESSION_2026-12-07.md' }]
      },
      {
        at: '2026-12-08T22:13:00+07:00',
        title: 'Gộp bốn nhánh phần mềm và chuẩn bị VPS',
        result: 'Đã gộp broker 1bea091, DB 0e15abc, Web 33d2214, Mobile 0c3df68 và bản vá dependency dbbd469 vào nhánh tích hợp. Test trên bản gộp: backend 40/40, Web 24/24 + build, Mobile 27/27; Compose config đạt. Docker 29.10.1/Compose 5.8.1 chạy trên VPS, DNS trỏ đúng IP.',
        taskIds: ['OPS-002', 'OPS-003', 'OPS-004', 'WEB-002', 'MOB-004'],
        snapshot: 'Mã đã có trên nhánh tích hợp để review, chưa vào master. Chưa triển khai stack, TLS/ACL public, 4G hoặc mạch thật; không tick nghiệm thu.',
        evidence: [{ label: 'Review độc lập', href: 'evidence/stage6-readonly-review-2026-12-08.md' }]
      },
      {
        at: '2026-12-11T10:28:00+07:00',
        title: 'Kiểm tra VPS và chốt việc ưu tiên trong ngày',
        result: 'SSH khóa vào VPS 103.211.207.219 đạt; DuckDNS trỏ đúng IP. Docker 29.10.1/Compose 5.8.1 có sẵn, docker ps trống, ss chỉ thấy SSH lắng nghe. Deploy-hardening 968546c và firmware-ready 5052bd1 chưa gộp vào nhánh tích hợp a38260a.',
        taskIds: ['OPS-002', 'OPS-004', 'FW-001', 'E2E-002'],
        snapshot: 'VPS truy cập được nhưng chưa có ứng dụng công khai. Chưa xác nhận Web/Mobile 4G, broker TLS hoặc nghiệm thu servo; không tick thêm mốc.',
        evidence: [{ label: 'Kiểm tra VPS 11/12 và giới hạn', href: 'evidence/vps-check-2026-12-11.md' }]
      },
      {
        at: '2026-12-11T11:50:00+07:00',
        title: 'VPS, ESP32 TLS và APK Android chạy thử trên Internet',
        result: 'VPS smoke 23/23; ESP32 COM7 nạp TLS và ghi dữ liệu vào PostgreSQL; đủ 5 loại lệnh có telemetry phản hồi; APK Android độc lập tải HTTPS và máy ảo login/SignalR đạt.',
        taskIds: ['FW-001', 'FW-002', 'OPS-002', 'OPS-003', 'MOB-003', 'E2E-002'],
        snapshot: 'Tại thời điểm báo cáo: chưa thử điện thoại thật qua 4G, chưa quan sát cơ cấu bằng mắt hoặc thử mất Wi-Fi/cảm biến tự động; Stage 6 chưa vào master.',
        evidence: [{ label: 'Bằng chứng Stage 6 chạy thật', href: 'evidence/stage6-live-2026-12-11.md' }]
      },
      {
        at: '2026-12-11T12:05:00+07:00',
        title: 'Chuẩn bị đổi mật khẩu operator qua console VPS',
        result: 'Thêm script nhập kín và kiểm tra mật khẩu 12+ ký tự, chờ API healthy, phục hồi .env nếu khởi động thất bại; đã kiểm tra bash -n trên VPS.',
        taskIds: ['OPS-002'],
        snapshot: 'Mật khẩu chưa đổi; chủ VPS cần tự nhập qua console. Nghiệm thu 4G và toàn luồng vẫn mở.',
        evidence: [{ label: 'Script đổi mật khẩu', href: '../../deploy/scripts/change-operator-password.sh' }]
      },
      {
        at: '2026-12-11T13:25:00+07:00',
        title: 'Tinh gọn giao diện Web & Mobile đồng bộ 4 ảnh thật',
        result: 'Thay 4 hình SVG thô bằng 4 ảnh chụp thật miễn phí từ Unsplash, dọn chữ kỹ thuật (IOxx/ADC/MQTT IP), sửa đè chữ đồng hồ độ ẩm đất và cắt chữ danh sách thiết bị. Web build đạt, Web test 24/24, Mobile test 29/29.',
        taskIds: ['WEB-001', 'MOB-001'],
        snapshot: 'Đã đồng bộ lên master và origin/master; chờ rebuild bản Web trên VPS và build lại APK Android nếu muốn cập nhật ảnh mới lên file cài điện thoại.',
        evidence: [{ label: 'Thẻ điều khiển Web', href: '../../3-frontend-react/src/components/DeviceControlPanels.jsx' }, { label: 'Thẻ điều khiển Mobile', href: '../../4-mobile-react-native/src/components/DeviceControlPanels.js' }]
      },
      {
        at: '2026-12-11T13:34:00+07:00',
        title: 'Đổi thương hiệu sang Sora Home & gắn logo Tabler Icons (MIT)',
        result: 'Đổi toàn bộ thương hiệu sang Sora Home trên Web và Mobile, gắn logo vector mở home-eco.svg (Tabler Icons, MIT) cho favicon/Sidebar, thống nhất tiếng Việt cho nút điều khiển. Web build đạt, Web test 24/24, Mobile test 29/29.',
        taskIds: ['WEB-001', 'MOB-001'],
        snapshot: 'Đã đồng bộ lên master và origin/master; sẵn sàng để team pull về làm tiếp hoặc deploy lên VPS.',
        evidence: [{ label: 'Logo Sora Home (MIT)', href: '../../3-frontend-react/public/favicon.svg' }, { label: 'Component SoraLogo', href: '../../3-frontend-react/src/components/SoraLogo.jsx' }]
      }
    ]
  };
})(typeof window !== 'undefined' ? window : globalThis);

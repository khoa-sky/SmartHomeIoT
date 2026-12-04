/* Nguồn dữ liệu tiến độ chính thức của nhóm.
 * Khi sửa nội dung/trạng thái/minh chứng của task, giữ nguyên id và tăng revision thêm 1. */
(function (root) {
  'use strict';
  const today = '2026-12-04';
  const audit = { label: 'Snapshot Git & worktrees', href: 'evidence/audit-2026-12-02.json' };
  const branch = name => 'khoa-sky/' + name + ' (chưa commit)';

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
        revision: 4, updated: today,
        scope: 'Đã kiểm thử mã nhánh; chưa tích hợp', branch: branch('plan-postgresql'),
        milestones: { ...coded, testedBranch: true },
        evidence: [{ label: 'Kết quả máy A và giới hạn', href: 'DAY_RESULT_2026-12-04.md' }, { label: 'TRX PostgreSQL16', href: 'evidence/machine-a-combined-2026-12-04/postgres16.trx' }],
        testLevel: 'verified',
        testResult: '12/12 repository tests PostgreSQL16 đạt; 38/38 controller regression compile cùng mã PostgreSQL đạt trong snapshot tạm; restart probe 0/0.',
        limits: 'Chưa merge master; controller tests dùng JSON constructor tương thích, chưa thử HTTP với PostgreSQL/MQTT thật hoặc nhập dữ liệu cũ.'
      }),

    task('DB-002', 'Chạy lại & lưu log kiểm thử PostgreSQL độc lập', 'Backend / QA — máy A', 'P0', 'done',
      'Lưu lại lệnh chạy, kết quả pass cho migration, chống trùng ID và giữ dữ liệu sau khi restart.', {
        revision: 4, updated: today,
        scope: 'Đã xác minh trên snapshot mã nhánh; chưa tích hợp', dependencies: ['DB-001'], branch: branch('plan-postgresql'),
        milestones: { ...coded, testedBranch: true },
        evidence: [{ label: 'Log test DB16', href: 'evidence/machine-a-combined-2026-12-04/postgres16-raw.log' }, { label: 'Log restart tiến trình/container', href: 'evidence/machine-a-combined-2026-12-04/postgres16-restart-raw.log' }, { label: 'Fingerprint và đối chiếu', href: 'evidence/machine-a-combined-2026-12-04/verification.json' }],
        testLevel: 'verified',
        testResult: 'Điều phối chạy độc lập 12/12 tests qua127.0.0.1:5433; probe-write/restart/probe-read tiến trình mới đạt0/0. Có TRX, raw log, exit code và SHA256.',
        limits: 'Chỉ guarded test DB smarthome_repository_tests; không dữ liệu thật, không API host hay MQTT/ESP32 runtime.'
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
        scope: 'Đã sửa trên nhánh riêng',
        branch: branch('plan-postgresql'),
        milestones: coded,
        evidence: [
          audit,
          { label: 'Code hiện tại trên master', href: '../../2-backend-csharp/SmartHome.Api/Data/SmartHomeRepository.cs' },
          { label: 'Báo cáo sửa lỗi', href: 'evidence/postgresql-reported-results.md' }
        ],
        testLevel: 'reported',
        testResult: 'Nhánh DB báo đã sửa lỗi sinh ID; trên master vẫn còn logic cũ.',
        limits: 'Cần kiểm tra thêm bước chuyển dữ liệu cũ và gộp nhánh.'
      }),

    task('API-002', 'Phân biệt trạng thái "Đã gửi lệnh" và "Mạch đã nhận"', 'Backend + Firmware', 'P0', 'todo',
      'Giao diện hiện rõ Đang gửi / Đã xác nhận / Quá hạn; mất kết nối MQTT không được báo thành công giả.', {
        evidence: [{ label: 'MqttWorkerService hiện tại', href: '../../2-backend-csharp/SmartHome.Api/Services/MqttWorkerService.cs' }]
      }),

    task('API-003', 'Bổ sung đăng nhập & phân quyền cho API / SignalR', 'Backend / Security', 'P0', 'todo',
      'Chặn truy cập trái phép vào REST API và SignalR Hub; xử lý khi token hết hạn.'
    ),

    task('API-004', 'Đồng bộ tính năng tìm kiếm & xóa nhật ký với giao diện', 'Backend + Web + Mobile', 'P1', 'todo',
      'Thống nhất API lọc từ khóa, phân trang và reset nhật ký khớp giữa Backend, Web và Mobile.', {
        evidence: [{ label: 'AnalyticsController hiện tại', href: '../../2-backend-csharp/SmartHome.Api/Controllers/AnalyticsController.cs' }]
      }),

    task('API-005', 'Viết & chạy bộ test kiểm tra API điều khiển / thống kê', 'Backend QA (plan-server) — máy A', 'P0', 'done',
      'Bộ test kiểm tra ràng buộc 5 lệnh và API thống kê chạy pass hoàn toàn (mock MQTT, không bắn lệnh thật).', {
        revision: 3, updated: today,
        scope: 'Đã kiểm thử nhánh và snapshot ghép backend; chưa tích hợp', branch: branch('plan-server'),
        milestones: { ...coded, testedBranch: true },
        evidence: [{ label: 'Kết quả và phạm vi unit tests', href: 'evidence/machine-a-server-2026-12-04/result.md' }, { label: 'TRX server', href: 'evidence/machine-a-server-2026-12-04/results.trx' }, { label: 'TRX ghép mã PostgreSQL', href: 'evidence/machine-a-combined-2026-12-04/combined.trx' }],
        testLevel: 'verified',
        testResult: '38/38 passed, 0 failed/skipped, exit0 trên plan-server và khi compile cùng mã PostgreSQL trong snapshot riêng.',
        limits: 'Unit/controller với fake/disconnected MQTT và JSON repository constructor; không chứng minh request HTTP/SignalR/MQTT thật. Chưa merge master.'
      }),

    task('WEB-001', 'Đồng bộ URL kết nối (HTTP/HTTPS) & chống lặp log trên Web', 'TV3 — Web (plan-web)', 'P0', 'done',
      'REST, SignalR và tải CSV dùng chung cấu hình URL; không bị nhân đôi dòng nhật ký; build đạt.', {
        revision: 5, updated: today,
        scope: 'Đã kiểm thử mã nhánh và đối chiếu snapshot; chưa tích hợp',
        branch: branch('plan-web'),
        milestones: { ...coded, testedBranch: true },
        evidence: [{ label: 'Kết quả ngày và giới hạn', href: 'DAY_RESULT_2026-12-04.md' }, { label: 'Đối chiếu nguồn, test và bundle', href: 'evidence/clients-2026-12-04/verification.json' }],
        testLevel: 'verified',
        testResult: 'HY4 Flash Free: 15/15 test đạt; production build đạt; sửa query/hash và scheme-only trong URL base. Điều phối chạy lại helper tests trên snapshot khớp mã.',
        limits: 'Chưa tích hợp master, chưa thử HTTP/SignalR/MQTT/ESP32 hoặc điện thoại thật. Build dùng dependency hiện có; chưa kiểm chứng fresh install/CI.'
      }),

    task('MOB-001', 'Đồng bộ URL kết nối, chống lặp log & giới hạn biểu đồ Mobile', 'TV4 — Mobile (plan-mobile)', 'P0', 'done',
      'Hỗ trợ cả IP LAN và HTTPS; nhật ký không trùng; biểu đồ cắt tối đa 30/50 điểm; xuất bundle Android/iOS đạt. Độ mượt trên thiết bị kiểm tra riêng khi nghiệm thu.', {
        revision: 5, updated: today,
        scope: 'Đã kiểm thử mã nhánh và đối chiếu snapshot; chưa tích hợp',
        branch: branch('plan-mobile'),
        milestones: { ...coded, testedBranch: true },
        evidence: [{ label: 'Kết quả ngày và giới hạn', href: 'DAY_RESULT_2026-12-04.md' }, { label: 'Đối chiếu nguồn, test và bundle', href: 'evidence/clients-2026-12-04/verification.json' }],
        testLevel: 'verified',
        testResult: 'MiMo V2.6 Flash Free: 18/18 test đạt; Expo export Android/iOS exit0; có bundle Hermes và hash artifact. Điều phối chạy lại helper tests trên snapshot khớp mã.',
        limits: 'Chưa tích hợp master, chưa thử HTTP/SignalR/MQTT/ESP32 hoặc điện thoại thật. 30/50 điểm xác minh tĩnh; chưa đo độ mượt/FPS. Export không phải APK/IPA.'
      }),

    task('MOB-002', 'Lưu cấu hình máy chủ & phiên đăng nhập trên Mobile', 'TV4 — Mobile', 'P1', 'todo',
      'Tự nhớ địa chỉ IP/URL, giao diện sáng/tối và token đăng nhập sau khi tắt mở lại ứng dụng.', {
        dependencies: ['API-003', 'MOB-001']
      }),

    task('MOB-003', 'Đóng gói file cài đặt Android (APK) & bản thử nghiệm iOS', 'TV4 — Mobile', 'P1', 'todo',
      'Xuất bản cài chạy độc lập trên điện thoại không cần bật máy tính chạy Metro kèm hướng dẫn cài.', {
        dependencies: ['MOB-001', 'OPS-002']
      }),

    task('FW-001', 'Bảo mật kết nối MQTT & kiểm tra gói tin trên ESP32', 'TV2 — Firmware + Backend', 'P0', 'todo',
      'Cấu hình xác thực tài khoản/TLS cho Broker, tránh người lạ gửi lệnh điều khiển; giữ đúng chuẩn 15 trường/5 lệnh.'
    ),

    task('FW-002', 'Test thực tế các kịch bản tự động & mất Wi-Fi trên mạch thật', 'TV2 — Firmware', 'P0', 'blocked',
      'Cắm mạch test đủ: báo cháy ngắt bơm, đất khô tự tưới/khóa bơm sau 5 lần, mưa thu giàn phơi, nút bấm khi rớt Wi-Fi.', {
        scope: 'Đã có checklist, chờ mạch thật',
        dependencies: ['DOC-001'],
        evidence: [{ label: 'Checklist kiểm thử mạch', href: 'evidence/firmware-checklist-snapshot.md' }],
        limits: 'Cần nạp code có cấu hình Wi-Fi thật lên bo Vietduino ESP32 và quay video/chụp log Serial.'
      }),

    task('OPS-001', 'Chạy ổn định PostgreSQL bằng Docker Compose ở máy local', 'Vận hành (plan-deployment) — máy A', 'P0', 'done',
      'Lệnh docker compose up lên xanh (healthy), không đụng cổng DB có sẵn trên máy và khớp cấu hình với Backend.', {
        revision: 3, updated: today,
        scope: 'Đã chạy Compose và .NET storage qua5433; chưa tích hợp', branch: branch('plan-deployment'),
        milestones: { ...coded, testedBranch: true },
        evidence: [{ label: 'Log Compose và health/persistence', href: 'evidence/machine-a-compose-2026-12-04/raw-commands.log' }, { label: 'Runbook và giới hạn', href: 'evidence/machine-a-compose-2026-12-04/RUNBOOK.md' }, { label: 'Test .NET qua Compose16', href: 'evidence/machine-a-combined-2026-12-04/postgres16-raw.log' }],
        testLevel: 'verified',
        testResult: 'PostgreSQL16 healthy; port5433, DB/user smarthome đồng bộ;12/12 .NET tests và restart probe đạt trên DB test riêng. Down không-v giữ volume; DB Windows5432 không đổi.',
        limits: 'Container Compose đã dừng sau test, volume giữ lại; chưa chạy backend HTTP với DBsmarthome. Runbook có revision PowerShell sau runtime, phân biệt rõ lịch sử.'
      }),

    task('OPS-002', 'Đưa Backend lên server công khai có HTTPS & WebSocket', 'Nhóm trưởng / Vận hành', 'P0', 'blocked',
      'Triển khai server có tên miền HTTPS, chạy ổn định SignalR thời gian thực để điện thoại dùng 4G điều khiển được.', {
        dependencies: ['API-003', 'FW-001', 'INT-002'],
        limits: 'Chờ hoàn tất bảo mật API/MQTT và gộp xong các nhánh tính năng.'
      }),

    task('OPS-003', 'Thiết lập sao lưu & thử khôi phục dữ liệu Database', 'Vận hành / Data', 'P0', 'todo',
      'Có script sao lưu DB định kỳ và thử khôi phục thành công sang một DB trống để đảm bảo không mất dữ liệu.', {
        dependencies: ['DB-002']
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

    task('INT-001', 'Review & gộp lần lượt các nhánh tính năng vào master', 'Nhóm trưởng + Các thành viên', 'P0', 'doing',
      'Kiểm tra diff và log test của từng thành viên, giải quyết xung đột và merge sạch vào nhánh chính.', {
        revision: 3, updated: today,
        scope: 'Đã rà soát commit/fingerprint; chưa chốt commit hoặc tạo nhánh tích hợp',
        branch: 'khoa-sky/gorgonian (review), plan-* (nguồn chưa commit)',
        testLevel: 'static',
        testResult: 'Remote master5bd1209;4feat có ancestry.46đường dẫn thay đổi app trong plan không trùng nhau;chưa mô phỏng merge commit plan vì chưa có commit. Old test d51b88e xung đột11file.',
        dependencies: ['DB-002', 'API-005', 'WEB-001', 'MOB-001', 'OPS-001'],
        evidence: [audit, { label: 'Kiểm tra merge và fingerprint', href: 'evidence/merge-readiness-2026-12-04.json' }, { label: 'Thứ tự tích hợp/bàn giao', href: '../TEAM_WORKFLOW_AND_GIT_RULES.md' }],
        limits: 'Test riêng đã có; còn review/chốt commit đúng file, tích hợp nhánh riêng và chạy chung. Chưa commit/push/merge hoặc bàn giao SHA mới; không tự merge test/full-project.'
      }),

    task('INT-002', 'Chạy build & kiểm thử tổng thể sau khi gộp nhánh', 'Nhóm trưởng / QA', 'P0', 'blocked',
      'Build lại toàn bộ Backend, Web, Mobile và chạy lại toàn bộ test trên nhánh tích hợp không phát sinh lỗi.', {
        dependencies: ['INT-001']
      }),

    task('E2E-001', 'Nghiệm thu chạy thật toàn luồng trong mạng Wi-Fi LAN', 'Cả nhóm', 'P0', 'blocked',
      'Mạch ESP32 gửi cảm biến lên Web/Mobile mỗi giây, bấm điều khiển 2 chiều và báo cháy hoạt động mượt, có video/log.', {
        dependencies: ['INT-002', 'FW-002']
      }),

    task('E2E-002', 'Nghiệm thu điều khiển khác mạng (4G) & tự phục hồi khi sự cố', 'Cả nhóm', 'P0', 'blocked',
      'Điện thoại bật 4G điều khiển được mạch ở nhà; thử tắt bật lại server/Wi-Fi hệ thống tự kết nối lại an toàn.', {
        dependencies: ['OPS-002', 'OPS-003', 'E2E-001']
      }),

    task('DOC-001', 'Soạn bảng checklist kiểm thử phần cứng & firmware ESP32', 'TV2 — Firmware / Điều phối', 'P1', 'done',
      'Có danh sách kiểm tra chi tiết cho đủ 15 thông số, 5 lệnh điều khiển và các tình huống an toàn trên mạch.', {
        scope: 'Đã hoàn thành tài liệu',
        branch: branch('plan-firmware'),
        milestones: coded,
        evidence: [{ label: 'Bản chụp checklist firmware', href: 'evidence/firmware-checklist-snapshot.md' }],
        testLevel: 'static',
        testResult: 'Đã có tài liệu checklist rõ ràng từng bước để đem ra thử mạch.',
        limits: 'Mới xong phần tài liệu hướng dẫn, chờ cắm mạch tích kết quả ở việc FW-002.'
      }),

    task('DOC-002', 'Cập nhật hướng dẫn cài đặt & chạy dự án thống nhất', 'Nhóm trưởng + Cả nhóm', 'P1', 'doing',
      'Hướng dẫn chạy Backend, DB, Web, Mobile khớp đúng cổng, tên DB và cách xử lý lỗi thường gặp.', {
        revision: 5, updated: today,
        scope: 'Đã gom hướng dẫn và quy trình nhóm; còn xác minh chạy chung sau tích hợp',
        milestones: coded,
        evidence: [{ label: 'Phân công trên máy hiện tại', href: '../TEAM_WORKFLOW_AND_GIT_RULES.md' }, audit, { label: 'Bản nháp hướng dẫn DB', href: 'evidence/postgresql-reported-results.md' }],
        limits: 'Hướng dẫn phân biệt master JSON và các worktree PostgreSQL; cần checkout tích hợp và kiểm tra chạy chung để chốt toàn bộ tiêu chí DOC-002.'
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
      })
  ];

  root.PROGRESS_DATA = {
    schemaVersion: 1,
    revision: '2026-12-04.9',
    updatedAt: "2026-12-04T18:48:40+07:00",
    today,
    note: 'Đợt kỹ thuật6/6 giữ nguyên lịch sử. Thêm DOC-004 đã đạt về dọn tài liệu/quy trình nhóm: tổng13/32 task. Bổ sung review INT-001 vào ngày04/12:7/8 mốc đạt, INT-001 đang làm. Master vẫn5bd1209; chưa tích hợp hay nghiệm thu toàn luồng.',
    components: [
      { name: '1. Firmware ESP32', code: 'Đã có 2 sketch', tests: 'Đã có checklist, chờ mạch', integrated: 'Đã có bản nền', accepted: 'Chờ test mạch thật' },
      { name: '2. Backend & DB', code: 'JSON (master) · PostgreSQL (nhánh)', tests: '12/12 DB và38/38 server đạt; có log/TRX', integrated: 'Bản PostgreSQL chưa gộp', accepted: 'Chờ chạy toàn luồng' },
      { name: '3. Web React', code: 'Đang nâng cấp HTTPS & dedup', tests: '15/15 tests và production build đạt', integrated: 'Bản nâng cấp chưa gộp', accepted: 'Chờ test chung với mạch' },
      { name: '4. Mobile Expo', code: 'Đang nâng cấp URL & dedup', tests: '18/18 helpers; export Android/iOS đạt', integrated: 'Bản nâng cấp chưa gộp', accepted: 'Chờ cài thử trên điện thoại' },
      { name: '5. Docker & Cấu hình', code: 'Đã có Compose & hướng dẫn', tests: 'Healthy5433, .NET storage/restart đạt', integrated: 'Chưa gộp vào master', accepted: 'Chưa thử HTTP/toàn luồng' }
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
        note: 'Giữ6/6 đợt kỹ thuật và DOC-004 đạt; bổ sung review INT-001, hiện7/8 mốc ngày. Chưa merge hoặc nghiệm thu toàn luồng.',
        taskIds: ['INT-000', 'DB-002', 'OPS-001', 'API-005', 'WEB-001', 'MOB-001', 'DOC-004', 'INT-001']
      }
    ],
    blockers: [
      { id: 'B-02', priority: 'P0', title: 'Mã các worktree đã kiểm thử nhưng chưa review/tích hợp', owner: 'Điều phối / Chủ nhánh', tasks: ['INT-001','INT-002'], detail: '81fingerprint khớp nguồn đã test nhưng phần plan chưa commit/push. Merge HEAD hiện không mang dirty files; cần chốt commit và thử tích hợp riêng. test/full-project còn1commit cũ, mô phỏng xung đột11file.' },
      { id: 'B-03', priority: 'P0', title: 'Chưa nghiệm thu ESP32 và điện thoại thật', owner: 'Firmware + Cả nhóm', tasks: ['FW-002','E2E-001','E2E-002'], detail: 'Chưa chứng minh HTTP với PostgreSQL, MQTT/SignalR, thiết bị và khác mạng hoạt động toàn luồng; unit test không thay nghiệm thu.' }
    ],
    nextActions: [
      'Chốt các commit đúng phạm vi từ worktree đã kiểm thử; giữ nguyên AnalyticsCard test của người dùng; chuẩn bị nhánh tích hợp riêng.',
      'Tích hợp DB/server/Compose rồi Web/Mobile/docs vào nhánh riêng; chạy checks chung và công bố SHA bàn giao sau review.',
      'Chạy HTTP/PostgreSQL/SignalR/MQTT trong môi trường test riêng rồi thử mạch và điện thoại thật.',
      'Hoàn tất chuyển dữ liệu cũ, bảo mật, backup/restore trước khi đưa backend lên Internet.'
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
      }
    ]
  };
})(typeof window !== 'undefined' ? window : globalThis);

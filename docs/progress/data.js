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

  const plan111 = { label: 'Danh mục V111', href: '../TEAM_WORKFLOW_AND_GIT_RULES.md#lo-trinh' };
  const baseline111 = { label: 'Đường cơ sở và kiểm thử v1.1.1', href: '../TEAM_WORKFLOW_AND_GIT_RULES.md#doi-chieu' };
  const recovery111 = { label: 'Ghép nối có thời hạn', href: 'evidence/V111-002-20261225.md' };
  const wifiGuide = { label: 'Hiện trạng và hướng dẫn Wi-Fi', href: '../SYSTEM_SPECIFICATION.md#wifi' };
  const usb130 = { label: 'COM5 · firmware 1.3.0', href: 'evidence/SORA-130-COM5.md' };
  const team143 = {label: 'Bàn giao 1.4.3', href: '../../TINH_HINH_DU_AN.md'};
  const word143 = {label: 'Đối chiếu Word 1.4.3', href: 'evidence/DOC-003-word.md'};
  const photos143 = {label: 'Báo cáo Word và bộ ảnh', href: 'evidence/DOC-003-photos.md'};
  const review143 = { label: 'Rà soát trước báo cáo 1.4.3', href: 'evidence/SORA-143-review.md' };
  const family140 = { label: 'Thành viên và cài đặt 1.4.0', href: 'evidence/SORA-140-family.md' };
  const family130 = { label: 'Web chính 1.3.0 · VPS', href: 'evidence/SORA-130-family.md' };
  const reviewAll130 = { label: 'Kiểm tra Web và logic báo cáo đèn', href: 'evidence/SORA-130-full-review.md' };
  const reportUx130 = { label: 'Rà soát ngôn ngữ báo cáo', href: 'evidence/SORA-130-report-ux.md' };
  const preview130 = { label: '1.3.0 Preview · VPS, PWA và mô phỏng', href: 'evidence/SORA-130-preview.md' };
  const plan130 = { label: 'Kế hoạch Sora Home 1.3.0', href: '../PLAN_SORA_HOME_1.3.0.md' };
  const webScope = { label: 'Phạm vi Web trên điện thoại', href: '../memory/DECISIONS.md' };
  const web121 = { label: 'Web 1.2.1 và kiểm tra VPS', href: 'evidence/V111-008-web121.md' };
  const reviewRound = { label: 'Đánh giá Web 1.2.0 trên Edge', href: 'evidence/V111-008-web-review.md' };
  const family15 = { label: 'Web và Android 1.2.0 mã 15', href: 'evidence/V111-008-v15.md' };
  const ux120 = { label: 'Đánh giá giao diện 1.1.10', href: 'evidence/ui-120/REVIEW.md' };
  const copy120 = { label: 'So sánh 5 tình huống', href: 'evidence/ui-120/compare.html' };
  const gallery120 = { label: '139 ảnh giao diện Web và Android', href: 'evidence/ui-120/index.html' };
  const galleryScope = { label: 'Phạm vi chụp và giới hạn', href: 'evidence/ui-120/README.md' };
  const wifi120 = { label: 'Phát hành thử Wi-Fi 1.1.10 và kiểm thử', href: 'evidence/NET-001-v120.md' };
  const wifi119 = { label: 'Giao diện Wi-Fi 1.1.9, ảnh và kiểm thử', href: 'evidence/NET-001-v119.md' };
  const wifi118 = { label: 'Web, APK 12 và firmware LCD 1.1.8', href: 'evidence/NET-001-v118.md' };
  const wifiReview = [{ label: 'Chẩn đoán BLE, SoftAP và Logcat', href: '../SYSTEM_SPECIFICATION.md#chan-doan' }, { label: 'Kiểm tra khi có bo', href: '../SYSTEM_SPECIFICATION.md#thu-mach' }];
  const wifi115 = { label: 'APK 1.1.5, 1.1.6 và quét Wi-Fi trên COM6', href: 'evidence/NET-001-v115.md' };
  const discovery25 = { label: 'Quét BLE, COM6 và đề xuất chọn mạng', href: 'evidence/NET-001-discovery-20261225.md' };
  const fire7 = { label: 'Cảnh báo khi mất mạng · Web và Android 1.1.3', href: 'evidence/NET-001-fire-20261225.md' };
  const pilotWifi = { label: 'COM6, VPS, APK và thử ghép nối', href: 'evidence/NET-001-remote-20261225.md' };
  const handoff111 = { label: 'Quy trình bàn giao', href: '../TEAM_WORKFLOW_AND_GIT_RULES.md#ban-giao' };
  const memoryEvidence = { label: 'Quét nền và kiểm thử bàn giao', href: 'evidence/MEM-001-20261226.md' };
  const tasks = [
    task('MEM-001', 'Bàn giao ngữ cảnh khi đổi phiên', 'Điều phối', 'P1', 'done',
      'Ghi mốc theo agent, quét độc lập khi phiên dừng và xác minh lịch Windows.', {
        revision: 2, updated: '2026-12-26', branch: 'master cục bộ 30b691f',
        scope: 'Quy tắc Codex, Antigravity và lịch 5 phút trên máy PC.',
        evidence: [memoryEvidence, { label: 'Cách tiếp quản', href: '../memory/README.md' }],
        milestones: { code: true, testedBranch: true, integrated: false, accepted: false },
        testLevel: 'verified', testResult: 'Python 5/5, lượt tự chạy 10:03 đọc 21 worktree, 0 lỗi.',
        limits: 'Cần máy hoạt động và tài khoản Windows đăng nhập. Chưa thử gián đoạn quota thật, chưa đồng bộ checkout khác.'
      }),
    task('DOC-007', 'Bàn giao phiên làm việc v1.1.1', 'Điều phối', 'P1', 'done',
      'Ghi đúng worktree, minh chứng, tác vụ đang chạy và việc cần tiếp tục.', {
        revision: 6, updated: '2026-12-26', scope: 'Tài liệu bàn giao', branch: 'master cục bộ', evidence: [handoff111],
        limits: 'Cập nhật theo từng mốc. Không xác nhận nghiệm thu tính năng.'
      }),
    task('DOC-006', 'Lập kế hoạch Sora Home v1.1.1', 'Điều phối', 'P0', 'done',
      'Ánh xạ 12 vấn đề thành công việc, phụ thuộc, tiêu chí và lịch thử.', {
        revision: 2, updated: '2026-12-26', scope: 'Tài liệu đề xuất', branch: 'master cục bộ trên 30b691f',
        milestones: coded, evidence: [plan111], limits: 'Chỉ hoàn tất tài liệu. Chưa triển khai hoặc nghiệm thu sản phẩm.'
      }),
    task('V111-001', 'v1.1.1 · Chốt hợp đồng và bản đối chứng', 'Điều phối / QA', 'P0', 'doing',
      'Chốt hợp đồng, bộ thử, bản đối chứng v1.1.0 và đường khôi phục.', {
        revision: 3, updated: '2026-12-26', scope: 'Đợt A · Bộ mẫu và phụ lục v2', branch: 'master cục bộ', evidence: [plan111,baseline111,{label:'Phụ lục v2',href:'../v111/README.md'}],
        testResult: 'Node 24.22.3 đạt 3/3 kiểm tra cấu trúc mẫu.', testLevel: 'verified', limits: 'Chờ kiểm tra liên thông bốn nền tảng và phục hồi trên bo dự phòng.'
      }),
    task('V111-002', 'v1.1.1 · Ghép nối không RESET và quản lý RAM', 'Firmware / Mobile', 'P0', 'doing',
      'Tìm đúng bo không reset, đo RAM khi chuyển BLE và TLS, thử bền 24 giờ.', {
        revision: 4, updated: '2026-12-26', scope: 'Đợt A · Cứu hộ và yêu cầu BLE có thời hạn', dependencies: ['V111-001'], evidence: [plan111,recovery111,pilotWifi],
        branch: 'feat/esp32-wifi-mqtt-v111 + feat/mobile-react-native-v111', testLevel: 'verified', testResult: 'C++ chạy qua WebAssembly đạt 100 chu kỳ mô phỏng. Mobile đạt 76/76. AVD pairtest chọn đúng bo trong hai thiết bị giả lập.', limits: 'Chưa thử RAM, Security 2, mạng LAN và 24 giờ trên bo. Firmware thử đang dựng riêng.'
      }),
    task('V111-003', 'v1.1.1 · Đổi Wi-Fi và phục hồi mạng', 'Firmware / API / App', 'P0', 'todo',
      'Đổi mạng, sai mật khẩu và mất nguồn đều phục hồi được, giữ cấu hình cũ đến khi xác minh.', {
        revision: 2, updated: '2026-12-26', scope: 'Đợt A · Đề xuất, chưa triển khai', dependencies: ['V111-001', 'V111-002'], evidence: [plan111]
      }),
    task('V111-004', 'v1.1.1 · Trạng thái và xác nhận lệnh', 'API / Web / App', 'P0', 'doing',
      'Hiển thị dữ liệu cũ, lệnh chờ, hết hạn và phản hồi thực tế trên cả hai giao diện.', {
        revision: 4, updated: '2026-12-26', scope: 'Đợt A · Web, Mobile và nhật ký PIR', dependencies: ['V111-001'], evidence: [plan111,baseline111],
        branch: 'feat/frontend-web-react-v111 + feat/backend-csharp-v111 + feat/mobile-react-native-v111', testLevel: 'verified', testResult: 'Web 49/49 và Vite build, Mobile 73/73, API 49/49 với PostgreSQL 18 cục bộ.', limits: 'Chờ kiểm tra trình duyệt, AVD, thiết bị thật và truy vấn lệnh theo ID. Chưa tích hợp.'
      }),
    task('V111-005', 'v1.1.1 · Điều khiển LAN và tự động hóa khi mất mạng', 'Firmware / API / App', 'P0', 'todo',
      'Mất Internet vẫn điều khiển có quyền trong LAN và không phát lại lệnh khi nối lại.', {
        revision: 2, updated: '2026-12-26', scope: 'Đợt A · Đề xuất, chưa triển khai', dependencies: ['V111-001', 'V111-004', 'V111-006'], evidence: [plan111]
      }),
    task('V111-006', 'v1.1.1 · Định danh thiết bị và cô lập từng nhà', 'API / Firmware', 'P0', 'todo',
      'Cô lập hai nhà trên API, MQTT, SignalR và dữ liệu lịch sử, kiểm tra di trú và quay lui.', {
        revision: 2, updated: '2026-12-26', scope: 'Đợt A · Đề xuất, chưa triển khai', dependencies: ['V111-001'], evidence: [plan111]
      }),
    task('V111-007', 'v1.1.1 · QR, liên kết và chuyển chủ', 'API / Mobile / Vận hành', 'P1', 'todo',
      'Thử QR, tranh chấp nhận thiết bị, mất thẻ và thu hồi chủ cũ khi chuyển nhượng.', {
        revision: 2, updated: '2026-12-26', scope: 'Đợt B · Đề xuất, chưa triển khai', dependencies: ['V111-002', 'V111-006'], evidence: [plan111]
      }),
    task('V111-008', 'v1.1.1 · Hướng dẫn cài đặt và giao diện thống nhất', 'Web / Mobile', 'P1', 'doing',
      'Đạt chỉ tiêu cài lần đầu, ẩn cấu hình máy chủ và đối chiếu giao diện theo từng trạng thái.', {
        revision: 17, updated: '2026-12-28', scope: 'Web 1.4.0 đã có nút cài trên màn hình đăng nhập và QR trong quản lý thành viên. Web và API 1.3.0 đã triển khai VPS gia đình. Playwright 13 kích thước với dữ liệu thử. Đã tách chuyển động khỏi xác nhận đèn.', dependencies: ['V111-003', 'V111-004', 'V111-007'], evidence: [family140,family130,reviewAll130,reportUx130,preview130,web121,reviewRound,family15,ux120,copy120,gallery120,galleryScope,plan111],
        limits: 'Chưa nghiệm thu UX, chưa thử ghép bo thật. B-10 còn mở. Chờ bo và điện thoại thật. Web Push chưa bật ở máy chủ chính.'
      }),
    task('V111-009', 'v1.1.1 · Thành viên, khách và thu hồi quyền', 'API / Web / Mobile', 'P1', 'doing',
      'Kiểm tra ma trận quyền, hết hạn và thu hồi trên các phiên đang mở.', {
        revision: 8, updated: '2026-12-28', scope: '1.4.3 giới hạn đặt lại số lần tưới và xuất Excel/PDF cho Admin. Đã gỡ CSV. Thành viên vẫn thử được còi. 1.4.1 mỗi thiết bị một phiên, giới hạn quyền thành viên và hộp xác nhận. Đã bỏ tài khoản chung và hiển thị thiết bị theo thành viên. Web và API 1.4.3 trên VPS. Đăng ký, duyệt từng tài khoản, khóa và thu hồi. Hai quyền Admin và Thành viên.',
        milestones: { code: true, testedBranch: true, integrated: false, accepted: false },
        testLevel: 'verified', testResult: 'API 58/58, Web 64/64. Playwright Edge hai phiên với PostgreSQL thử.',
        limits: 'Fixed4G có thể tự gỡ khóa bơm qua START. Chờ nghiệm thu điện thoại thật và điều khiển thật. Không triển khai quyền khách theo giờ.', dependencies: ['V111-006', 'V111-007'], evidence: [review143,family140,plan111]
      }),
    task('V111-010', 'v1.1.1 · Cảnh báo tại chỗ và thông báo điện thoại', 'Firmware / API / Web', 'P1', 'doing',
      'Thử cảnh báo ngoại tuyến, thông báo nền, chống trùng và từ chối quyền.', {
        revision: 4, updated: '2026-12-26', scope: 'API, worker và cài đặt Push có trên Preview. Đã thử mất kết nối mô phỏng và HTTP giả. Chưa xác nhận Push thực tế.', dependencies: ['V111-004', 'V111-006', 'V111-009'], evidence: [preview130,webScope,plan111]
      }),
    task('V111-011', 'v1.1.1 · Web cài lên màn hình chính và hỗ trợ iPhone', 'Web / QA', 'P1', 'doing',
      'Thử trên Safari và biểu tượng màn hình chính của iPhone thật, nêu rõ giới hạn BLE.', {
        revision: 5, updated: '2026-12-26', scope: 'Preview HTTPS đã có PWA và trang ngoại tuyến. Đã thử Edge với Service Worker, cần cài thật trên Android và iPhone.', dependencies: ['V111-004', 'V111-006'], evidence: [preview130,plan130,webScope,plan111]
      }),
    task('V111-012', 'v1.1.1 · Ứng dụng iOS, BLE và TestFlight', 'Mobile iOS', 'P2', 'todo',
      'Bản ký TestFlight ghép nối, đổi mạng và nhận cảnh báo trên iPhone thật.', {
        revision: 3, updated: '2026-12-26', scope: 'Ngoài phạm vi Web đã chọn. Dừng kế hoạch ứng dụng iOS riêng, giữ ID lịch sử, chưa nghiệm thu.', dependencies: ['V111-002', 'V111-007', 'V111-008', 'V111-009', 'V111-010'], evidence: [webScope,plan111]
      }),
    task('V111-013', 'v1.1.1 · OTA có chữ ký và khôi phục', 'Firmware / Vận hành', 'P2', 'todo',
      'Từ chối bản sai chữ ký, phục hồi sau mất điện hoặc lỗi khởi động, giữ dữ liệu.', {
        revision: 2, updated: '2026-12-26', scope: 'Đợt C · Đề xuất, chưa triển khai', dependencies: ['V111-001', 'V111-002', 'V111-006'], evidence: [plan111]
      }),
    task('V111-014', 'v1.1.1 · Ký bản phát hành, hỗ trợ và vận hành đội thiết bị', 'Vận hành / QA', 'P2', 'todo',
      'Kiểm tra bản ký, cấp thiết bị, bảo hành, hỗ trợ có đồng ý và phục hồi dữ liệu.', {
        revision: 2, updated: '2026-12-26', scope: 'Đợt C · Đề xuất, chưa triển khai', dependencies: ['V111-006', 'V111-008', 'V111-009', 'V111-013'], evidence: [plan111]
      }),
    task('V111-015', 'v1.1.1 · Nghiệm thu toàn luồng và triển khai có kiểm soát', 'Điều phối / QA', 'P2', 'todo',
      'Đạt hồi quy, X01–X12, thử bền 72 giờ và có quyết định phát hành cùng phương án quay lui.', {
        revision: 2, updated: '2026-12-26', scope: 'Đợt C · Đề xuất, chưa triển khai', dependencies: ['V111-002', 'V111-003', 'V111-004', 'V111-005', 'V111-006', 'V111-007', 'V111-008', 'V111-009', 'V111-010', 'V111-011', 'V111-012', 'V111-013', 'V111-014'], evidence: [plan111]
      }),
    task('NET-001', 'Quản lý Wi-Fi trên Web và Android', 'Codex / Antigravity', 'P1', 'doing',
      'Chốt giao thức, kiểm tra liên thông và nghiệm thu 48 ca theo kế hoạch v1.1.0.', {
        revision: 57, updated: '2026-12-28', branch: 'integration/sora-1.3.0 · ecdce00',
        scope: 'Firmware 1.3.0 và portal đã thử trên máy. Đã kiểm tra Wi-Fi mô phỏng và đèn giả qua VPS. Đã nạp setup-v2 trên COM5. Sau khi rút dây nạp và reset, người dùng thấy MK AP, Serial có dữ liệu. Portal v3 đã ghi đủ 15.734 byte vào socket. Theo yêu cầu mới, bản cố định 6f2c28f9 chỉ dùng điểm phát 4G. Đã xác nhận đúng mạng và MQTT.',
        milestones: { code: true, testedBranch: true, integrated: false, accepted: false },
        evidence: [usb130,preview130,plan130,wifi120,{ label: 'Đặc tả Wi-Fi tối giản', href: '../WIFI_SPEC.md' },wifiGuide,wifi119,wifi118,...wifiReview,wifi115,discovery25,fire7,pilotWifi,{ label: 'Quét BLE và nạp COM6', href: 'evidence/BLE-20261225.md' }, { label: 'Web và Android v1.1.0', href: 'evidence/SORA-110.md' }, { label: 'COM6 và PIR 25/12', href: 'evidence/COM6-20261225.md' }, { label: 'Android API 35 và 48 ca', href: 'evidence/NET-001-AVD-20261225.md' }, { label: 'Kiểm thử và SHA-256', href: 'evidence/NET-001-20261225.md' }, { label: 'Kế hoạch 48 ca', href: '../SYSTEM_SPECIFICATION.md#tc-wifi' }],
        testLevel: 'verified', testResult: 'Preview 1.3.0 Web 59/59, API 55/55, WASM 32/32, Edge portal 8/8, Wi-Fi 14/14. Lịch sử 1.1.10 HTTPS và chữ ký đạt, AVD 13 lên 14, Android 103/103, Web 47/47, Edge 12+8, firmware 53+6+13, image-info hợp lệ. 1.1.9 xác minh HTTPS, chữ ký APK, Mobile 94/94, Web 47/47, Edge 12+8, firmware 53+6+13 và image-info. 1.1.8 đạt Mobile 94/94, Java 15/15, Web 47/47, Edge 22/22, firmware tĩnh 53+6+13, claim mô phỏng 15/15. AVD nâng bản 10 lên 12. HTTPS và 4 dịch vụ VPS đạt. Nguồn Mobile 1.1.7 đạt Node 83/83, APK release cục bộ là 1.1.6. 1.1.6 đạt Node 81/81 và mở cấp quyền camera trên AVD. 1.1.5 đạt Node 79/79, Java 12/12, firmware tĩnh 53+6, AVD nâng từ bản 7 và ESP32 quét 8 rồi 7 mạng qua BLE. Trước đó Web 45/45, Android 74/74. Edge 2 màn hình thử cảnh báo và 11 ca Wi-Fi. AVD thử dữ liệu cũ, mở Wi-Fi, cảnh báo mới và hết cháy. Bản thử đạt firmware tĩnh 53/53, API 44 và bỏ qua 1, mobile 1.1.2 đạt 70/70 và cài đè trên AVD. Bản trước đạt 5/5 ảnh khớp với APK, bản chính chạy trên AVD. AVD QA ngoại tuyến đạt 77 + 26 bước UI Automator, WebView 2/2. Web 41/41, Edge 11/11, trang nội bộ 8/8, Mobile 60/60, MQTT mô phỏng 2/2 và Node bổ sung 4/4.',
        limits: 'Quét danh sách và đổi mạng không áp dụng cho bản cố định. Chờ xác nhận SignalR, điều khiển và phục hồi thực tế, nguồn độc lập và chạy bền.'
      }),
    task('API-006', 'Tích hợp Admin/User với PostgreSQL, Web và Mobile trên VPS', 'Backend / Web / Mobile', 'P0', 'doing',
      'Kiểm tra quyền, phiên, duyệt thiết bị và khôi phục trước khi nghiệm thu toàn bộ AC01–AC12.', {
        revision: 3, updated: '2026-12-26', branch: 'release/v1.0.0 (c4439bd, a66fe09, b1955b8, e63ec15)',
        dependencies: ['DOC-005','WEB-003','MOB-002'], scope: 'Đã kích hoạt Admin/User + duyệt thiết bị trên VPS cho cả Web và APK Android; chờ nghiệm thu 4G thực tế.',
        milestones: { code: true, testedBranch: true, integrated: false, accepted: false },
        evidence: [{label:'Quy trình chuyển và kiểm thử',href:'../TEAM_WORKFLOW_AND_GIT_RULES.md#chuyen-tai-khoan'},{label:'Quy trình phân công',href:'../TEAM_WORKFLOW_AND_GIT_RULES.md#phan-cong'}],
        testLevel: 'verified', testResult: 'Backend 42/42 unit + 43/43 local PG; Web 30/30 + Vite build; Mobile 34/34 + Gradle APK ARM64. VPS /api/system/info trả accountAccess=true, emailRecoveryEnabled=false; POST thiếu X-Sora-Client trả 403, recovery/request trả 501; bảo toàn 14,540+ Readings.',
        limits: 'Dùng khôi phục nội bộ (TOTP + mã dự phòng + mật khẩu tạm Admin), tắt SMTP ngoài. Chờ người dùng nghiệm thu đăng nhập/duyệt thiết bị trên điện thoại Android 4G thật (AC01–AC12).'
      }),
    task('WEB-003', 'Xem thử quản trị tài khoản và duyệt thiết bị trên Web', 'TV3 / Web', 'P1', 'doing',
      'Đối chiếu giao diện và hành vi mẫu với đặc tả v1.0 trước khi nối backend.', {
        revision: 3, updated: '2026-12-26', branch: 'feat/frontend-web-react (30b691f, chưa commit)',
        scope: 'Preview Warm Beige cục bộ, Admin và chủ nhà, duyệt hai tab', dependencies: ['DOC-005'],
        milestones: { code: true, testedBranch: true, integrated: false, accepted: false },
        evidence: [{label:'Đặc tả tài khoản',href:'../MQTT_API_CONTRACT.md#tai-khoan'}],
        testLevel: 'verified', testResult: 'Windows Node 24.22.3, npm test 30/30, npm run build và vite build --config vite.access.config.js đạt. Preview 8-uR7ScB, Chrome 159.0.8154.108 qua Playwright.',
        limits: 'Dữ liệu mô phỏng, chưa nghiệm thu AC01–AC12, chưa triển khai. Không thay đổi API thật.'
      }),
    task('DOC-005', 'Đặc tả Admin, chủ nhà và thiết bị tin cậy', 'Điều phối tài liệu', 'P1', 'done',
      'Ghi rõ quyền dùng chung, quản trị riêng, duyệt thiết bị, khôi phục tài khoản và tiêu chí nghiệm thu Web/Mobile.', {
        revision: 2, updated: '2026-12-26', branch: 'master (nền 30b691f, chưa commit)',
        scope: 'Đã viết đặc tả v1.0', milestones: coded,
        evidence: [{ label: 'Đặc tả tài khoản và thiết bị', href: '../MQTT_API_CONTRACT.md#tai-khoan' }],
        testLevel: 'static', testResult: 'Windows PowerShell, git rev-parse --short HEAD trả 30b691f. Đối chiếu mục 9 của hợp đồng MQTT/API với mô hình mới.',
        limits: 'Không có blocker cho tài liệu. Cần chốt hợp đồng API, email OTP và khôi phục Admin trước khi phát hành. Chưa triển khai hoặc kiểm thử AC01–AC12.'
      }),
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

    task('MOB-002', 'Lưu cấu hình máy chủ & phiên đăng nhập trên Mobile', 'TV4 — Mobile / Antigravity', 'P1', 'doing',
      'Tự nhớ địa chỉ IP/URL, giao diện sáng/tối và token đăng nhập sau khi tắt mở lại ứng dụng.', {
        revision: 3, updated: '2026-12-21', branch: 'release/v1.0.0 (b1955b8)',
        scope: 'Đã tích hợp expo-secure-store lưu URL, theme, deviceToken và tự xoay vòng refreshToken 30 ngày',
        dependencies: ['API-003', 'MOB-001'],
        milestones: { code: true, testedBranch: true, integrated: false, accepted: false },
        evidence: [{ label: 'Mã lưu trữ SecureStore', href: '../../4-mobile-react-native/src/services/securePrefs.js' }, { label: 'Mã phiên Mobile', href: '../../4-mobile-react-native/src/services/mobileAccounts.js' }],
        testLevel: 'verified',
        testResult: 'Node test 34/34 đạt (kiểm khóa Android SecureStore, xoay vòng refreshToken, giữ deviceToken khi đăng xuất, giữ refreshToken khi rớt 4G tạm, xóa khi 401 thu hồi); Hermes bundle + Gradle APK đạt.',
        limits: 'Chờ người dùng đóng/mở lại APK trên điện thoại Android thật để tick mốc nghiệm thu.'
      }),

    task('MOB-003', 'Đóng gói file cài đặt Android (APK); iOS hoãn', 'TV4 — Mobile / Antigravity', 'P1', 'doing',
      'Xuất bản cài chạy độc lập trên điện thoại không cần bật máy tính chạy Metro kèm hướng dẫn cài.', {
        revision: 6, updated: '2026-12-25', dependencies: ['MOB-001', 'MOB-002', 'OPS-002'],
        branch: 'release/v1.0.0 (fe4467c)',
        scope: 'SoraHome-Android.apk (26.5 MB, ARM64) đồng bộ giao diện Đăng nhập Hướng 1 + Admin/User đã cài thử & duyệt thiết bị trên Android thật',
        milestones: { code: true, testedBranch: true, integrated: false, accepted: false },
        evidence: [{label:'WebKit iPhone',href:'evidence/ios-webkit-20261225.txt'}, {label:'Ảnh iPhone 13 mô phỏng',href:'evidence/ios-webkit-390.png'}, { label: 'Tải APK mới trên VPS', href: 'https://smarthome-4ae.duckdns.org/downloads/SoraHome-Android.apk' }],
        testLevel: 'verified', testResult: '34/34 test, Gradle 9.4.1 assembleRelease ARM64 đạt (26,542,272 bytes, SHA-256 572f4859869a36a66efb378cb219a8b81f1d2942a426fe9ebf14b8e67588ee37); PostgreSQL ghi nhận thiết bị Sora Home · Điện thoại Android đã duyệt thành công.',
        limits: 'Chờ thử 4G. Đã xuất JavaScript iOS, chưa có build ký hoặc thử trên iPhone. SoraWifi chỉ hỗ trợ Android.'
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
        revision: 11, updated: '2026-12-25',
        scope: 'Đã theo dõi PIR thật qua COM6. Đã thử firmware TLS và đủ 5 loại lệnh qua Internet; các tình huống tự động và mất Wi-Fi vẫn chờ',
        branch: 'khoa-sky/graphify-integration (theo dõi bằng chứng mạch thật)',
        dependencies: ['DOC-001'],
        evidence: [{ label: 'COM6 và PIR 25/12', href: 'evidence/COM6-20261225.md' }, { label: 'Checklist kiểm thử mạch', href: 'evidence/firmware-checklist-snapshot.md' }, { label: 'Bằng chứng Stage 6 chạy thật', href: 'evidence/stage6-live-2026-12-11.md' }, { label: 'Thử lệnh trực tiếp 05/12', href: 'evidence/iot-live-test-2026-12-05.md' }],
        milestones: { code: true, testedBranch: true, integrated: false, accepted: false },
        testLevel: 'verified',
        testResult: 'COM6 ngày 25/12 có 212 mẫu MQTT OK và 10 lần PIR khớp 10 sự kiện trên VPS. Đợt trước COM7 MQTT:OK; LIGHT, PIR_LOCK, SERVO 165°/15°, PUMP và ALARM_TEST trả telemetry phù hợp qua VPS; lửa 96–101, fireAlert=false.',
        limits: 'Đèn trắng đã bật nên chưa xác nhận PIR bật đèn. Chưa thử mưa, đất khô, lửa, bơm khóa sau 5 lần, mất Wi-Fi; chưa có xác nhận bằng mắt động cơ/bơm/còi.'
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
        revision: 12, updated: '2026-12-21', branch: 'release/v1.0.0 (e63ec15)',
        scope: 'VPS công khai chạy Web/API/PostgreSQL/MQTT với phân quyền Admin/User mới + APK v1.0.0; ESP32 đang gửi dữ liệu thật; chờ điện thoại 4G',
        milestones: { code: true, testedBranch: true, integrated: false, accepted: false },
        evidence: [{ label: 'Bằng chứng Stage 6 chạy thật', href: 'evidence/stage6-live-2026-12-11.md' }, { label: 'Cấu hình và bước triển khai', href: '../../deploy/README.md' }, { label: 'Khởi tạo 2 tài khoản an toàn', href: '../../deploy/scripts/bootstrap-accounts.sh' }],
        testLevel: 'verified', testResult: 'Archive SHA-256 5601801f1ed7...; backup PG 14,536 Readings verify đạt; 4/4 container healthy; /api/system/info trả accountAccess=true; ESP32 đang gửi live telemetry (28.2–28.3°C, hum 70%, soil 52%).',
        dependencies: ['API-003', 'FW-001', 'INT-002'],
        limits: 'Chờ người dùng đăng nhập admin/user và thử điều khiển thực tế từ điện thoại Android trên mạng 4G.'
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

    task('DOC-003', 'Hoàn thiện báo cáo đồ án, slide thuyết trình & video demo', 'Cả nhóm', 'P1', 'doing',
      'Tổng hợp kiến trúc, kết quả chạy thực tế vào báo cáo Word/Slide và quay sẵn video demo dự phòng.', {
        revision: 11, updated: '2026-12-28', scope: 'Word đã bỏ bảng ở bìa, giữ màu 16 bảng nội dung. Đã rà Word 1.4.3 và xuất PDF 49 trang. Đã xuất PowerPoint 13 trang dùng nền và logo gốc từ PDF Canva. Đã nhập thành thiết kế Canva mới và kiểm tra 13 trang. PowerPoint gốc 18 trang. Bản Canva sau khi duyệt có 13 trang, kết thúc bằng lời cảm ơn.', limits: 'Chưa nghiệm thu vật lý và video demo.', evidence: [photos143, word143], dependencies: ['E2E-001']
      }),

    task('HAND-001', 'Đóng gói phiên bản cuối & bàn giao đồ án', 'Nhóm trưởng', 'P1', 'doing',
      'Gắn tag phiên bản chốt trên GitHub, kiểm tra đủ code + tài liệu + hướng dẫn chạy trước buổi bảo vệ.', {
        revision: 4, updated: '2026-12-28', branch: 'integration/sora-1.4.3',
        scope: 'Đã xác minh mã 2c2d521 trên GitHub, nhánh tích hợp 1.4.3.', evidence: [team143],
        testLevel: 'verified', testResult: 'Web 64/64 và build, API 58/58, Fixed4G biên dịch với cấu hình mẫu.',
        limits: 'Chưa gộp master, chưa gắn tag. Còn TC-06, TC-12, kiểm tra thiết bị thật và video.',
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
      'Ba tài liệu chính, liên kết hợp lệ, giữ hợp đồng, ca thử và lịch sử. Bộ nhớ agent nằm riêng.', {
        revision: 2, updated: '2026-12-26',
        scope: 'Gộp 18 tài liệu cấp chính trong docs thành 3 file. Giữ riêng memory, tracker, minh chứng và bộ thử.', branch: 'master cục bộ 30b691f',
        milestones: { ...coded, testedBranch: true }, testLevel: 'verified',
        evidence: [{ label: 'Mục lục', href: '../../README.md' }, { label: 'Hệ thống', href: '../SYSTEM_SPECIFICATION.md' }, { label: 'Hợp đồng', href: '../MQTT_API_CONTRACT.md' }, { label: 'Vận hành', href: '../TEAM_WORKFLOW_AND_GIT_RULES.md' }, { label: 'Đối chiếu 04/12', href: 'evidence/documentation-cleanup-2026-12-04.json' }],
        testResult: 'Windows, Python 3.12 kiểm tra đích liên kết, 48 mã TC và 15 mã V111, đối chiếu bảng và ví dụ gốc. Đã xác minh bản sao trước khi xóa.',
        limits: 'Chỉ chuẩn hóa tài liệu. Chưa commit, merge hoặc nghiệm thu phần cứng.'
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
        revision: 2, updated: '2026-12-26',
        scope: 'Đã cấu hình và kiểm tra trên nhánh graphify-integration; chưa merge master',
        branch: 'khoa-sky/graphify-integration (base team/integration-stage5 08af154)',
        milestones: { code: true, testedBranch: true, integrated: false, accepted: false },
        evidence: [{ label: 'Hướng dẫn', href: '../TEAM_WORKFLOW_AND_GIT_RULES.md#graphify' }, { label: 'Kết quả tạo graph', href: 'evidence/graphify-2026-12-04.json' }, { label: 'Graph JSON', href: '../../graphify-out/graph.json' }],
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
        revision: 6, updated: '2026-12-21', branch: 'feat/frontend-web-react',
        scope: 'Commit Web 33d2214 đã gộp nhánh tích hợp; npm test 24/24 và build đạt trên bản gộp',
        dependencies: ['WEB-001'], evidence: [{ label: 'Phân công phiên hiện tại', href: 'WORK_SESSION_2026-12-07.md' }],
        testLevel: 'verified', testResult: 'Điều phối chạy npm test 24/24 và Vite build đạt trên nhánh tích hợp; browser mock 16/16 là báo cáo nhánh, chưa chạy lại.',
        limits: 'Warm Beige 21/12, Playwright kiểm tra trang đăng nhập HTTPS và Dashboard mô phỏng. Chưa kiểm Dashboard có xác thực, WSS hoặc điện thoại thật.'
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
    revision: '2026-12-26.4',
    updatedAt: "2026-12-26T12:27:48+07:00",
    today: '2026-12-28',
    note: '26/12 · Web và Android 1.1.10 (14) đang phát hành thử. Chưa nạp NET120. Lịch sử 25/12 · Web và Android 1.1.3 (7) đã phân biệt cảnh báo cũ và cho kết nối lại Wi-Fi. COM6 còn lỗi xác thực Wi-Fi, chưa có dữ liệu mới trên VPS. Chưa rõ nguyên nhân tín hiệu lửa từng về 0. Mốc trước đó · VPS HTTPS chạy Web/API/PostgreSQL/MQTT; ESP32 COM7 đã nạp TLS và gửi dữ liệu thật, đủ 5 loại lệnh có telemetry phản hồi. APK Android tải qua HTTPS và máy ảo đăng nhập SignalR đạt. Chưa nghiệm thu điện thoại thật qua 4G hoặc mọi tình huống cảm biến; Master chứa commit triển khai 968546c. Chưa xác minh SHA đang chạy ngày 21/12.',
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
      },
      {
        date: '2026-12-21', title: 'Triển khai đồng bộ Admin/User, Web Warm Beige & APK Android lên VPS',
        note: 'Antigravity và Codex hoàn tất Backend (42/42), Web (30/30), Mobile SecureStore (34/34 + APK 26.5 MB) và kích hoạt 2 tài khoản admin/user trên VPS (4/4 container healthy, ESP32 đang gửi telemetry trực tiếp). Chờ nghiệm thu điện thoại 4G và 6 kịch bản mạch.',
        taskIds: ['OPS-002', 'WEB-002', 'DOC-005', 'WEB-003', 'API-006', 'MOB-002', 'MOB-003']
      },
      {
        date: '2026-12-25', title: 'Thử đổi Wi-Fi trên COM6 và Android',
        note: 'Đã đối chiếu Logcat QA, kiểm tra Web và APK 1.1.9 trên VPS, build NET119 và thử mô phỏng. Cần đo BLE, SoftAP, cảm biến lửa và MQTT trên mạch thật trước và sau nâng cấp.',
        taskIds: ['NET-001','FW-002','MOB-003','DOC-006','V111-001','V111-002','V111-004','DOC-007']
      },
      {
        date: '2026-12-26', title: 'Chuẩn hóa tài liệu, hướng dẫn Wi-Fi và bàn giao phiên',
        note: 'V111-008 Web và API chính 1.3.0 đã lên VPS, kiểm tra HTTPS, PWA và giao diện với fixture. Còn chờ USB và hai điện thoại thật. NET-001 đã bổ sung quản lý Wi-Fi như điện thoại và W1–W7. NET-001 đã bổ sung USB-1 đến USB-5, chờ thử quét Wi-Fi và điều khiển qua VPS trên bo thật. V111-011 đã lưu kế hoạch 1.3.0 và phân công 8 vai trò. NET-001 đã rà thời gian chuyển mạng 1.1.5, chờ xác minh kết nối tại chỗ. V111-011 chọn Web responsive thay React Native. PWA đang thử. V111-008 đã cập nhật menu tự mở trên Web 1.2.1 và xác minh HTTPS. Đã thêm công tắc trượt, nút tròn và giữ thẻ ảnh ngoại tuyến trên Web, phát hành thử Web và Android 1.2.0 mã 15, chờ thử người dùng. NET-001 đã cập nhật Web và APK 14 trên VPS, thử nâng cấp AVD, đối chiếu HTTPS và build NET120. Đã gộp tài liệu thành ba đầu mục, giữ bộ nhớ riêng. Đã kiểm tra lịch lưu ngữ cảnh và đối chiếu VPS, tài liệu hướng dẫn. Chờ mạch để kiểm tra hai phiên bản, ghép lại và chuyển mạng.',
        taskIds: ['NET-001','MEM-001','DOC-004','V111-008','V111-011','V111-010','V111-012']
      },
      {
        date: '2026-12-27', title: 'Nhận diện cổng USB và đối chiếu VPS',
        note: 'COM5 đã nạp setup-v2. Chrome hiện tiêu đề thiếu biểu mẫu. Đã nạp portal v3. Ứng dụng chạy lại, đã ghi đủ trang vào socket lúc 16:01:28. Đã thay portal bằng bản chỉ kết nối điểm phát 4G, MQTT và VPS nhận dữ liệu. Còn theo dõi cảnh báo và LCD.',
        taskIds: ['NET-001']
      },
      {
        date: '2026-12-28', title: 'ESP32 4G và Web 1.4.0',
        note: 'HAND-001 đã đẩy mã 2c2d521 và hướng dẫn nhóm lên GitHub. DOC-003 đã soát Word, có bản đánh dấu và Excel đối chiếu. DOC-003 đã nhập bản 13 trang dùng nền DThU gốc vào Canva. Đã cập nhật báo cáo và thêm trang cảm ơn. Đã thay lối tắt Desktop, sau đó nạp Fixed4G ngưỡng lửa 170 qua COM7. Đã xác minh app 200 từ IDE rồi nạp bản 230 qua COM7, VPS đã nhận dữ liệu trở lại. Đã cập nhật Web và API 1.4.0, thu hồi hai thiết bị và xóa tài khoản chung. 1.4.1 kiểm tra trên VPS mỗi trình duyệt còn một phiên. 1.4.2 đã kiểm tra phân quyền và Excel. 1.4.3 chuyển sang Excel và PDF, đã gỡ CSV. Đã rà soát trước báo cáo, cần xử lý khóa bơm. Chờ xác nhận cài đặt thực tế.',
        taskIds: ['NET-001','V111-008','V111-009','DOC-003','HAND-001']
      }
    ],
    blockers: [
      { id: 'B-13', priority: 'P1', title: 'Fixed4G cho phép START tự bỏ khóa tưới', owner: 'Firmware / API', tasks: ['V111-009'], detail: 'Cần chặn START khi khóa, đủ năm lượt hoặc chưa nghỉ đủ. Kiểm tra với tải giả và tài khoản thành viên trước khi demo bơm.' },
      { id: 'B-12', priority: 'P0', title: 'Chưa xác minh ghép nối không RESET trên bo hiện tại', owner: 'Firmware / QA', tasks: ['V111-002','V111-003'], detail: 'Đo RAM khi chuyển BLE và TLS, thử mở lại ghép nối khi đổi router và xác nhận không kích hoạt đèn hoặc PIR ngoài ý muốn.' },
      { id: 'B-11', priority: 'P1', title: 'Chưa nghiệm thu Web trên iPhone thật', owner: 'Web / QA', tasks: ['V111-011'], detail: 'Thử Safari, mở từ màn hình chính, Wi-Fi tại chỗ và thông báo. Không cần bản ký iOS cho hướng Web.' },
      { id: 'B-10', priority: 'P1', title: 'Đã thấy COM5, chờ xác minh bo và kiểm tra ghép LCD', owner: 'Firmware / QA', tasks: ['NET-001','V111-008','V111-010','V111-011'], detail: '26/12 · Bản thử 1.3.0 có dữ liệu mô phỏng. Chưa nạp bo hoặc nhận Push trên điện thoại. 26/12 · Chờ thử đổi địa điểm W1–W7, kiểm tra quét Wi-Fi, dữ liệu mới và đèn thật qua VPS bằng mạng di động theo USB-1 đến USB-5. VPS chưa nhận dữ liệu mới lúc 12:43. Cần đối chiếu thiết bị đang kết nối trên router và log khởi động. COM6 1.1.5 chưa có OTA. Bản NET120 chờ nạp riêng vùng ứng dụng sau khi xác minh phân vùng. Ảnh máy ảo V111-008 chưa kiểm chứng ghép mạch. Thiếu log điện thoại thật, thử đổi mạng, MQTT, cảm biến lửa và chạy bền 24 giờ.' },
      { id: 'B-09', priority: 'P1', title: 'G01 chưa thống nhất định danh mạng Wi-Fi', owner: 'Firmware / Backend / Web / Mobile', tasks: ['NET-001'], detail: 'Ứng dụng dùng ID mạng, mẫu firmware dùng SSID. Cần chốt mẫu phản hồi và liên kết bảo mật trước khi bật chế độ từ xa.' },
      { id: 'B-06', priority: 'P0', title: 'Chưa thử Web trên Android và iPhone thật qua 4G', owner: 'Chủ dự án / QA', tasks: ['V111-011','WEB-002','OPS-002','API-006','E2E-002'], detail: 'Tắt Wi-Fi, thử đăng nhập, duyệt thiết bị và điều khiển ESP32 qua 4G. Đối chiếu quyền của từng tài khoản.' },
      { id: 'B-03', priority: 'P0', title: 'Chưa nghiệm thu kịch bản cảm biến, phục hồi và merge master', owner: 'Firmware / QA / Reviewer', tasks: ['FW-002','E2E-001','E2E-002','INT-003'], detail: 'Đã kiểm đủ 5 loại lệnh qua VPS và ghi nhận PIR thật. Chưa xác nhận đèn tự bật, thử mưa/đất khô/lửa, ngắt Wi-Fi, quan sát cơ cấu bằng mắt và review merge master.' }
    ],
    nextActions: [
      'V111-011 · Rà tiêu chí đồ án, thay các bước yêu cầu APK bằng ca Web trên Chrome Android và Safari iPhone.',
      'NET-001 · Xác minh firmware và thử cấu hình Wi-Fi tại chỗ, đổi router và phục hồi không dùng APK.',
      'V111-010 · Thử cảnh báo tại chỗ và Web Push sau khi bổ sung đăng ký thông báo.',
      'E2E-001 và E2E-002 · Thử cảm biến, điều khiển, mất điện, LAN và 4G trên bo và điện thoại thật.',
      'Rà soát tích hợp master, sao lưu, khôi phục, báo cáo và bàn giao.'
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
        evidence: [{ label: 'Hướng dẫn', href: '../TEAM_WORKFLOW_AND_GIT_RULES.md#graphify' }, { label: 'Kết quả', href: 'evidence/graphify-2026-12-04.json' }]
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
        taskIds: ['OPS-002', 'WEB-002'],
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
      },
      {
        at: '2026-12-21T17:47:00+07:00', title: 'Kiểm tra VPS từ Windows, master 30b691f',
        result: 'curl.exe https://smarthome-4ae.duckdns.org/ trả 200, IP 103.211.207.219, tiêu đề Sora Home. ssh -o BatchMode=yes -o StrictHostKeyChecking=yes smarthome-vps hostname dừng vì chưa có host key tin cậy.',
        taskIds: ['OPS-002'], snapshot: 'Chưa đăng nhập, chưa kiểm tra lại Docker, MQTT, WSS hay 4G.',
        evidence: [{ label: 'Đối chiếu IP và SSH ngày 11/12', href: 'evidence/vps-check-2026-12-11.md' }]
      },
      {
        at: '2026-12-21T17:48:16+07:00', title: 'Kiểm tra xác thực SSH root trên Windows',
        result: 'OpenSSH 9.5 ssh -vv -o BatchMode=yes smarthome-vps hostname báo publickey. Paramiko 5.1.0 đối chiếu fingerprint phiên trước và thử khóa Ed25519 mới, bị từ chối.',
        taskIds: ['OPS-002'], snapshot: 'B-07 còn mở. Chưa đăng nhập hoặc thay đổi VPS.', evidence: []
      },
      {
        at: '2026-12-21T17:51:50+07:00', title: 'Đã kết nối VPS bằng khóa SSH, đóng B-07',
        result: 'Windows OpenSSH 9.5, ssh -o BatchMode=yes smarthome-vps hostname trả linux32863. Ubuntu 24.04.1, docker ps có Web, API, Mosquitto và DB healthy 10 ngày. Image API 699977ea5b13, Web 6f7474148e03. curl.exe https://smarthome-4ae.duckdns.org/ trả 200.',
        taskIds: ['OPS-002'], snapshot: 'Không có .git tại /opt/SmartHomeIoT. Chưa kiểm thử lại WSS, MQTT hay 4G.', evidence: []
      },
      {
        at: '2026-12-21T18:12:45+07:00', title: 'Triển khai Sora Botanical trên Web',
        result: 'Windows Node 24.22.3, feat/frontend-web-react từ 30b691f. npm test đạt 24/24, npm run build đạt. Ubuntu docker compose up -d --no-deps --no-build web, image b91a4c9f712d, 4 container healthy. HTTPS 200, JS DtPQiJd8, CSS DQd5FjeW. Playwright ảnh đăng nhập sau reload trùng bản xem trước ở 390x760 và 1040x660 (SHA256 720864876963 và 6A78DE98AB20).',
        taskIds: ['WEB-002','OPS-002'], snapshot: 'Bản cũ deploy-web:before-sora-cpgf. Chưa kiểm thử đăng nhập, dashboard và WSS trong lượt này.', evidence: [{label:'Sora Home',href:'https://smarthome-4ae.duckdns.org/'}]
      },
      {
        at: '2026-12-21T18:23:08+07:00', title: 'Đặc tả phân quyền Web và Mobile v1.0',
        result: 'Một Admin và một User dùng chung Dashboard. Chỉ Admin quản trị User và phê duyệt thiết bị. Đã ghi 12 kịch bản nghiệm thu.',
        taskIds: ['DOC-005'], snapshot: 'Chỉ hoàn tất tài liệu trên nền 30b691f. Chưa thay đổi hợp đồng, chạy thử, tích hợp hoặc triển khai.',
        evidence: [{ label: 'Đặc tả v1.0', href: '../MQTT_API_CONTRACT.md#tai-khoan' }]
      },
      {
        at: '2026-12-21T18:26:15+07:00', title: 'Chuyển từ Charcoal sang Warm Beige trên domain',
        result: 'Windows, Node 24.22.3, Web từ 30b691f. npm test 24/24, npm run build đạt. Ubuntu docker compose up -d --no-deps --no-build web, image 0dfef037a67d thay bằng 1e17134419a2. docker ps 4/4 healthy. curl HTTPS 200. Playwright xác minh JS BrOA4kQj, nút #15120F ở 390x760 và 1040x660.',
        taskIds: ['WEB-002','OPS-002'], snapshot: 'Dashboard 1280x850 mô phỏng cục bộ, không có SignalR. Chưa kiểm phiên đăng nhập thật. Bản khôi phục deploy-web:before-beige-vxok.', evidence: [{label:'Sora Home Warm Beige',href:'https://smarthome-4ae.duckdns.org/?v=warm-beige'}]
      },
      {
        at: '2026-12-21T18:40:47+07:00', title: 'Kiểm thử bản Web mô phỏng phân quyền',
        result: 'Playwright Chrome 159, bundle CFrjWgCm. Bốn màn hình ở 390, 768, 1280 và 1440 px không tràn ngang. Duyệt và thu hồi qua hai tab, đổi vai trò, thử lại và OTP Admin mẫu đạt.',
        taskIds: ['WEB-003'], snapshot: 'Chỉ chạy localhost:4398, chưa xác thực backend hay Mobile. Domain thật giữ Warm Beige.', evidence: [{label:'Phạm vi',href:'../MQTT_API_CONTRACT.md#tai-khoan'}]
      },
      {
        at: '2026-12-21T18:44:35+07:00', title: 'Đồng bộ logo ngôi nhà trong bản thử',
        result: 'Windows, vite build --config vite.access.config.js đạt, 8-uR7ScB, npm test 30/30. Playwright Chrome đăng nhập User 390px và Admin 1280px, cả hai có logo nhà, chỉ Admin có menu quản trị.',
        taskIds: ['WEB-003'], snapshot: 'Chỉ kiểm tra bản thử localhost, không đổi đăng nhập thật.', evidence: [{label:'Đặc tả',href:'../MQTT_API_CONTRACT.md#tai-khoan'}]
      },
      {
        at: '2026-12-21T19:23:09+07:00', title: 'Đăng nhập mới trên VPS và kiểm thử Admin/User cục bộ',
        result: 'Docker Compose chỉ tạo lại web, image 482c1beca7dd, Playwright domain JS a8ID8ihd, ảnh phòng khách và SoraLogo 390/1280px. 4 container healthy. Bản cục bộ CXmMFYsV và API DE8AD92C76A8 đạt duyệt, thu hồi đúng Chrome, đăng xuất Admin sau khi sửa bộ chọn thiết bị trong test.',
        taskIds: ['API-006','WEB-003','OPS-002'], snapshot: 'Domain còn operator/viewer. Chưa chuyển tài khoản, không thay đổi dữ liệu nhà.', evidence: [{label:'Chuyển đổi',href:'../TEAM_WORKFLOW_AND_GIT_RULES.md#chuyen-tai-khoan'}]
      },
      {
        at: '2026-12-21T20:28:00+07:00', title: 'Gộp Backend/Web/Mobile vào release/v1.0.0, xuất APK 26.5 MB và bật Admin/User trên VPS',
        result: 'Codex chốt c4439bd (Backend 42/42) & a66fe09 (Web 30/30 + build); Antigravity chốt b1955b8 (Mobile SecureStore 34/34 + Gradle APK ARM64 26,537,840 bytes, SHA256 6d69405d9dc8...) và gộp release/v1.0.0 (e63ec15). VPS backup PG 14,536 Readings verify đạt, khởi tạo admin/user với TOTP + mã dự phòng (Bootstrap=false), 4/4 container healthy, HTTPS /api/system/info trả accountAccess=true, APK tải HTTPS 200 OK; ESP32 thật đang gửi telemetry trực tiếp (28.3°C, hum 70%, soil 52%).',
        taskIds: ['API-006','MOB-002','MOB-003','OPS-002'], snapshot: 'Đóng B-08. Chưa tick nghiệm thu E2E-002/FW-002 và chưa merge master cho tới khi chủ nhà xác nhận thử trên điện thoại Android 4G thật và 6 kịch bản mạch.', evidence: [{label:'Kế hoạch vận hành',href:'../TEAM_WORKFLOW_AND_GIT_RULES.md#van-hanh'},{label:'Phân công 2 Agent',href:'../TEAM_WORKFLOW_AND_GIT_RULES.md#phan-cong'}]
      },
      {
        at: '2026-12-21T23:04:00+07:00', title: 'Đồng bộ giao diện Đăng nhập Hướng 1 (Architectural Inset Studio) trên Web & APK Android',
        result: 'Nâng cấp LoginScreen, AccountLogin và MobileAccountAuth theo mẫu Hướng 1 (khung tranh lồng bo góc 20px giữ trọn cây ô-liu & nội thất, thanh kính mờ Kết nối bảo mật, ô nhập vải lanh ấm #F2EDE4, checkbox custom 20px, thẻ Khôi phục 2 vai trò & khung Mã 6 số). Web test 30/30 + build index-yquxO2p4.js; Mobile test 34/34 + APK 26,542,272 bytes (SHA-256 572f4859869a...). Đã triển khai cả Web và APK mới lên https://smarthome-4ae.duckdns.org, Playwright chụp kiểm chứng 1440x900 & 390x844 đạt.',
        taskIds: ['WEB-002','WEB-003','MOB-003','OPS-002'], snapshot: '4/4 container VPS healthy; bản khôi phục deploy-web:before-direction1-studio được giữ sẵn.', evidence: [{label:'Sora Home Live',href:'https://smarthome-4ae.duckdns.org/'}]
      },
      {
        at: '2026-12-25T13:08:00+07:00', title: 'Kiểm tra gói thử Wi-Fi v1.1.0',
        result: 'Windows Node v24.22.3, Web c6710e6 đạt 41/41, Edge 11/11 và portal 8/8. Mobile 9105658 đạt 60/60, MQTT mô phỏng 2/2. Đối chiếu APK v4 trên emulator-5584 đạt.',
        taskIds: ['NET-001'], snapshot: 'Chờ G01 và 48 ca thực tế. Chưa tích hợp hoặc phát hành.',
        evidence: [{label:'Minh chứng NET-001',href:'evidence/NET-001-20261225.md'}]
      },
      {
        at: '2026-12-25T13:24:28+07:00', title: 'Kiểm tra Wi-Fi trên máy ảo Android ngoại tuyến',
        result: 'UI Automator đạt 77 và 26 bước trên SoraHome_NET001, WebView 2/2, Edge 8/8, Mobile 60/60, MQTT 2/2, Node bổ sung 4/4.',
        taskIds: ['NET-001'], snapshot: 'Chỉ mô phỏng, chưa xác nhận phần cứng. Không thay đổi VPS.',
        evidence: [{label:'Đối chiếu 48 ca',href:'evidence/NET-001-AVD-20261225.md'}]
      },
      {
        at: '2026-12-25T13:31:00+07:00', title: 'Theo dõi COM6 và đối chiếu PIR với VPS',
        result: '212 mẫu MQTT OK, 10 lần PIR có sự kiện tương ứng, 6 gói TLS đủ 15 trường, 87 hàng Readings.',
        taskIds: ['FW-002','NET-001'], snapshot: 'Chỉ theo dõi. Đèn đã bật từ đầu, chưa xác định bản firmware, chưa thử mất mạng.',
        evidence: [{ label: 'COM6 và PIR 25/12', href: 'evidence/COM6-20261225.md' }]
      },
      {
        at: '2026-12-25T13:43:00+07:00', title: 'Cập nhật Web và Android 1.1.0 trên VPS',
        result: 'Web 8cd11ae, Android 9105658. 5/5 ảnh khớp, 4 kích thước Web đạt, APK tải lại khớp AVD. 4/4 container healthy.',
        taskIds: ['NET-001'], snapshot: 'Đã phát hành giao diện, chưa bật quản lý Wi-Fi từ xa, chưa thử máy ARM64 thật hoặc gộp master.',
        evidence: [{label:'Web và Android',href:'evidence/SORA-110.md'}]
      },
      {
        at: '2026-12-25T13:48:32+07:00', title: 'Đánh giá iPhone cho Sora Home 1.1.0',
        result: 'Windows, Mobile 9105658, node node_modules/expo/bin/cli export --platform ios --max-workers 2 với đầu ra tạm, exit 0, 684 module, Hermes SHA-256 e3de0de95f0752cf798bd143221c676057e464f08e33119d245b4db480cac465. WebKit 27.2, python native-lazy.py https://smarthome-4ae.duckdns.org/ đạt SE, 13 và 15 Pro Max. Không tràn ngang, 4 ảnh mỗi cấu hình.',
        taskIds: ['MOB-003'], snapshot: 'API giả, chưa thử SignalR, iPhone thật, BLE hoặc ký IPA. Không triển khai iOS.',
        evidence: [{label:'WebKit',href:'evidence/ios-webkit-20261225.txt'}]
      },
      {
        at: '2026-12-25T13:52:20+07:00', title: 'Android chưa tìm thấy ESP32 qua BLE (reported)',
        result: 'Android 9105658 lọc UUID và tên SoraHome-XXXX. Kiểm tra SoraBle.cpp trên nền ab6de36 thấy cần SORA_SETUP_CODE, Test-Path sora_device.h trả False. Không suy ra bản đang nạp. BleakScanner trên Windows báo POWERED_OFF.',
        taskIds: ['NET-001'], snapshot: 'Chưa kiểm chứng phát sóng. Giữ nguyên mạch, không reset hoặc nạp.', evidence: [{ label: 'Theo dõi COM6', href: 'evidence/COM6-20261225.md' }]
      },
      {
        at: '2026-12-25T14:08:05+07:00', title: 'Kiểm tra BLE độc lập trên Windows',
        result: 'Bleak 3.1.0 quét hai lượt 15 giây, thấy 5 rồi 8 thiết bị, không khớp tên hoặc UUID. Bộ lọc Android khớp mã firmware thử.',
        taskIds: ['NET-001'], snapshot: 'Chưa xác định bản nạp COM6. Không tác động mạch, chưa nghiệm thu BLE.',
        evidence: [{ label: 'Kết quả và cách quét', href: 'evidence/BLE-20261225.md' }]
      },
      {
        at: '2026-12-25T14:10:15+07:00', title: 'Quét lại sau khi người dùng bật Bluetooth',
        result: 'Windows thấy 10 rồi 7 thiết bị. Cả bốn lượt đều không thấy tên hoặc UUID Sora Home.',
        taskIds: ['NET-001'], snapshot: 'CH340 trên COM6. Chưa xác nhận firmware hoặc phát BLE.',
        evidence: [{ label: 'Bốn lượt quét', href: 'evidence/BLE-20261225.md' }]
      },
      {
        at: '2026-12-25T14:27:05+07:00', title: 'Nạp firmware BLE Security 2 lên ESP32 COM6',
        result: 'Sao lưu 16 MB, build đạt, hash sau ghi đạt 3/3. Serial báo DOWNLOAD_BOOT.',
        taskIds: ['NET-001'], snapshot: 'Chờ tháo dây nạp và reset. Chưa xác nhận BLE hoặc MQTT sau nạp.',
        evidence: [{ label: 'Nạp COM6', href: 'evidence/BLE-20261225.md' }]
      },
      {
        at: '2026-12-25T14:33:10+07:00', title: 'COM6 chạy ứng dụng nhưng mất kết nối sau reset',
        result: '71/71 mẫu OFFLINE. Không thấy tên hoặc UUID BLE trong hai lượt. Windows thấy Wi-Fi, kết nối broker TLS thành công nhưng không có telemetry mới trong 15 giây.',
        taskIds: ['NET-001'], snapshot: 'Chưa đạt BLE và MQTT trên mạch. Cần log khởi động.',
        evidence: [{ label: 'Sau reset COM6', href: 'evidence/BLE-20261225.md' }]
      },
      {
        at: '2026-12-25T14:38:55+07:00', title: 'Sửa khởi tạo BLE và Wi-Fi COM6',
        result: 'Log BLE 0x103. Đã build bản sửa, kiểm tra tĩnh 53/53.',
        taskIds: ['NET-001'], snapshot: 'Chưa nạp bản sửa hoặc xác nhận MQTT.',
        evidence: [{ label: 'COM6 và BLE', href: 'evidence/BLE-20261225.md' }]
      },
      {
        at: '2026-12-25T14:41:31+07:00', title: 'Nạp bản sửa BLE và Wi-Fi COM6',
        result: 'Đã ghi 1.907.648 byte tại 0x10000, hash đạt. Giữ nguyên NVS.',
        taskIds: ['NET-001'], snapshot: 'Chờ tháo dây BOOT và reset để kiểm tra BLE, MQTT.',
        evidence: [{ label: 'Nạp bản sửa COM6', href: 'evidence/BLE-20261225.md' }]
      },
      {
        at: '2026-12-25T14:44:50+07:00', title: 'COM6 đã phát BLE, Wi-Fi hết thời gian xác thực',
        result: 'Hai lượt thấy SoraHome-9CA6 đúng UUID. COM6 báo reason=15, 111 mẫu OFFLINE. Broker nhận đăng ký, không có telemetry mới.',
        taskIds: ['NET-001'], snapshot: 'Chưa ghép nối Android hoặc khôi phục MQTT trên mạch.',
        evidence: [{ label: 'Sau reset bản sửa', href: 'evidence/BLE-20261225.md' }]
      },
      {
        at: '2026-12-25T14:52:20+07:00', title: 'Android vào màn hình quản lý Wi-Fi sau quét QR (reported)',
        result: 'Người dùng thấy Đổi Wi-Fi và Chưa kết nối Wi-Fi. COM6 vẫn báo mã 15, 61 mẫu OFFLINE. MQTT chưa có bản tin mới.',
        taskIds: ['NET-001'], snapshot: 'Chờ thử mạng 2,4 GHz. Chưa nghiệm thu kết nối.',
        evidence: [{ label: 'Đối chiếu Android và COM6', href: 'evidence/BLE-20261225.md' }]
      },
      {
        at: '2026-12-25T14:57:05+07:00', title: 'Kiểm tra lại Wi-Fi và MQTT trên COM6',
        result: '137/137 mẫu OFFLINE, mã 15. Broker cấp QoS 0, không nhận telemetry mới trong hai lượt 15 giây.',
        taskIds: ['NET-001'], snapshot: 'Chưa xác nhận mạng đã chọn trên Android.',
        evidence: [{ label: 'COM6 lúc 14:57', href: 'evidence/BLE-20261225.md' }]
      },
      {
        at: '2026-12-25T15:02:21+07:00', title: 'COM6 đã kết nối Wi-Fi, chưa có MQTT',
        result: '107/107 mẫu WIFI:OK. Broker nhận đăng ký từ Windows, chưa có telemetry mới trong hai lượt 15 và 30 giây.',
        taskIds: ['NET-001'], snapshot: 'Chưa xác định SSID hoặc nguyên nhân MQTT chưa kết nối.',
        evidence: [{ label: 'Wi-Fi COM6 lúc 15:02', href: 'evidence/BLE-20261225.md' }]
      },
      {
        at: '2026-12-25T15:08:00+07:00', title: 'Biên dịch bản sửa MQTT trên COM6',
        result: 'NTP sau Wi-Fi, điều chỉnh thời gian chờ, giới hạn bộ nhớ BLE khi mở TLS. Kiểm tra tĩnh 53/53.',
        taskIds: ['NET-001'], snapshot: 'Chưa nạp hoặc xác nhận MQTT trên bản mới.',
        evidence: [{ label: 'Bản sửa MQTT', href: 'evidence/BLE-20261225.md' }]
      },
      {
        at: '2026-12-25T15:10:20+07:00', title: 'Nạp ứng dụng MQTT cb400bab lên COM6',
        result: 'Ghi 1.909.168 byte tại 0x10000, hash đạt, giữ nguyên NVS.',
        taskIds: ['NET-001'], snapshot: 'Chờ tháo dây nạp và reset để kiểm tra MQTT.',
        evidence: [{ label: 'Ghi flash COM6', href: 'evidence/BLE-20261225.md' }]
      },
      {
        at: '2026-12-25T15:14:28+07:00', title: 'Xác nhận MQTT trên COM6 và dữ liệu mới trên VPS',
        result: 'Sau khi BLE tạm dừng, 41/41 mẫu MQTT:OK ở lượt cuối. Backend nhận 6/6 bản tin đủ 15 trường. PostgreSQL ghi 50 hàng trong một phút.',
        taskIds: ['NET-001'], snapshot: 'Phép đọc bằng tài khoản thiết bị trước đây không có quyền đọc telemetry. Chưa thử bật lại BLE hoặc chuyển mạng.',
        evidence: [{ label: 'COM6, MQTT và PostgreSQL', href: 'evidence/BLE-20261225.md' }]
      },
      {
        at: '2026-12-25T15:54:36+07:00', title: 'Đối chiếu bản đang chạy và kiểm tra phục hồi COM6',
        result: 'verify-flash khớp 1.909.168 byte cb400bab tại 0x10000. Hai mạng đã lưu. BLE sẵn sàng 15:53:06, tạm dừng 15:53:59. MQTT OK từ 15:54:00, 59 mẫu. VPS ghi 34 hàng trong phút gần nhất.',
        taskIds: ['NET-001'], snapshot: 'Không ghi lại flash. Windows tắt Bluetooth, chưa quét độc lập bản cb400bab.',
        evidence: [{label:'Kiểm tra sau reset',href:'evidence/BLE-20261225.md'}]
      },
      {
        at: '2026-12-25T15:59:36+07:00', title: 'Quét BLE thực tế và kiểm tra MQTT sau khi ngắt GATT',
        result: 'Windows thấy SoraHome-9CA6 đúng UUID, đọc đủ 3 điểm GATT. Quét có lọc đạt −34 dBm. BLE tạm dừng sau khoảng 54 giây, MQTT kết nối lại và VPS có 13 hàng mới trong phút gần nhất.',
        taskIds: ['NET-001'], snapshot: 'Đã thử phát BLE sau reset. Chưa thử bắt tay Security 2 bằng Android trên bản cb400bab hoặc tự bật lại BLE khi mất mạng.',
        evidence: [{label:'Kiểm tra BLE trên Windows',href:'evidence/BLE-20261225.md'}]
      },
      {
        at: '2026-12-25T16:11:02+07:00', title: 'Lập kế hoạch v1.1.1',
        result: 'Đã lập 15 đầu việc trong ba đợt cho 12 vấn đề, kèm lịch dự kiến và điều kiện phát hành.',
        taskIds: ['DOC-006','V111-001'], snapshot: 'Chỉ xong tài liệu. Cả 15 đầu việc còn chờ triển khai. Giữ nguyên kết quả thử v1.1.0.',
        evidence: [plan111]
      },
      {
        at: '2026-12-25T16:22:00+07:00', title: 'Khởi động v1.1.1 cùng Antigravity',
        result: 'Tách bốn worktree. Mẫu hợp đồng 3/3, Web 49/49 và build đạt. Xác nhận lỗi nhật ký PIR bằng bốn ca thử.',
        taskIds: ['V111-001','V111-004'], snapshot: 'Đang phát triển cục bộ. Chưa đánh dấu nghiệm thu, chưa nạp mạch hoặc triển khai.',
        evidence: [baseline111]
      },
      {
        at: '2026-12-25T16:25:14+07:00', title: 'Đồng bộ cách đánh giá phản hồi Web và Mobile',
        result: 'Mobile 73/73, Web 49/49. Sửa nhật ký PIR và chạy API 49/49 trên PostgreSQL riêng, đã dừng máy chủ thử.',
        taskIds: ['V111-004'], snapshot: 'Chỉ kiểm thử cục bộ. Chưa có xác nhận chuyển động cơ cấu hay nghiệm thu V111-004.',
        evidence: [baseline111]
      },
      {
        at: '2026-12-25T16:37:57+07:00', title: 'Thử luân phiên BLE và điểm truy cập hỗ trợ',
        result: 'Logic C++ qua 100 chu kỳ mô phỏng, ứng dụng qua 76 ca thử. Đã bổ sung mở ghép nối có xác nhận trên kênh đã liên kết.',
        taskIds: ['V111-002'], snapshot: 'Đang dựng thử. Chưa có kết quả mạch thật, không đóng B-12.',
        evidence: [recovery111]
      },
      {
        at: '2026-12-25T16:42:42+07:00', title: 'Bàn giao v1.1.1 cho phiên sau',
        result: 'Ghi vị trí bốn worktree, tiến trình biên dịch, minh chứng và thứ tự tiếp tục.',
        taskIds: ['DOC-007'], snapshot: 'V111-001, 002, 004 đang làm. B-12 vẫn mở. Chưa nghiệm thu đầu việc sản phẩm nào.',
        evidence: [handoff111]
      },
      {
        at: '2026-12-25T16:56:11+07:00', title: 'Nạp COM6 và phát hành bản thử đổi Wi-Fi',
        result: 'Đã nạp ứng dụng đổi Wi-Fi lên COM6, giữ NVS. API và APK thử 1.1.1 (5) đã lên VPS. Chờ tháo BOOT, RESET và kiểm tra MQTT trên bản mới. MQTT đã phục hồi sau gián đoạn khi cập nhật ACL trước khi nạp.',
        taskIds: ['NET-001','V111-002','DOC-007'], snapshot: 'AVD pairtest đạt với dữ liệu giả. Chưa nghiệm thu thiết bị thật.',
        evidence: [pilotWifi,handoff111]
      },
      {
        at: '2026-12-25T17:01:15+07:00', title: 'Kiểm tra COM6 sau RESET',
        result: 'Sau RESET thấy SoraHome-9CA6 ở −31 dBm. Wi-Fi lỗi 201 và 15, chưa có dữ liệu MQTT mới.',
        taskIds: ['NET-001','DOC-007'], snapshot: 'VPS 4/4 healthy. Chờ kết nối Wi-Fi trên điện thoại.',
        evidence: [pilotWifi,handoff111]
      },
      {
        at: '2026-12-25T17:27:39+07:00', title: 'Ghi nhớ thiết bị sau khi quét mã',
        result: 'Android 1.1.2 (6) ghi nhớ thiết bị sau lần xác thực đầu. Đã cập nhật APK trên VPS. COM6 giữ firmware 9f8f89f9. Chờ thử ghép nối và ngắt nguồn thực tế.',
        taskIds: ['NET-001','DOC-007'], snapshot: '70/70 Node, AVD nâng từ v5 lên v6. Chưa xác nhận trên điện thoại thật.',
        evidence: [pilotWifi,handoff111]
      },
      {
        at: '2026-12-25T17:38:53+07:00', title: 'Đối chiếu cảnh báo khi mất kết nối',
        result: 'Mất kết nối sau cảnh báo lúc 16 giờ 49. Cảnh báo cũ chặn đổi Wi-Fi trong phiên Android. Chưa xác nhận nguyên nhân cảm biến.',
        taskIds: ['NET-001'], snapshot: 'COM6 lúc 17 giờ 38 đọc 4095. Bản tin cuối 28882 báo 0. Chưa sửa hoặc xóa cảnh báo.',
        evidence: [pilotWifi]
      },
      {
        at: '2026-12-25T17:51:22+07:00', title: 'Cảnh báo khi thiết bị mất liên lạc',
        result: 'Web và Android 1.1.3 (7) đã phân biệt cảnh báo cũ và cho kết nối lại Wi-Fi. COM6 còn lỗi xác thực Wi-Fi, chưa có dữ liệu mới trên VPS. Chưa rõ nguyên nhân tín hiệu lửa từng về 0.',
        taskIds: ['NET-001','DOC-007'], snapshot: 'VPS Web và APK đã xác minh qua HTTPS. Kiểm tra bằng dữ liệu mô phỏng, chưa nghiệm thu mạch thật.',
        evidence: [fire7,handoff111]
      },
      {
        at: '2026-12-25T18:02:37+07:00', title: 'Rà soát tìm thiết bị và ghi nhớ Wi-Fi',
        result: 'Windows thấy SoraHome-9CA6 đúng UUID cả 3 lượt. COM6 báo OFFLINE 33 lần trong 20 giây. Node đạt 36/36 ca liên quan Wi-Fi.',
        taskIds: ['NET-001'], snapshot: 'Đề xuất tự quét và dùng lại mật khẩu trên mạch. Chưa thử điện thoại thật hoặc thay đổi APK, firmware.',
        evidence: [discovery25]
      },
      {
        at: '2026-12-25T18:14:00+07:00', title: 'Nạp COM6 và dựng APK 1.1.5 (9)',
        result: 'Tái hiện SESSION_BUSY trước nạp. Sau nạp giữ đủ 2 hồ sơ, Windows xác thực Security 2 và quét 8 rồi 7 mạng. APK cài đè bản 7 trên AVD.',
        taskIds: ['NET-001'], snapshot: 'Bản thử cục bộ. Mạch ngoại tuyến, chờ chọn mạng và thử trên điện thoại thật.',
        evidence: [wifi115]
      },
      {
        at: '2026-12-25T18:18:33+07:00', title: 'Phát hành APK 1.1.5 (9) để thử trên điện thoại',
        result: 'Đã sao lưu bản 7. URL phiên bản trả HTTPS 200, đủ 52.416.517 byte, SHA-256 khớp và aapt xác nhận bản 9.',
        taskIds: ['NET-001'], snapshot: 'Chưa nghiệm thu trên điện thoại thật.',
        evidence: [wifi115]
      },
      {
        at: '2026-12-25T18:25:01+07:00', title: 'Bổ sung kết nối trực tiếp qua QR trên Android 1.1.6',
        result: 'Xác minh ảnh QR cục bộ, kiểm thử Node 81/81, AVD nâng bản 9 lên 10 và mở bước xin quyền camera. Tải lại APK qua HTTPS đúng SHA-256.',
        taskIds: ['NET-001'], snapshot: 'Chờ thử GATT trên điện thoại báo bận. Không thay firmware.',
        evidence: [wifi115]
      },
      {
        at: '2026-12-25T20:51:45+07:00', title: 'Khoanh vùng lỗi tìm ESP32 và lập phương án ghép không cần laptop',
        result: 'Đọc 16.161 dòng Logcat lưu từ QA. Đối chiếu mã, aapt, SHA-256 và chạy Node 83/83 trên nguồn 1.1.7. APK release cục bộ là 1.1.6.',
        taskIds: ['NET-001'], snapshot: 'Chưa có điện thoại hoặc mạch để tái hiện. Chưa triển khai ghép bằng mã LCD hay nghiệm thu radio.',
        evidence: wifiReview
      },
      {
        at: '2026-12-25T21:21:18+07:00', title: 'Triển khai thử Sora Home 1.1.8 trên VPS',
        result: 'Web và APK Android mã 12 khớp bản build qua HTTPS. AVD cài đè thành công. Firmware đã biên dịch, thử claim mô phỏng 15/15.',
        taskIds: ['NET-001'], snapshot: 'VPS 4/4 healthy. Chưa nạp ESP32, chưa xác minh điện thoại thật, chưa merge hay nghiệm thu.',
        evidence: [wifi118,...wifiReview]
      },
      {
        at: '2026-12-25T22:17:30+07:00', title: 'Xác minh giao diện Wi-Fi 1.1.9 và build cổng cấu hình',
        result: 'Web và APK 13 trên domain khớp bản build. Mobile 94/94, Web 47/47, Edge 20/20. Ảnh ứng dụng ESP32 16 MB hợp lệ.',
        taskIds: ['NET-001'], snapshot: 'VPS 4/4 healthy. Chưa nạp NET119, chưa thử BLE và Wi-Fi trên thiết bị thật. Chưa merge.',
        evidence: [wifi119]
      },
      {
        at: '2026-12-26T09:47:09+07:00', title: 'Đối chiếu bản phát hành và viết hướng dẫn kết nối Wi-Fi',
        result: 'Windows, SSH smarthome-vps, docker compose ps báo 4/4 healthy. sha256sum SoraHome-Android.apk khớp 5dbd308a…93913b. Web đang dùng index-BM34PDXi.js và index-CkNY67_U.css. Đã đối chiếu mã Web, Mobile và NET119.',
        taskIds: ['NET-001'], snapshot: 'Hoàn thành tài liệu. Chưa đo radio, nạp firmware hoặc xác nhận dữ liệu từ bo thật.',
        evidence: [wifiGuide,wifi119]
      },
      {
        at: '2026-12-26T10:04:12+07:00', title: 'Cài hai lớp bàn giao giữa Codex và Antigravity',
        result: 'Ghi chú tách theo agent. Kiểm thử 4/4, Windows quét 21 checkout không lỗi theo lịch 5 phút.',
        taskIds: ['MEM-001'], snapshot: 'Hoạt động cục bộ. Không có blocker triển khai. Không sao lưu mã hoặc tự chuyển agent.',
        evidence: [memoryEvidence]
      },
      {
        at: '2026-12-26T10:04:56+07:00', title: 'Kiểm tra phục hồi tiếng Việt qua PowerShell',
        result: 'Sửa đầu ra UTF-8 của show, Python 5/5 và tracker 10/10. Đã cập nhật bản cài.',
        taskIds: ['MEM-001'], snapshot: 'Bản cài mã 0, 21 worktree không lỗi.',
        evidence: [memoryEvidence]
      },
      {
        at: '2026-12-26T10:15:25+07:00', title: 'Chuẩn hóa ba tài liệu chính của Sora Home',
        result: 'Gộp từ 18 file cấp chính, cập nhật README, solution và liên kết. Giữ 48 ca Wi-Fi, 15 mã V111 và hợp đồng dữ liệu.',
        taskIds: ['DOC-004'], snapshot: 'Không có blocker tài liệu. Giữ riêng quy tắc, bộ nhớ agent và lịch sử nghiệm thu. NET-001 vẫn chờ bo thật.',
        evidence: [{ label: 'Mục lục', href: '../../README.md' }, { label: 'Hướng dẫn', href: '../SYSTEM_SPECIFICATION.md' }]
      },
      {
        at: '2026-12-26T10:29:05+07:00', title: 'Đặc tả thiết lập và đổi Wi-Fi',
        result: 'Python 3 trên Windows, master 30b691f, kiểm tra liên kết nội bộ và đủ 12 ca trong đặc tả.',
        taskIds: ['NET-001'], snapshot: 'Chỉ đặc tả. B-10 còn chờ mạch thật, chưa chạy các ca mới.',
        evidence: [{ label: 'Đặc tả Wi-Fi', href: '../WIFI_SPEC.md' }]
      },
      {
        at: '2026-12-26T10:49:32+07:00', title: 'Phát hành thử Web và APK 1.1.10 mã 14',
        result: 'VPS 4/4 healthy, SHA-256 qua HTTPS khớp, AVD nâng cấp đạt, Web 47/47, Android 103/103, Edge 12+8.',
        taskIds: ['NET-001'], snapshot: 'B-10 còn mở. NET120 mới build, chưa nạp, chưa tích hợp master hoặc nghiệm thu thiết bị.',
        evidence: [wifi120]
      },
      {
        at: '2026-12-26T11:10:23+07:00', title: 'Ghi nhận giao diện Web và Android 1.1.10',
        result: '38 ảnh Web máy tính, 39 ảnh Web điện thoại, 62 ảnh Android. Đọc được 139 PNG khác nhau, kiểm tra thư viện ở 390 và 1440 px.',
        taskIds: ['V111-008'], snapshot: 'Chờ đánh giá. Dữ liệu mẫu, không tính nghiệm thu chức năng hay kiểm thử mạch.',
        evidence: [gallery120,galleryScope]
      },
      {
        at: '2026-12-26T11:18:34+07:00', title: 'Rà soát câu chữ và thao tác cho gia đình',
        result: 'Đối chiếu ý kiến Anti với giao diện 1.1.10 và tác dụng lệnh, đề xuất 5 ví dụ và 6 việc để thử.',
        taskIds: ['V111-008'], snapshot: 'Đề xuất, chưa triển khai hoặc thử người dùng. B-10 còn mở.',
        evidence: [ux120,copy120,gallery120]
      },
      {
        at: '2026-12-26T11:36:14+07:00', title: 'Phát hành thử Sora Home 1.2.0 mã 15',
        result: 'Node đạt 50/50 Web và 107/107 Android, 144 ca đối chiếu, Edge 17/17, AVD nâng 14 lên 15. VPS 4/4 healthy, HTTPS khớp SHA-256.',
        taskIds: ['V111-008'], snapshot: 'Chưa tích hợp master, thử người dùng hoặc nghiệm thu trên bo thật.',
        evidence: [family15]
      },
      {
        at: '2026-12-26T11:42:00+07:00', title: 'Giữ ảnh và nút khi Web mất kết nối',
        result: 'Edge kiểm tra 3 ảnh Tổng quan, 4 ảnh Thiết bị và tự mở lại nút. VPS 4/4 healthy, 7 tệp HTTPS khớp.',
        taskIds: ['V111-008'], snapshot: 'Chỉ cập nhật Web. Dữ liệu mô phỏng, B-10 còn mở.',
        evidence: [family15]
      },
      {
        at: '2026-12-26T11:51:52+07:00', title: 'Web thử nghiệm với công tắc trượt và nút tròn',
        result: 'Node 50/50, Edge 17/17, 7 màn hình mô phỏng, 7 tệp HTTPS khớp. VPS healthy 4/4.',
        taskIds: ['V111-008'], snapshot: 'Chờ người dùng xem Web. Chưa sửa Android, chưa thử bo thật.',
        evidence: [family15]
      },
      {
        at: '2026-12-26T12:00:20+07:00', title: 'Rà bố cục và thao tác Web 1.2.0',
        result: 'Edge 320–1920 px. Bảng thông báo bị khuất 102 px ở 320 và 390. Tab vào menu đang ẩn ở 390. Cài đặt lệch 392 px tại 1440.',
        taskIds: ['V111-008'], snapshot: 'Đã ghi nhận và dựng mẫu trong chat, chưa sửa ứng dụng hoặc phát hành.',
        evidence: [reviewRound]
      },
      {
        at: '2026-12-26T12:11:13+07:00', title: 'Phát hành thử Web 1.2.1',
        result: 'Menu có thể ghim, ảnh đại diện, thông báo và Cài đặt. Node 53/53, Edge 22/22, 7 tệp HTTPS khớp, 4 dịch vụ healthy.',
        taskIds: ['V111-008'], snapshot: 'APK vẫn ở 1.2.0 mã 15. API kiểm thử mô phỏng, chưa nghiệm thu với bo hoặc tích hợp master.',
        evidence: [web121]
      },
      {
        at: '2026-12-26T12:18:10+07:00', title: 'Web tự co giãn theo thanh điều hướng',
        result: 'Bỏ ghim, đo đồng bộ theo từng khung hình. Node 53/53, Edge 26/26, VPS 4/4 healthy, 7 tệp HTTPS khớp.',
        taskIds: ['V111-008'], snapshot: 'Kiểm tra tài nguyên VPS với API giả lập. Giữ nguyên Android, chờ đánh giá thực tế.',
        evidence: [web121]
      },
      {
        at: '2026-12-26T12:27:48+07:00', title: 'Chọn Web responsive cho Android và iPhone',
        result: 'Dừng phát triển React Native. Giữ mã và APK cũ. Đã rà khoảng trống về Wi-Fi, cài đặt và cảnh báo nền.',
        taskIds: ['V111-011','V111-010','V111-012'], snapshot: 'Chỉ chốt hướng phát triển. Chưa triển khai PWA, chưa nghiệm thu bo hoặc điện thoại.',
        evidence: [webScope]
      },
      {
        at: '2026-12-26T12:43:17+07:00', title: 'Kiểm tra kết nối từ xa và thời gian chuyển mạng firmware 1.1.5',
        result: 'Windows, D:/sf115, SoraNetwork.cpp SHA-256 e8fef44c3831 (12 ký tự đầu). Node mô phỏng nhánh chọn mạng dòng 213–221 và 238–258 với hai hồ sơ, một mạng cấp IP sau 1 giây, BLE chờ 45 giây và thử TLS mỗi 5 giây. Có thể thử TLS sau khoảng 51 hoặc 62 giây tùy thứ tự. Thiếu giờ NTP thì chưa thử TLS trong 10 phút mô phỏng.',
        taskIds: ['NET-001'], snapshot: 'Python 3.12 ssl với CA NET001 xác minh TLS 1.2 cổng 8883 từ máy kiểm tra. VPS docker compose logs Mosquitto không thấy client bo trong giờ qua. PostgreSQL SELECT max("Timestamp") FROM "Readings" trả 16:49:44 ngày 25/12 UTC+7. Chưa xác định lỗi tại bo, chưa nạp hay nghiệm thu.',
        evidence: [wifi115,wifi120]
      },
      {
        at: '2026-12-26T12:57:21+07:00', title: 'Lưu kế hoạch Sora Home 1.3.0',
        result: 'Phân công 8 vai trò cho firmware, Web responsive, PWA, Web Push, QA và VPS thử song song. Tách OTA sang đợt sau.',
        taskIds: ['V111-011'], snapshot: 'Chỉ lưu tài liệu. Chưa nạp bo, triển khai PWA hay phát hành bản thử 1.3.0.',
        evidence: [plan130]
      },
      {
        at: '2026-12-26T13:23:57+07:00', title: 'Bổ sung hướng dẫn tiếp quản khi cắm USB',
        result: 'Windows, arduino-cli core list xác nhận ESP32 4.0.0, esptool version 5.3.1. Get-FileHash khớp bản ứng dụng NET120 lưu riêng.',
        taskIds: ['NET-001'], snapshot: 'Đã kiểm tra công cụ và tài liệu. Chưa mở cổng, nạp firmware hoặc tác động VPS.',
        evidence: [plan130]
      },
      {
        at: '2026-12-26T13:26:07+07:00', title: 'Chốt tiêu chí điều khiển bo thật qua VPS',
        result: 'M2 và M8 yêu cầu quét bằng ESP32, kiểm tra mạng, Telemetry, điều khiển đèn hai chiều qua mạng di động và tự phục hồi khi dùng nguồn độc lập.',
        taskIds: ['NET-001'], snapshot: 'Đã bổ sung tiêu chí. Chưa chạy USB-1 đến USB-5 trên bo.',
        evidence: [plan130]
      },
      {
        at: '2026-12-26T13:32:39+07:00', title: 'Bổ sung kế hoạch chọn Wi-Fi như trên điện thoại',
        result: 'ESP32 tự dò, ưu tiên mạng đã lưu, cho người dùng chọn mạng mới. Web và trang tại chỗ dùng chung cách thao tác. M5 bổ sung W1–W7.',
        taskIds: ['NET-001'], snapshot: 'Cập nhật tài liệu. Chưa sửa firmware, Web hay kiểm thử chuyển địa điểm trên bo.',
        evidence: [plan130]
      },
      {
        at: '2026-12-26T14:01:17+07:00', title: 'Phát hành thử Sora Home 1.3.0 trên VPS riêng',
        result: 'Tích hợp 1b004fc. Web 59/59, API 55/55, cấu hình Wi-Fi tại chỗ 8/8. Đã thử điều khiển đèn mô phỏng, mất mạng và khôi phục, xác minh Web chính giữ hash.',
        taskIds: ['NET-001','V111-008','V111-010','V111-011'], snapshot: 'Chưa merge master. Chờ bo qua USB, Android và iPhone thật, Push và chạy bền.',
        evidence: [preview130,plan130]
      },
      {
        at: '2026-12-26T14:16:21+07:00', title: 'Cập nhật nhật ký và đăng nhập Preview',
        result: '3d59547 trên VPS, Edge HTTPS đạt 6 chiều rộng và đăng nhập bằng mật khẩu. Web 59/59, API 55/55.',
        taskIds: ['V111-008'], snapshot: 'Chờ điện thoại thật. Web gia đình giữ nguyên.',
        evidence: [preview130]
      },
      {
        at: '2026-12-26T14:22:49+07:00', title: 'Rà soát cách viết báo cáo trên hai kích thước',
        result: 'Playwright Edge 390 và 1440, kiểm tra 25 sự kiện, bộ lọc, tìm kiếm và CSV. Ghi nhận mã kỹ thuật, tìm kiếm theo mã và giờ CSV lệch 7 tiếng.',
        taskIds: ['V111-008'], snapshot: 'Chỉ đánh giá, chưa chỉnh sản phẩm. Chờ thử trên điện thoại thật.',
        evidence: [reportUx130]
      },
      {
        at: '2026-12-26T14:35:38+07:00', title: 'Báo cáo tiếng Việt theo khoảng ngày trên Preview',
        result: '43efe65, Web 62/62, API 57/57. Edge xác minh giờ CSV ở 390 và 1440, nhật ký 6 chiều rộng, 13 kích thước trên máy thử.',
        taskIds: ['V111-008'], snapshot: 'Chưa thử điện thoại thật. Nhật ký chỉ ẩn tại chỗ, không xóa dữ liệu.',
        evidence: [preview130,reportUx130]
      },
      {
        at: '2026-12-26T14:54:44+07:00', title: 'Kiểm tra Preview và phân biệt chuyển động với đèn sáng',
        result: 'Playwright Edge 7 kích thước, 6 trang và 8 nhóm cài đặt. Mô phỏng tăng 8 lên 9 lượt, đèn vẫn tắt nhưng nhật ký Nhà báo đã bật.',
        taskIds: ['V111-008'], snapshot: 'Chỉ đánh giá. Chờ sửa và thử bo thật.',
        evidence: [reviewAll130]
      },
      {
        at: '2026-12-26T15:17:13+07:00', title: 'Phát hành Sora Home 1.3.0 trên Web gia đình',
        result: 'ecdce00. Web 64/64, API 57/57, 14 tệp HTTPS khớp, 4 dịch vụ healthy. Trang chính giữ xác thực, không kèm mô phỏng.',
        taskIds: ['V111-008'], snapshot: 'Chưa thử trên ESP32 và điện thoại thật. Chưa cấu hình Push chính.',
        evidence: [family130]
      },
      {
        at: '2026-12-27T14:05:18+07:00', title: 'M1 · Kiểm tra trước khi mở Serial',
        result: 'Windows Get-PnpDevice và arduino-cli board list nhận CH340 COM5, chưa xác định bo. netsh wlan thấy Kinn 2,4 GHz kênh 6 và 5 GHz kênh 52. docker compose ps 4/4 healthy. PostgreSQL max(Timestamp) 16:49:44 ngày 25/12 giờ Việt Nam. HTTPS khớp 211a010c của ecdce00.',
        taskIds: ['NET-001'], snapshot: 'Chưa mở COM, reset, nạp hoặc gửi lệnh. Chưa xác nhận Wi-Fi từ ESP32 hay đạt USB-1.',
        evidence: [plan130,family130]
      },
      {
        at: '2026-12-27T14:19:48+07:00', title: 'Kiểm tra cảm biến mưa qua Arduino IDE',
        result: 'Windows, Serial Monitor COM5 115200 lúc 14:18:22 và 14:19:22 báo mưa và ngoại tuyến. Người dùng xác nhận tấm khô. Chưa đo DO hoặc xác định phiên bản trên bo.',
        taskIds: ['NET-001'], snapshot: 'Không reset, nạp hoặc phát lệnh. Chưa nghiệm thu USB.', evidence: [plan130]
      },
      {
        at: '2026-12-27T14:47:35+07:00', title: 'Đối chiếu lượt thử giàn phơi',
        result: 'Windows Arduino IDE COM5 115200, lọc PowerShell 121 dòng lúc 14:45. Có mưa từ 14:45:09.801, 54 dòng, khô lại 14:45:37.134. Không thấy dấu hiệu reset. Người dùng báo servo không quay.',
        taskIds: ['NET-001'], snapshot: 'Chưa xác định bản nạp, chế độ servo, nguồn hoặc xung IO33. Chỉ đọc log, chưa nghiệm thu.', evidence: [plan130]
      },
      {
        at: '2026-12-27T15:09:13+07:00', title: 'M1 · Sao lưu COM5 và nâng riêng ứng dụng 1.3.0',
        result: 'Đúng bo 16 MB, xác minh bản sao và app 49e7f0e2. Sau khi nạp có 2 hồ sơ, quét 9 điểm phát, lỗi bắt tay Wi-Fi 15.',
        taskIds: ['NET-001'], snapshot: 'Chưa chứng minh điều khiển qua VPS. Không gửi lệnh cơ cấu.', evidence: [usb130]
      },
      {
        at: '2026-12-27T15:28:51+07:00', title: 'COM5 · Hiển thị mã theo bước kết nối',
        result: 'Kiểm tra 9 tình huống chọn trang đạt. Bản sao flash khớp, app LCD mới được xác minh sau ghi. NVS trước nạp có hai hồ sơ hợp lệ, Kinn ưu tiên.',
        taskIds: ['NET-001'], snapshot: 'ROM chờ nạp. Chưa xác minh ứng dụng chạy hoặc kiểm tra màn hình.', evidence: [usb130]
      },
      {
        at: '2026-12-27T15:29:41+07:00', title: 'COM5 · Đã khởi động ứng dụng sau khi rút dây nạp',
        result: 'Serial có 37 mẫu qua hai lượt đọc. Người dùng xác nhận thấy MK AP sau reset. Chưa thấy kết nối Kinn.',
        taskIds: ['NET-001'], snapshot: 'Chờ chuyển trang khi điện thoại tham gia và đăng nhập.', evidence: [usb130]
      },
      {
        at: '2026-12-27T15:34:18+07:00', title: 'COM5 · Kiểm tra sau báo động',
        result: 'Người dùng báo màn hình lỗi ký tự, nhấp nháy sau cảnh báo. 25 mẫu sau sự kiện không báo cháy. Không có dữ liệu tại thời điểm phát sinh.',
        taskIds: ['NET-001'], snapshot: 'Chưa xác định nguyên nhân. Không reset hay tắt báo động.', evidence: [usb130]
      },
      {
        at: '2026-12-27T15:46:05+07:00', title: 'USB-1 · Điện thoại kết nối, Chrome chưa mở được trang',
        result: 'Windows thấy SoraHome 2,4 GHz kênh 6, COM5 ngoại tuyến. Người dùng thấy Ma web và IP khi Chrome báo lỗi.',
        taskIds: ['NET-001'], snapshot: 'Chưa xác minh DHCP trên điện thoại hoặc phản hồi HTTP. Không reset bo.', evidence: [usb130]
      },
      {
        at: '2026-12-27T16:00:02+07:00', title: 'USB-1 · Sửa gửi trang cấu hình trên ESP32',
        result: 'Playwright tái hiện khi trang bị cắt và kiểm tra bản sửa. Nạp riêng ứng dụng d3ec5740, esptool xác minh thành công. Chờ tháo dây nạp và reset, chưa thấy dữ liệu ứng dụng.',
        taskIds: ['NET-001'], snapshot: 'Chưa nghiệm thu USB-1 và kết nối Kinn.', evidence: [usb130]
      },
      {
        at: '2026-12-27T16:01:43+07:00', title: 'USB-1 · COM5 đã gửi trang cấu hình',
        result: 'Ứng dụng chạy lại và ghi đủ 15.734 byte vào socket lúc 16:01:28. Bo còn ngoại tuyến.',
        taskIds: ['NET-001'], snapshot: 'Chờ Chrome hiển thị, đăng nhập và quét mạng qua trang.', evidence: [usb130]
      },
      {
        at: '2026-12-27T16:08:37+07:00', title: 'COM5 · Đúng bo kết nối MQTT và gửi dữ liệu lên VPS',
        result: 'Sau khi nhập Kinn, 65 mẫu từ 16:07:02 tới 16:08:17, không có cảnh báo cháy. Ghi nhận PWM IN và OUT.',
        taskIds: ['NET-001'], snapshot: 'Chưa đo chuyển động, chưa xác nhận SignalR hay điều khiển qua 4G.', evidence: [usb130]
      },
      {
        at: '2026-12-27T16:29:21+07:00', title: 'COM5 · Chỉ dùng điểm phát 4G cố định',
        result: 'Đúng mạng, RSSI -27 dBm. MQTT lúc 16:28:03. VPS nhận 63 mẫu trong hơn 72 giây, không có lần ngắt MQTT trong khoảng kiểm tra.',
        taskIds: ['NET-001'], snapshot: 'Không phát lệnh hoặc thử ngắt điểm phát. Không đánh dấu nghiệm thu toàn luồng.', evidence: [usb130]
      },
      {
        at: '2026-12-28T09:59:08+07:00', title: 'Arduino IDE · Lối tắt bản 4G cố định',
        result: 'Đã kiểm tra đích lối tắt Desktop và đối chiếu sketch với bản dựng Arduino 6f2c28f9 trên Windows.',
        taskIds: ['NET-001'], snapshot: 'Chỉ mở mã nguồn, không kiểm thử hoặc nạp lại thiết bị.', evidence: [usb130]
      },
      {
        at: '2026-12-28T10:06:18+07:00', title: 'COM7 · Ngưỡng cảm biến lửa 170',
        result: 'Fixed4G b16ca22b ghi riêng app và xác minh hash. Giữ thời gian xác nhận 1 giây, giữ báo động 3 giây.',
        taskIds: ['NET-001'], snapshot: 'Chờ người dùng tháo dây nạp và reset. Chưa hiệu chuẩn thực tế.', evidence: [usb130]
      },
      {
        at: '2026-12-28T10:13:18+07:00', title: 'Đối chiếu ngưỡng cháy sau khi chỉnh lên 200',
        result: '309 mẫu Serial, thấp nhất 161, không có cờ báo cháy. IDE build 4M/default khác cấu hình trước.',
        taskIds: ['NET-001'], snapshot: 'Chưa xác minh đủ mẫu 100 ms và ứng dụng đang chạy. Không nạp lại.', evidence: [usb130]
      },
      {
        at: '2026-12-28T10:17:32+07:00', title: 'COM7 · Ngưỡng lửa 230',
        result: 'Xác minh app cũ 200, sao lưu 16 MiB, ghi riêng app 230 theo phân vùng hiện hữu 4M/default, hash đạt.',
        taskIds: ['NET-001'], snapshot: 'Để bo ở chế độ nạp, chờ reset. Chưa xác nhận thực tế.', evidence: [usb130]
      },
      {
        at: '2026-12-28T10:54:40+07:00', title: 'Sora Home 1.4.0 · VPS chính',
        result: 'Web 64/64, API 57/57, Playwright 13 kích thước và 9 cấu hình thao tác. VPS 4/4 khỏe, 14 tệp khớp. Có dữ liệu mới.',
        taskIds: ['NET-001','V111-008','V111-009'], snapshot: 'Chưa điều khiển thật, chưa cài trên máy thật.', evidence: [family140]
      },
      {
        at: '2026-12-28T11:14:12+07:00', title: 'Bỏ tài khoản chung',
        result: 'Đã sao lưu, thu hồi hai máy và xóa tài khoản chung. Phiên cá nhân còn hoạt động. Web 64/64, API 57/57.',
        taskIds: ['V111-009'], snapshot: 'Chờ xác nhận trên điện thoại cá nhân.', evidence: [family140]
      },
      {
        at: '2026-12-28T11:39:03+07:00', title: 'Sora Home 1.4.1 · Phiên và phân quyền',
        result: 'Web 64/64, API 57/57, Edge 22/22. VPS mỗi trình duyệt còn một phiên ghi nhớ, không gửi lệnh thật.',
        taskIds: ['V111-009'], snapshot: 'Chờ xác nhận trên điện thoại thật.', evidence: [family140]
      },
      {
        at: '2026-12-28T11:51:12+07:00', title: 'Sora Home 1.4.2 · Phân quyền và Excel',
        result: 'Web 64/64, API 58/58, Edge 22/22. Excel mở ba trang và in tổng quan một trang. VPS 4/4 healthy.',
        taskIds: ['V111-009'], snapshot: 'Kiểm tra vai trò ở máy thử. Chưa dùng tài khoản thật tải báo cáo hoặc kích hoạt phần cứng.', evidence: [family140]
      },
      {
        at: '2026-12-28T12:01:55+07:00', title: 'Sora Home 1.4.3 · Excel và PDF',
        result: 'Web 64/64, API 58/58, Edge 22/22. Excel ba trang tính và PDF mẫu 8 trang. VPS 4/4 healthy.',
        taskIds: ['V111-009'], snapshot: 'Tệp thử mô phỏng, chưa dùng tài khoản Admin thật.', evidence: [family140]
      },
      {
        at: '2026-12-28T12:09:12+07:00', title: 'Rà soát trước báo cáo 1.4.3',
        result: 'API 58/58, Web 64/64, Edge 13 kích thước và 14 tình huống bổ sung. VPS có dữ liệu mới.',
        taskIds: ['V111-009'], snapshot: 'Chưa nghiệm thu phần cứng. Cần xử lý khóa bơm.', evidence: [review143]
      },
      {
        at: '2026-12-28T21:05:13+07:00', title: 'Duyệt ảnh báo cáo', result: 'Đã kiểm tra 27 ảnh, 16 liên kết nguồn và PDF 10 trang.', taskIds: ['DOC-003'], snapshot: 'Chưa chèn Word, chờ ảnh thực nghiệm.', evidence: [photos143]
      },
      {
        at: '2026-12-28T21:18:30+07:00', title: 'Cập nhật báo cáo Sora Home 1.4.3', result: 'Word và PDF 52 trang, đối chiếu đủ 27 ảnh và 16 liên kết nguồn.', taskIds: ['DOC-003'], snapshot: 'Số liệu mô phỏng có ghi chú. Chưa nghiệm thu phần cứng.', evidence: [photos143]
      },
      {
        at: '2026-12-28T21:40:54+07:00', title: 'Bài thuyết trình DThU', result: 'PowerPoint và Canva có 15 trang chính và 3 trang dự phòng, đủ ghi chú.', taskIds: ['DOC-003'], snapshot: 'Không thay đổi mẫu Canva gốc. Chưa có video demo.', evidence: [photos143]
      },
      {
        at: '2026-12-28T21:48:36+07:00', title: 'Lời cảm ơn cuối bài', result: 'Canva đã lưu lời cảm ơn ở cuối bản hiện có 13 trang.', taskIds: ['DOC-003'], snapshot: 'Trang dự phòng MQTT trước đó không còn trong bản đồng bộ. PowerPoint ban đầu giữ nguyên.', evidence: [photos143]
      },
      {
        at: '2026-12-28T21:56:40+07:00', title: 'Thay nền DThU', result: 'Đã kiểm tra ảnh xem trước của 9 trang.', taskIds: ['DOC-003'], snapshot: 'Chưa lưu. Cần kết nối lại Canva và kiểm tra bản nháp.', evidence: [photos143]
      },
      {
        at: '2026-12-28T21:58:41+07:00', title: 'Rà soát báo cáo Word 1.4.3', result: 'Đã kiểm tra bản sửa 49 trang, giữ 17 bảng và 17 liên kết ngoài.', taskIds: ['DOC-003'], snapshot: 'Chưa có mẫu riêng của khoa. Chưa nghiệm thu phần cứng và video.', evidence: [word143]
      },
      {
        at: '2026-12-28T22:01:19+07:00', title: 'PowerPoint 13 trang với nền DThU gốc', result: 'Đã kiểm tra ảnh trong PPTX và bố cục PDF 13 trang.', taskIds: ['DOC-003'], snapshot: 'Canva được kết nối nhưng chưa có công cụ sửa trong phiên này.', evidence: [photos143]
      },
      {
        at: '2026-12-28T22:04:28+07:00', title: 'Bản Canva với nền gốc DThU', result: 'Đã nhập PowerPoint, xác nhận 13 trang và 13 ghi chú.', taskIds: ['DOC-003'], snapshot: 'Tạo thiết kế riêng, giữ bản trước.', evidence: [photos143]
      },
      {
        at: '2026-12-28T22:12:45+07:00', title: 'Đóng gói 1.4.3 và hiệu đính Word', result: 'Web 64/64, API 58/58. Fixed4G biên dịch với cấu hình mẫu. Đã kiểm tra 16 bảng Word.', taskIds: ['HAND-001','DOC-003'], snapshot: 'Chưa gộp master, chưa nghiệm thu thiết bị.', evidence: [team143, word143]
      },
      {
        at: '2026-12-28T22:13:26+07:00', title: 'Xác minh mã nguồn 1.4.3 trên GitHub', result: 'git ls-remote xác nhận 2c2d521 trên integration/sora-1.4.3.', taskIds: ['HAND-001'], snapshot: 'Không thay đổi master hoặc VPS.', evidence: [team143]
      }
    ]
  };
})(typeof window !== 'undefined' ? window : globalThis);

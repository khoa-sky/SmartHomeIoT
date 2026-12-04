# Quy trình nhóm, worktree và nhánh Git

Đọc [AGENTS](../AGENTS.md), [hợp đồng MQTT/API](MQTT_API_CONTRACT.md) và [tracker](progress/index.html). Mỗi thành viên nhận một phân hệ, một nhánh/worktree chỉ một người hoặc agent ghi; điều phối giữ bảng tiến độ chung.

## 1. Base chung để nhận việc

**Dùng `origin/khoa-sky/team-integration-20261204` làm base.** Nhánh này đã hợp nhất PostgreSQL, server tests, Compose, Web, Mobile, checklist firmware và tài liệu. [Commit nguồn](progress/evidence/integration-2026-12-04/source-commits.json), [kết quả kiểm chứng](progress/evidence/integration-2026-12-04/summary.json).

Master vẫn5bd1209; chưa merge master. Các nhánh feat/* cũ đã có trong lịch sử master. Riêng test/full-project/d51b88e còn11xung đột Web khi mô phỏng, không thuộc lượt tích hợp này.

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

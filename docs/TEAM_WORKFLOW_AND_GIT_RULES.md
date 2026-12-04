# Quy trình nhóm, worktree và nhánh Git

Đây là tài liệu phân công duy nhất. Đọc cùng [AGENTS](../AGENTS.md), [hợp đồng MQTT/API](MQTT_API_CONTRACT.md) và [trang tiến độ](progress/index.html). Mỗi thành viên nhận một phân hệ; người điều phối giữ bảng tiến độ và quyết định tích hợp. Không dùng các báo cáo phần trăm cũ làm bằng chứng nghiệm thu.

## 1. Những gì đang có

Đối chiếu Git/remote ngày04/12/2026: master local và GitHub ở `5bd1209`. Sáu worktree dưới đây cùng base đó; phần mới vẫn chưa commit. Không có nhánh `khoa-sky/plan-*` tương ứng trên GitHub tại thời điểm kiểm tra.

| Vai trò | Checkout hiện có trên máy này | Nhánh đang chứa thay đổi | Phạm vi sở hữu |
| --- | --- | --- | --- |
| Nhóm trưởng / Backend | plan-postgresql | khoa-sky/plan-postgresql | Data/entities/migrations, Program/DI/appsettings/csproj, SmartHome.Postgres.Tests |
| Backend QA | plan-server | khoa-sky/plan-server | SmartHome.Api.Tests; thay đổi Controllers/Services phải phối hợp Backend |
| Vận hành do nhóm trưởng điều phối | plan-deployment | khoa-sky/plan-deployment | Compose, .env.example, runbook local |
| Thành viên2 / Firmware | plan-firmware | khoa-sky/plan-firmware | 1-firmware-esp32 và tài liệu phần cứng/MQTT được giao |
| Thành viên3 / Web | plan-web | khoa-sky/plan-web | Chỉ3-frontend-react và bằng chứng riêng được giao |
| Thành viên4 / Mobile | plan-mobile | khoa-sky/plan-mobile | Chỉ4-mobile-react-native và bằng chứng riêng được giao |
| Điều phối tài liệu/tiến độ | gorgonian | khoa-sky/gorgonian | README, AGENTS, docs, bảng tiến độ và review tích hợp |

Nhóm trưởng có thể quản lý ba checkout Backend/QA/Compose tuần tự. Nếu nhiều người cùng làm backend phải chia file cụ thể; không để hai người sửa Data/Program hoặc cùng một test project.

Các nhánh lịch sử `feat/backend-csharp`, `feat/esp32-wifi-mqtt`, `feat/frontend-web-react`, `feat/mobile-react-native` đã tồn tại. Chúng không phải bản thay thế cho code chưa commit trong các worktree trên. Nhánh Web local còn chậm hơn remote6commit; không reset/force push hoặc lấy nó làm base mới khi chưa đối chiếu.

## 2. Ai nên làm gì tiếp

| Chủ việc | Việc tiếp theo | Đầu ra được kiểm chứng |
| --- | --- | --- |
| Nhóm trưởng | INT-001 review/chuẩn bị tích hợp; INT-002 build/test trên checkout tích hợp; sau đó DB-003/OPS-003 và bảo mật/API/triển khai theo dependency | Diff được review, commit/SHA chuẩn khi được duyệt, log test và thử lưu/đọc/khôi phục DB |
| Firmware | FW-002 thử mạch theo checklist; phối hợp FW-001 bảo mật MQTT | Serial log/video, telemetry/lệnh khớp hợp đồng, offline và kịch bản tự động đạt |
| Web | Xác minh UI với backend test thật; sửa lỗi client được tái hiện, hỗ trợ E2E-001/E2E-002 | Log REST/SignalR/CSV, dedup/reconnect, ảnh/video; Web build/tests vẫn đạt |
| Mobile | Thử trên Android/iPhone hoặc emulator ghi rõ loại; xác minh URL/reconnect/log/chart; hỗ trợ E2E | Log thiết bị và video, kiểm tra30/50mẫu thực tế, helper tests/export đạt; chưa coi bundle là bản cài |
| Cả nhóm | DOC-002 hướng dẫn chạy chung; nghiệm thu LAN rồi khác mạng theo dependency | Hướng dẫn chạy lại được và evidence toàn luồng, không chỉ báo agent đã xong |

E2E-001/E2E-002 là nghiệm thu toàn hệ thống, không ai tự tick chỉ vì phần client của mình đạt. MOB-002 phụ thuộc auth/API-003; MOB-003 đóng gói còn phụ thuộc môi trường backend/OPS-002. Chưa tự mở thêm auth phía client, OTA, redesign hoặc tính năng ngoài phạm vi đã chốt.

## 3. Thành viên làm ngay trên máy có worktree hiện tại

1. Nhóm trưởng chọn một người ghi cho checkout, kiểm tra agent cũ đã idle/dừng và ghi người nhận vào bảng phân công. Chưa bàn giao cho hai người cùng lúc.
2. Mở đúng worktree trong Orca; kiểm tra `git status --short`, `git branch --show-current`, `git rev-parse HEAD` và đọc diff/untracked trước khi sửa.
3. Tiếp tục trên nhánh hiện có để giữ phần chưa commit. Nếu cần tên nhánh mới, chỉ đổi/tạo nhánh sau khi điều phối chốt snapshot; việc tạo nhánh mới ở checkout khác không mang theo dirty files.
4. Không đổi checkout của người khác, không copy .git, không xóa/reset/stash công việc chưa nhận quyền.
5. Lưu bằng chứng riêng; gửi điều phối cập nhật index trước báo cáo cuối.

Một worktree là checkout cục bộ, không phải phòng cộng tác cho nhiều máy. Người dùng chọn model free thì kiểm tra catalog/quota trước khi giao; quy tắc sở hữu file cũng áp dụng cho agent.

## 4. Thành viên dùng máy riêng: bàn giao qua Git

### Nhóm trưởng chuẩn bị trước

1. Dừng người/agent đang ghi phần được giao. Review tracked diff **và untracked**, kiểm tra fingerprint/log cuối vẫn khớp source.
2. Review các file của đúng phân hệ và tài liệu quy tắc cần truyền cho nhóm. Không gom chữ test AnalyticsCard.js hoặc thay đổi ngoài phạm vi vào commit khác.
3. Khi được duyệt commit/push, commit đúng file đã chọn trên nhánh nguồn tương ứng rồi push nhánh đó; ghi SHA seed. Gồm cả utils/tests mới. Không `git add .`, force push hoặc merge master tự động.
4. Công bố nhánh và SHA đã push. Truyền bộ tài liệu chuẩn/AGENTS hiện tại cho seed bằng commit tài liệu được review. Không cho thành viên đoán SHA hoặc dùng master cũ rồi coi đã có PostgreSQL/dedup.
5. Chỉ khi seed có trên GitHub và log khớp, người nhận mới tạo nhánh tiếp tục. Đợt dọn tài liệu này **chưa thực hiện commit/push/tạo seed**, nên đây vẫn là bước chuẩn bị bắt buộc.

### Người nhận tạo worktree và nhánh riêng

Clone repository nếu chưa có, fetch và kiểm tra commit seed do điều phối cấp:
```powershell
git clone https://github.com/khoa-sky/SmartHomeIoT.git
cd SmartHomeIoT
git fetch origin
git show --no-patch --oneline <SHA-seed-da-duoc-xac-nhan>
```

Nếu đã clone thì bỏ hai lệnh clone/cd tương ứng, dùng đúng repository hiện có. Các giá trị trong dấu ngoặc là thông tin điều phối phải cung cấp, không chạy nguyên văn.

Trong Orca thêm/mở repository, tạo Worktree với **Base là SHA seed đúng phân hệ**, tên/nhánh mới riêng của thành viên. Ví dụ tên `tv3-web-reconnect` hoặc `tv4-mobile-device`. Nếu dùng CLI, đọc skill orca-cli và `orca worktree create --help` của phiên bản máy đó; chọn base rõ ràng, không dùng mặc định nếu mặc định là master cũ.

| Thành viên | Seed sau khi đã review/push | Nhánh tiếp tục gợi ý |
| --- | --- | --- |
| Backend | khoa-sky/plan-postgresql (kèm test/Compose qua tích hợp riêng khi đủ điều kiện) | tv1/backend-integration |
| Firmware | khoa-sky/plan-firmware hoặc SHA firmware đã được xác nhận | tv2/firmware-acceptance |
| Web | khoa-sky/plan-web | tv3/web-reconnect |
| Mobile | khoa-sky/plan-mobile | tv4/mobile-device |

Sau khi tạo: đối chiếu SHA/tổ tiên seed, source cần thiết và quy tắc; cài dependency theo lockfile và chạy baseline tests. Không dùng hai máy cùng push một nhánh. Mỗi task tiếp theo có owner/ID/tiêu chí và evidence riêng.

## 5. Quy tắc thay đổi, PR và cập nhật code chung

- Giữ đúng15trường telemetry và5nhóm lệnh LIGHT/PIR_LOCK/SERVO/PUMP/ALARM_TEST. Backend quản lý hợp đồng API; cần đổi endpoint/field thì thông báo các consumer và chốt hợp đồng trước khi code.
- Không coi optimistic state hoặc HTTP200 là xác nhận thiết bị thật đã thực thi; cần telemetry/log tương ứng khi nghiệm thu.
- Trước commit: xem status/diff và file mới; stage từng file đã review; chạy checks phù hợp. PR ghi task ID, thay đổi, SHA/fingerprint, lệnh/kết quả, giới hạn và dependency.
- Nhóm trưởng fetch, review, thử trên nhánh tích hợp riêng; test đạt mới xét merge master. Không gộp theo lời báo xong.
- Cập nhật từ master/nhánh tích hợp khi worktree sạch hoặc phần đang làm đã commit đúng nhánh. Dùng fetch rồi review diff và merge/rebase theo thống nhất; không `git pull origin master` mù vào checkout đang dở.
- Không commit .env, password/token thật, signing key, node_modules, dist, .git hoặc dữ liệu DB. Bản .env.example chỉ chứa mẫu phát triển.

## 6. Tiến độ và kết nối môi trường test

Mỗi thành viên ghi kết quả trong checkout của mình; một điều phối duy nhất hợp nhất `docs/progress/data.js`. Giữ ID, tăng revision, ghi ngày thực tế; todo ngày tham chiếu cùng ID, giữ lịch sử. Không tick mốc chưa có bằng chứng. Xem [quy trình tracker](progress/README.md).

Báo cáo gửi điều phối gồm: task ID, owner/worktree/nhánh, base/head SHA, file đổi (cả file mới), log lệnh/exitcode/pass-fail-skipped, fingerprint và blocker. Nếu task cần backend/thiết bị chưa sẵn sàng, tiếp tục unit/build phù hợp và ghi phần runtime bị chặn.

GitHub chuyển mã nguồn, không chuyển tiếp API. Chạy Mobile/Web với backend khác máy cần URL truy cập được và cấu hình test do điều phối cung cấp. Metro/Expo tunnel không tự public backend. Mỗi người dùng test DB riêng và môi trường/topic test đã thống nhất; không để nhiều backend cùng điều khiển một mạch thật khi chưa phối hợp.

## 7. Kiểm tra merge và bước chuyển giao kế tiếp

Đối chiếu mới nhất: master local/remote5bd1209. Bốn nhánh feat/backend-csharp, feat/esp32-wifi-mqtt, feat/frontend-web-react (remote6960190), feat/mobile-react-native đã có trong lịch sử master. Các nhánh plan-* vẫn cùng HEADmaster, chưa có commit mới chứa dirty files; merge chúng hiện không đưa phần sửa mới vào master. [Audit chi tiết](progress/evidence/merge-readiness-2026-12-04.json).

Nhánh test/full-project còn commit d51b88e chưa vào master; mô phỏng merge có11xung đột Web. Giữ riêng để review nếu cần, không gộp tự động vào phần plan đã kiểm thử.81fingerprint nguồn trong các snapshot đã test vẫn khớp; chưa chạy lại test ứng dụng trong lượt kiểm tra Git này.

Thứ tự tiếp theo cho nhóm trưởng:

1. Review và chốt commit riêng đúng file từ DB, server tests, Compose, Web, Mobile và tài liệu. Bắt đủ untracked; không gom AnalyticsCard.js thử chữ của người dùng.
2. Khi có lệnh thực hiện commit/tích hợp: tạo nhánh tích hợp từ master đã xác nhận; gộp DB + server tests + Compose trước, rồi Web/Mobile, checklist firmware và tài liệu. Không sửa checkout đang dở của người khác.
3. Chạy checks trên chính checkout tích hợp; thử HTTP/PostgreSQL/SignalR/MQTT trong môi trường test riêng. Các log test riêng không thay kết quả tích hợp.
4. Review kết quả rồi mới quyết định merge master/push; công bố commit SHA dùng làm seed cho thành viên, gồm quy tắc và tài liệu hiện tại.
5. Người tiếp theo nhận một nhánh mới từ seed: Backend tiếp tục tính đúng dữ liệu/backup/bảo mật, Firmware thử mạch, Web/Mobile thử backend và thiết bị. TaskID/owner/tiêu chí/evidence đi kèm, theo bảng phân công ở trên.

Lượt kiểm tra này chỉ chuẩn bị review và báo cáo; chưa commit/push/merge, tạo worktree hoặc chuyển giao cho người/agent cụ thể.

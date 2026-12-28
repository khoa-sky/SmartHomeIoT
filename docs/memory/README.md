# Bàn giao giữa Codex và Antigravity

**Khi mở phiên mới**, có thể nói “Tiếp quản công việc hiện tại theo docs/memory/README.md”. Mở checkout chính của SmartHomeIoT trên cùng máy để có cả tài liệu lẫn nhật ký cục bộ. Không cần đợi phiên trước kết thúc bình thường.

## Mở phiên mới

1. Đọc [Bàn giao hiện tại](CURRENT_TASK.md) để biết mục tiêu, quyết định, phiên bản và checkout liên quan.
2. Kiểm tra [Checkpoint tự động](local/CHECKPOINT.md) và [thời điểm quét](local/health.json). Nếu thiếu, chạy `python -I -B scripts/checkpoint.py scan` ở checkout chính. Khi nhiều phiên làm cùng việc, xem các bản ghi trong `local/notes` theo thời gian và tên agent.
3. Đối chiếu [bảng tiến độ](../progress/index.html), `git worktree list`, `git status -sb`, `git diff --stat`, tệp chưa theo dõi và tiến trình đang chạy. Kiểm tra đích trước khi lặp lại thao tác triển khai, ghi dữ liệu hoặc nạp firmware.

Điều phối cập nhật trạng thái mới nhất trong CURRENT_TASK.md và ghi các mốc lịch sử vào [data.js](../progress/data.js). Chỉ sửa README này khi quy trình thay đổi. Không sửa thủ công file do bộ quét tạo hoặc tạo thêm file Markdown theo từng phiên.

## Lớp 1 · Agent ghi mốc

Quy tắc ở [AGENTS.md](../../AGENTS.md) và [.agents/rules/checkpoint.md](../../.agents/rules/checkpoint.md). Cần phiên đọc được quy tắc và thực hiện lệnh. Các checkout cũ chưa có quy tắc mới cần mở kèm hướng dẫn này. Ghi tóm tắt ý định, phạm vi và bước kế tiếp **trước khi sửa**, rồi cập nhật sau từng mốc. Ví dụ PowerShell từ bất kỳ worktree nào của cùng kho:

~~~powershell
$main = ((git worktree list --porcelain | Select-Object -First 1) -replace '^worktree ', '')
$cpScript = Join-Path $main 'scripts/checkpoint.py'
python -I -B $cpScript mark Codex NET-001 start "Kiểm tra luồng Wi-Fi trong WifiSetup.js, chưa deploy" "Đọc mã và chạy kiểm thử"
python -I -B $cpScript mark Antigravity NET-001 test "Ví dụ minh họa, thay bằng kết quả thật" "Đối chiếu bản build trước khi phát hành"
~~~

Thay tác nhân và mã việc đúng thực tế. Không chạy các ví dụ như kết quả thật. Tên tác nhân, mã việc và giai đoạn dùng chữ Latin không dấu, số, gạch dưới hoặc gạch ngang. Nếu chạy song song, dùng tên riêng như Codex-mobile. Mỗi phần mô tả dài tối đa 700 ký tự trên một dòng. Không nhập bí mật kể cả ở dòng lệnh. Bộ lọc chỉ chặn một số mẫu thường gặp.

Ghi chú được lưu riêng trước khi lập chỉ mục. Nếu phiên ngắt ngay sau khi ghi, lượt quét kế tiếp sẽ dựng lại danh sách. Chỉ điều phối sửa tài liệu chung và tracker. Khi kết thúc, ghi rõ việc đã kiểm tra và giới hạn, dùng giai đoạn done cho việc đã xong hoặc blocked nếu cần điều kiện bên ngoài.

## Lớp 2 · Windows tự quét mỗi 5 phút

Chạy dưới tài khoản Windows đã đăng nhập, quyền thường. Có thể đóng Codex và Antigravity. Máy phải đang hoạt động, có Python và Git. Khi máy tắt, ngủ hoặc đăng xuất, không có mốc mới trong thời gian đó. Không cần mạng hay quota AI. Bản script đã cài nằm ở %LOCALAPPDATA%/SmartHomeIoT/checkpoint. Khi sửa script, chạy Install lại sau kiểm thử.

~~~powershell
# Chạy từ thư mục gốc SmartHomeIoT
./scripts/checkpoint-task.ps1 Status
python -I -B scripts/checkpoint.py scan
python -I -B scripts/checkpoint.py show
./scripts/checkpoint-task.ps1 Run
# Khi muốn gỡ lịch, giữ lại dữ liệu
./scripts/checkpoint-task.ps1 Remove
# Cài hoặc cập nhật lại lịch
./scripts/checkpoint-task.ps1 Install
~~~

Mã tác vụ 0 là thành công, 267009 là đang chạy. Nếu health.json cũ hơn 10 phút khi máy đang hoạt động, kiểm tra Status, chạy scan và xem trường errors. Không có tệp cục bộ trên máy mới là bình thường.

| Dữ liệu trong docs/memory/local | Nội dung |
|---|---|
| CHECKPOINT.md | Mốc gần nhất của từng agent, việc và checkout. Kèm tổng số thay đổi và tệp build. |
| notes/*.json | Từng ghi chú có thời gian, HEAD, nhánh, đường dẫn, kết quả và bước kế tiếp. Giữ tới khi chủ máy chủ động dọn. |
| latest.json | Trạng thái gần nhất có thay đổi. Gồm đường dẫn, mã trạng thái Git, kích thước và thời gian sửa. |
| history/*.json | Tối đa 96 lần trạng thái thay đổi. Không tạo bản trùng khi không đổi. |
| health.json | Thời điểm quét, số worktree, số lỗi và dấu nhận diện trạng thái. |

Script đọc các worktree do Git đăng ký và một số đường dẫn đầu ra phổ biến của Web, Android, API, firmware. Không quét thư mục firmware riêng ngoài kho, VPS hoặc nội dung hội thoại. Không đọc nội dung tệp để đưa vào bản ghi. Git có thể đọc tệp để tính trạng thái. Tên đường dẫn và ghi chú vẫn có thể chứa thông tin nội bộ, nên không chia sẻ thư mục local.

**Giới hạn phục hồi.** Đây là nhật ký trạng thái, không phải bản sao mã nguồn. Không thể phục hồi file đã xóa từ metadata, ý định chưa ghi, log chưa lưu hay xác nhận test/deploy chỉ từ tệp build. Không tự chạy AI thay người dùng. Giữ nguyên worktree khi chuyển phiên. Đổi tài khoản Codex trên cùng máy cần quyền đọc cùng checkout. Đổi máy cần chuyển mã và tài liệu đã rà soát qua quy trình Git của nhóm.

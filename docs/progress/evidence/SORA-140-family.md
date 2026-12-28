# Sora Home 1.4.0 · 28/12/2026

Web chính https://smarthome-4ae.duckdns.org/ từ D:/sora130, ecdce00 kèm thay đổi Web/API chưa commit. Giữ nguyên firmware, broker và preview. Cài đặt → Quản lý thành viên → Phóng to mã QR. Mỗi người tự đăng ký, Admin xác nhận tên đăng nhập trước khi duyệt. Tài khoản chung cũ vẫn duyệt máy mới. Giữ MFA của Admin.

## Kiểm chứng

- Windows, npm test 64/64, npm run build với VITE_FIXED_WIFI=true và VITE_SORA_SIMULATION=false. python -X utf8 -B tests/shell.browser.py trên Edge đạt 13 kích thước × 6 trang và 9 cấu hình thao tác dùng dữ liệu thử.
- dotnet test 2-backend-csharp/SmartHome.Api.Tests --no-restore đạt 57/57 trên .NET 10, PostgreSQL 18 thử riêng, SORA_BROWSER_TEST=1, SORA_BROWSER_TEST_KIND=members. MemberBrowser.cjs dùng Edge với API thử, đăng ký, duyệt, đăng nhập, khóa. Kiểm tra 403 khi thành viên gọi API Admin, 401 sau thu hồi và tài khoản khác vẫn dùng được. Đã dừng PostgreSQL thử.
- dotnet publish -c Release --no-self-contained -p:UseAppHost=false. Cùng deps.json với VPS. Chỉ đóng gói DLL, PDB và dist. Caddy validate cần DOMAIN của container và đã đạt. Docker Compose chỉ thay api và web, 4/4 healthy. Hai tài khoản cũ còn đủ. PostgreSQL nhận dữ liệu mới sau deploy, mẫu kiểm tra cách 0,37 giây và không có cờ cháy.
- Edge qua HTTPS đối chiếu 14/14 tệp SHA-256. 320, 390, 1440 px hiển thị đăng ký, Service Worker hoạt động và không tràn ngang. Không xác thực trả 401 ở danh sách thành viên, báo cáo và trạng thái. Mẫu đăng ký rỗng trả 400. Không tạo tài khoản thử trên VPS, chưa thử cài điện thoại thật, điều khiển vật lý, báo cháy hoặc Web Push.

## Vận hành

- Thư mục /opt/sora140-20261228, live.tgz 410e8bd485b4620cb664b5a1f663ab4450de697994c98e4cbec1ca91551b0e33. SmartHome.Api.dll e61f77dc233b111814232e0d9224177339ce8c3e3e802928f971c927cf3b04ab. index.html 2b305724507b15f7aa79a898cd1cc23be4276b9ff9086ccdc7cf8566cae30f0a.
- pg_dump -Fc trước cập nhật, pg_restore -l liệt kê 13 TABLE DATA, chưa phục hồi thử. Docker tag before140 và family140. Không build từ mã cũ VPS. Nếu cần quay lại, kiểm tra đích và chạy rollback.sh trong thư mục trên. Script giữ API mới nếu đã có thêm thành viên do API cũ chỉ chấp nhận hai tài khoản. Không phục hồi đè dữ liệu mới. Kiểm tra lại HTTPS, Caddy, API, broker và thời gian mẫu mới nhất.

## Cập nhật 11h14 ngày 28/12 · V111-009

Thay thế hướng dẫn tài khoản và quay lui bên trên. VPS chính đã bỏ tài khoản chung và hai thiết bị cũ. Chỉ giữ quyền thành viên cá nhân và Admin. Xem thiết bị cá nhân ở Bảo mật, Admin xem theo từng thành viên. Không quay về API family140 hoặc cũ hơn vì các bản đó đòi khóa user để khởi động. Dùng ảnh members140, /opt/sora140-members và bản sao access-before.dump đã kiểm mục lục, không khôi phục đè phiên hiện hành.

npm test 64/64 và dotnet test 57/57 với PostgreSQL 18 tách biệt, gồm khởi tạo lại sau khi xóa user, đăng nhập cũ bị từ chối, quyền cá nhân còn. Edge fixture ở 390/1440 hiển thị máy theo thành viên. 4/4 dịch vụ khỏe, API DLL f10467b46556ad33222cee580fdc369f802003dd1bb09aeb04bfd5700f9b5737, index.html ab98b1827ce89ebac603b199873648325cfc1c0a828debd351936d8903a1eb85. Sau giao dịch còn 0 tài khoản chung, hai tài khoản cá nhân và Admin còn phiên, ESP32 có dữ liệu mới. Chưa kiểm tra giao diện bằng phiên cá nhân trên VPS.

## 28/12 11h39 · V111-009 · 1.4.1

D:/sora130 bản chưa commit. npm test 64/64, build Fixed Wi-Fi. dotnet test SmartHome.Api.Tests --no-restore 57/57 PostgreSQL 18 tách biệt, Edge MemberBrowser, đăng nhập lại vô hiệu hóa token cũ, giữ trình duyệt khác, từ chối API quản trị và thu hồi chéo. Chạy Accounts.sql mô phỏng bốn phiên trong transaction thử còn đúng một phiên ghi nhớ. python -X utf8 -B tests/shell.browser.py đạt 13 kích thước và 9 cấu hình, gồm hủy tưới, giàn và còi. Đã dừng DB thử.

VPS /opt/sora141-20261228 lưu access-before.dump đã kiểm danh mục, chưa thử phục hồi. Docker family141, API DLL 0369aceae6240cbcb789f52e80d065d1e0a733b36220b8e0133415765c0e0136, index 91f2137ab83dd66e2ce6e64cca2754c9c77ab1f796a1cb3d4b5628a17f60c498. HTTPS 14/14 tệp khớp, API quản lý và kết nối trả 401 khi chưa đăng nhập. 4/4 healthy. Hai trình duyệt mỗi bên một phiên ghi nhớ, ESP gửi dữ liệu mới. Chưa thao tác bằng tài khoản thật hoặc gửi lệnh vật lý. Nếu quay lại members140 cần kiểm tra và gỡ index access_v2.one_session_per_device trước khi dùng API cũ vì cách cấp phiên trước đây cho phép trùng. Không khôi phục đè DB.

## 28/12 11h51 · V111-009 · 1.4.2

D:/sora130 chưa commit. Chỉ Admin đặt lại số lần tưới và tải Excel hoặc CSV. Thành viên vẫn xem báo cáo và thử còi. Excel tổng hợp theo kỳ và tối đa 2.000 sự kiện mới nhất, CSV giữ từng lần đo. [Ảnh mẫu từ Excel, dữ liệu thử](SORA-142-sample.png).

npm test 64/64, npm run build Fixed Wi-Fi. dotnet test SmartHome.Api.Tests --no-restore .NET 10 PostgreSQL 18 thử tách biệt, sửa lỗi XML ở lần đầu, chạy lại 58/58. Kiểm tra chặn xuất cả hai định dạng, reset bơm và cho phép thử còi khi broker thử ngoại tuyến. Excel mở ba trang, in tổng quan một trang. python -X utf8 -B tests/shell.browser.py Edge đạt 13 kích thước và 9 cấu hình gồm nút Admin, ẩn chức năng theo quyền, hộp thử còi và tải tệp giả lập. Đã dừng DB thử.

VPS /opt/sora142-20261228 live.tgz 199c01d1db83c432613c84c5864ea11e514cac0591cf60c19c416a216d9716c2. Docker family142, API DLL 41feebdf40b2b52017e518d461ef17f56be3886010f79720639fafaa05af8dbe, index 1850ac1e0b8f637afa60d62e810367a30fd474dc94103f754f0fc076b009465c. HTTPS 14/14 tệp khớp, report và export trả 401 khi chưa đăng nhập. Bốn dịch vụ khỏe, ESP có số liệu mới. Không dùng tài khoản thật hay gửi lệnh vật lý. Nếu quay lại family141 bằng Docker Compose --no-build --no-deps sẽ mất hai hạn chế mới, cần kiểm soát truy cập trước khi thực hiện.

## 28/12 12h02 · V111-009 · 1.4.3

Thay CSV bằng PDF ở Web và API. Admin tải [Excel mẫu](SoraHome-143-demo.xlsx) và [PDF mẫu](SoraHome-143-demo.pdf) dùng dữ liệu mô phỏng. Thành viên chỉ xem báo cáo. Mỗi báo cáo xuất tổng hợp theo ngày đã chọn và tối đa 2.000 sự kiện gần nhất. Không còn tải từng lần đo thô.

D:/sora130 thay đổi chưa commit. npm test 64/64, npm run build với VITE_FIXED_WIFI=true, VITE_SORA_SIMULATION=false. Edge python -X utf8 -B tests/shell.browser.py 13 kích thước, 9 cấu hình thao tác. dotnet test SmartHome.Api.Tests --no-restore trên .NET 10 PostgreSQL 18 tách biệt 58/58 sau sửa lỗi cú pháp Excel, chuyển PDFsharp 6.5.1 lỗi license sang 6.2.4 MIT và sửa cấu hình mô phỏng. Excel mở 3 sheet, in tổng quan 1 trang. PyMuPDF kiểm tra 8 trang tiếng Việt có tiêu đề, không vượt khổ trang. Đã dừng PostgreSQL thử.

VPS /opt/sora143-20261228 live.tgz 93828b8781d81b5c2ac45b511fff807ecec1b3e43ed16ca64cf01c32784fa6cd. Docker family143, API DLL dedcd5d8150bbaa70ed61aea6feb64119b637b5a76558ed8f70bb0ab5a3edada, index 2f5b02c3c42869322332a3ce59840615d497edb2090ec23946f78ba18a104e7f. HTTPS 14/14 tệp khớp, tất cả đường dẫn xuất kể cả CSV trả 401 khi chưa xác thực. DLL đã đối chiếu chỉ còn route export-xlsx và export-pdf. Bốn dịch vụ khỏe, ESP có số liệu mới. Không dùng tài khoản thật. Nếu quay lại family142 bằng Docker Compose --no-build --no-deps cho api và web sẽ có lại CSV thay cho PDF.

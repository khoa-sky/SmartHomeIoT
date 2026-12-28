# Sora Home 1.3.0 · Web gia đình trên VPS

26/12/2026 · V111-008 · [Web chính](https://smarthome-4ae.duckdns.org/) · D:/sora130, integration/sora-1.3.0, ecdce00. Chưa merge master hoặc push. Không nạp bo. Bản Preview cũ giữ nguyên.

## Phạm vi

- Đèn chỉ tự bật khi có chuyển động và đủ điều kiện. Đèn giữ sáng đến khi tắt thủ công. Khóa tự bật vẫn tắt đèn theo firmware. Không có bộ hẹn giờ tắt. Không suy diễn nguyên nhân bật từ chuyển động. Nhật ký đèn dựa trên thay đổi trạng thái thiết bị gửi về.
- Báo cáo và CSV dùng giờ Việt Nam. Bốn nhóm chiếu sáng, tưới, giàn phơi và an toàn. Số lượt chuyển động ở chi tiết và nhật ký chiếu sáng. Mưa được ghi riêng với vị trí giàn. Chỉ tính thay đổi góc đến 15 hoặc 165 độ từ bản này. Không coi đó là xác minh cơ khí. Tách cảnh báo khỏi lượt hoạt động thông thường ở chuông. An toàn có cảnh báo cháy và tình trạng kết nối.
- Bổ sung cột LightOn cho lần đo từ nay. Mẫu cũ để trống. Cộng khoảng giữa mẫu liên tiếp tối đa 10 giây, cắt tại ranh giới ngày. Thời gian sáng là thời gian ghi nhận, không suy ra ở khoảng mất dữ liệu. Chưa phân biệt tự động và thủ công từ 15 trường hiện tại. Nước chỉ là ước tính theo 65 ml mỗi 2,5 giây. Nhật ký tải tối đa 2.000 sự kiện mới nhất trong kỳ.
- Dữ liệu thiết bị cuối khi kiểm tra là 16:49:44 ngày 25/12/2026 giờ Việt Nam. Không có dữ liệu mới để kiểm chứng điều khiển. Web Push chưa cấu hình khóa trên VPS chính. Không lấy cấu hình từ mô phỏng.

## Kiểm tra

Windows, npm test 64/64, Vite build thường với VITE_SORA_SIMULATION=false. dotnet test SmartHome.Api.Tests trên .NET 10 và PostgreSQL 18 riêng đạt 57/57 gồm migration, khoảng mất dữ liệu và qua nửa đêm. Đã dừng PostgreSQL thử. tests/network.browser.py và tests/fire.browser.py đạt các ca giao diện thử. Đã chạy lại bản phát hành cuối qua python -X utf8 -B - với tests/shell.browser.py đọc thư mục phát hành, Edge 13 kích thước × 6 trang và 9 cấu hình thao tác.

Sau triển khai, Playwright Edge qua HTTPS mở trang đăng nhập thật ở 390 và 1440 px, Service Worker kiểm soát trang. 14/14 tệp công khai khớp SHA-256. GET /api/analytics/report không có xác thực trả 401. Không đăng nhập tài khoản nhà. Thử giao diện bằng tài nguyên VPS với API bị thay bằng fixture trong trình duyệt, chặn kết nối hub và lệnh thật. Đạt 13 kích thước × 6 trang cùng luồng 390 và 1440. [Ảnh mẫu 390](family130-report-390.png) và [ảnh mẫu 1440](family130-report-1440.png) dùng dữ liệu thử. Chờ điện thoại thật, ESP32 qua USB và kiểm tra liên tục.

## Triển khai và khôi phục

- Gói /opt/sora-family-130-20261226/live.tgz, SHA-256 8b2e6165919a7265be015bdcbdc1d9c148400bc3de7b04d9f3f99bd30b780ff0. index.html 211a010c6dd7b85f07bcd03261275567ff670ad5e8355c9b2d13d2e3a370aece. sw.js 32d6bfca14489776d8b7aaaa89ee73723144a4d4aa1a3dc08e4425d34aa4531e. SmartHome.Api.dll 74c32925b3cbc974fd6ad70caca3fe8abc2dcf9649ae0c37d0de4a4ebc9116fd. Kiểm tra gói không có nhánh đăng nhập Preview, endpoint mô phỏng hay nhãn dùng thử.
- pg_dump -Fc trước khi cập nhật, pg_restore -l kiểm tra danh mục before.dump, chưa thử phục hồi. Hai tài khoản và 28.882 lần đo trước/sau. Chỉ tạo lại api và web bằng docker compose up --no-build --no-deps --wait. 4/4 healthy. Migrations WebPush và LightingHistory đã áp dụng. Giữ nguyên DB, broker, cấu hình xác thực, hostname, khóa và route cũ. compose.override.yml giữ mạng ngoài cho route cũ.
- Image deploy-api:family130 và deploy-web:family130 được đóng từ gói phát hành. Thư mục mã cũ trên VPS không phải nguồn build hiện hành. Tránh build lại từ cây cũ. Nếu cần quay lui, kiểm tra đích và dùng rollback.sh trong thư mục phát hành, tag before-family130. Không xóa cột hoặc phục hồi DB đè lên dữ liệu mới. Kiểm tra lại HTTPS, Caddy, tài khoản, API, broker và lịch sử.

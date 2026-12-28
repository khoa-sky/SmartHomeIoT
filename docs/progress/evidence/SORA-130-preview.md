# Sora Home 1.3.0 Preview · 26/12/2026

[Kế hoạch tiếp quản](../../PLAN_SORA_HOME_1.3.0.md) · [Web thử](https://preview.smarthome-4ae.duckdns.org/) · [Web gia đình](https://smarthome-4ae.duckdns.org/)

**Phạm vi** NET-001, V111-008, V111-010, V111-011. Mã lưu cục bộ trên nhánh integration/sora-1.3.0 tại D:/sora130, commit 1b004fc. Chưa merge hoặc push. Tích hợp từ các checkout firmware D:/f130, Backend D:/sa130 và giao diện D:/sora130-web. Không mở cổng COM hay điều khiển bo thật.

## Đã kiểm tra

| Môi trường và lệnh | Kết quả |
|---|---|
| Windows, 3-frontend-react, npm ci, npm test, npm run build | 59/59 Node, gồm 4 ca PWA. Build bình thường và build VITE_SORA_SIMULATION=true. Chỉ đưa bản mô phỏng lên hostname thử |
| Python Playwright, Edge 159, tests/shell.browser.py, network.browser.py, fire.browser.py | 13 kích thước × 6 trang, thêm 9 lượt giao diện, 14 ca Wi-Fi và 5 ca cảnh báo với API giả. Kiểm tra trước tinh chỉnh chiều cao trang đăng nhập |
| tests/login.browser.cjs trên Chrome với Vite preview cục bộ | Phát hiện nút thấp trên 320×568. Đã sửa CSS và thêm hạn phiên hợp lệ cho fixture, chạy lại đạt đăng nhập, bố cục và luồng tài khoản |
| tests/portal.browser.py và 1-firmware-esp32/test_web_portal.py, Edge | Cập nhật kịch bản theo nhóm mạng đang dùng và lựa chọn tự nối. 8/8 tổ hợp sáng tối, thêm quét, phân trang, ghép quyền và thu hồi trên giao diện thật với phản hồi mô phỏng |
| Firmware, pwsh verify_firmware_contract.ps1, verify_wifi_setup.ps1, verify_lcd_pairing.ps1 | Ba script đạt. Kiểm tra tĩnh hợp đồng 53 ca. Node test_profiles.mjs và test_lcd_claim.mjs đạt 17 + 15 với CLANGXX từ Android NDK 27.1.12297006, giả lập NVS và thời gian |
| Firmware, Arduino CLI 1.6.0, core ESP32 4.0.0, 16 MB app3M_fat9M_16MB | reported từ agent firmware, probe TLS 1.944.941 byte, RAM tĩnh 69.284. Cảnh báo LiquidCrystal I2C AVR. Không nạp ảnh mẫu. Cần build riêng sau khi xác minh bo |
| dotnet test SmartHome.Api.Tests, .NET 10, PostgreSQL 18 riêng tại loopback | 55/55, không bỏ qua. DB thử riêng tài khoản và Push, đã dừng cluster QA. Kiểm thử gửi Push dùng HTTP giả |
| deploy/preview, python -B -m unittest test_simulator.py | 3/3, hợp đồng 15 trường, 5 lệnh và tình huống giả lập |
| verify_browser.py, Edge 390×844, HTTPS thật, bật Service Worker | Đăng nhập hai bước, đổi đèn mô phỏng hai chiều và trả về ban đầu, thử chuyển động, danh sách Wi-Fi mẫu, tải cài đặt Push, kiểm tra cache tĩnh và trang ngoại tuyến đạt. Chạy lại sau lần cập nhật cuối |
| VPS, gọi API thử đã xác thực, tạm dừng dữ liệu 80 giây | Online trước thử, ngoại tuyến sau 68 giây, trở lại online với thời điểm mới sau khoảng 95 giây. Trạng thái offline của worker đã bật rồi tắt. Chưa xác minh giao thông báo trên điện thoại |

## Phát hành và khôi phục

- Docker Compose riêng tại /opt/sora130. Năm dịch vụ hoạt động. Broker, DB, tài khoản, khóa và mạng thử độc lập. Đã tắt bootstrap. Caddy đang chạy có thêm virtual host và kết nối mạng preview. Không thay image Web chính. Nếu tạo lại container Web chính cần gắn lại route và mạng thử theo D:/sora130/deploy/preview/README.md.
- Kiểm tra HTTPS bằng curl, HTTP 200 và xác minh TLS thành công. Hash trang chính khớp bản trước. SHA-256 trang thử `38e458d88e4594ad282bbe84b4c339e497003fc7c5a7961fa2269308f5fecf78`, sw.js `ca2099ea081d11e62499c472f0a68b593043bc5e8e3aff6587e00e36c0c40fcb`, SmartHome.Api.dll `33a2476ce1bea1a616d551410fb69aada22fdfea044f7ce1be6bba5d91da4966`.
- Bản cuối web-compact.tgz, bản liền trước web-final.tgz. Khi gỡ preview, đối chiếu Caddyfile.before và cấu hình đang chạy, chỉ gỡ route preview, ngắt mạng thử và dừng project sora130. Không xóa dữ liệu hoặc dừng stack chính.
- Tài khoản thử nằm trong tệp riêng ngoài Git trên máy chủ dự án của người dùng. Không dùng tài khoản gia đình. Tại trang chính sau đăng nhập, mở thanh **Chế độ mô phỏng** để thử mưa, PIR, ngừng dữ liệu hoặc mất phản hồi lệnh. Wi-Fi mẫu chỉ chạy trong tab. Không nhập mật khẩu thật.

## Cập nhật V111-008 · 26/12 · 3d59547

Thay thế mốc đăng nhập hai bước và gói Web ở trên cho riêng Preview. Tài khoản web preview dùng mật khẩu trên hệ thống mô phỏng cách ly. Web gia đình giữ nguyên SHA-256 trang chủ qua curl và sha256sum -c live.before. Không thử đăng nhập tài khoản thật.

- Windows, npm test 59/59, npm run build thường và mô phỏng, python tests/shell.browser.py đạt. dotnet test SmartHome.Api.Tests trên .NET 10 và PostgreSQL 18 riêng đạt 55/55. Đã dừng DB thử.
- python deploy/preview/verify_browser.py với thư mục riêng, Edge mới qua HTTPS đạt đăng nhập không OTP. Nhật ký không tràn ở 320, 360, 390, 430, 768, 1440 px. Đã xem ảnh 390 px, thử tìm kiếm, khôi phục đèn giả, Wi-Fi mẫu, cache và trang ngoại tuyến. Chờ xác nhận trên điện thoại thật.
- VPS /opt/sora130, fix1.tgz, 5 dịch vụ chạy. SHA-256 index.html b2adabe6f3abf893b48c5beff1701849dd6abe09ddbbeb7792bae67f116448da, sw.js 2290c4c160710118bae917c248cd04140ad2d4c9ba93f0c11612fa527ff4a0a9, SmartHome.Api.dll e7fd2a9a0b67be9963c79ba7e41bd75380a138f7dcf80d41136b6b6d76125aa3. Nếu cần khôi phục, dừng preview-api, phục hồi api, dist và compose.yaml từ before-fix1.tgz rồi tạo lại riêng preview-api.

## Báo cáo theo ngày · V111-008 · 43efe65 · 26/12/2026

[Máy tính](report-new-overview-1440.png) · [Điện thoại](report-new-overview-390.png) · [Nhật ký](report-new-report-mobile.png) · [Đánh giá trước khi sửa](SORA-130-report-ux.md)

- D:/sora130, integration/sora-1.3.0, chưa merge master. npm test 62/62, npm run build thường và mô phỏng. python -X utf8 -B tests/shell.browser.py chạy Edge 13 kích thước × 6 trang với dữ liệu thử. Lần đầu hết thời gian do tên menu đã đổi, sửa bộ chọn và chạy lại đạt.
- dotnet test SmartHome.Api.Tests trên .NET 10 với ba DB riêng PostgreSQL 18 đạt 57/57. Bao gồm ngày Việt Nam ở ranh giới năm, nhóm 1, 7 và 30 ngày, CSV và câu chữ cảnh báo. Đã dừng DB thử.
- python -X utf8 -B deploy/preview/verify_browser.py với thư mục riêng trên Windows, Playwright Edge HTTPS đạt 320–1440 px, khoảng tùy chọn không có dữ liệu, chặn quá 31 ngày, tìm tiếng Việt có và không dấu, cùng giờ trong CSV ở 390 và 1440, chẩn đoán quản trị, khôi phục đèn mô phỏng, Wi-Fi mẫu, cache và trang ngoại tuyến.
- Báo cáo dùng ngày Việt Nam. Các lần đo được tổng hợp theo 15 phút, giờ hoặc ngày. CSV giữ từng lần đo. Số sự kiện hiển thị và xuất giới hạn ở 2.000 mục mới nhất trong khoảng, bộ đếm tính toàn khoảng. Mỗi lần xem thêm 50 mục. Ẩn nhật ký chỉ có tác dụng trên màn hình hiện tại do máy chủ chưa hỗ trợ xóa. Không ghi nhận nghiệm thu trên điện thoại thật.
- VPS /opt/sora130 dùng API report1 và Web report2. SHA-256 index.html 78fb8a088279cbd0287f3550eb7cd5465dc59f8a9445e326a2255b92321cb813, sw.js 29bad50080652af26a9ec7d488e32f5f4a0c4ff9d89615cf093ad90ee9232031, SmartHome.Api.dll 760f9e7f6095eba56d3dc64281cd0fa01a436d7cf210272e582a9064b4c3a8c5. Trang chủ gia đình khớp live.before. Nếu cần quay lại, dừng riêng preview-api, phục hồi api và dist từ before-report1.tgz rồi khởi động lại preview-api. Không thay cấu hình, DB hoặc MQTT.

## Chưa nghiệm thu

M1–M2, M4–M6 và M8 còn chờ thiết bị. Cần đo hiệu năng thật, cài PWA, thử cập nhật, nhận Push khi khóa màn hình trên Android và iPhone, thử bo theo USB-1–5, W1–W7, H1–H7 và 48 ca đối chiếu. Chưa xác định nguyên nhân sự cố Wi-Fi của bo 1.1.5. Không dùng đèn mô phỏng hoặc giao diện Edge thay bằng chứng vật lý.

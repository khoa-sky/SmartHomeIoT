# Sora Home 1.1.10 · 26/12/2026

[Mở thư viện ảnh](index.html) · [Đánh giá và đề xuất](REVIEW.md) · [So sánh câu chữ](compare.html) · [Thông tin bản phát hành](../NET-001-v120.md)

Mở index.html trong trình duyệt. Lọc theo nền tảng, màn hình và giao diện. Các ảnh đánh số 2, 3… là phần tiếp theo khi cuộn. Ảnh Web dài chụp toàn trang. Ảnh Android giữ nguyên từng màn hình máy ảo.

| Nguồn | Số ảnh | Cách chụp |
|---|---:|---|
| Web máy tính | 38 | Edge 159, cửa sổ 1440 × 900 |
| Web điện thoại | 39 | Edge 159, cửa sổ 390 × 844 |
| Android | 62 | AVD SoraHome_NET001, API 35 x86_64, 880 × 1900–1904 |

Anti lập danh sách trạng thái cần rà soát. Codex chạy trình duyệt và máy ảo, chụp và đối chiếu ảnh. Sáu tab chính đều có ảnh sáng và tối. Các màn hình phụ được chụp theo từng tình huống.

- Web dùng bản dist 1.1.10 tại D:/rw120 đã đối chiếu với VPS, JS index-DzV_of9h.js. Playwright định tuyến API sang dữ liệu mẫu, không có SignalR thật. Vì vậy giao diện có thể đồng thời báo mất kết nối máy chủ và hiển thị dữ liệu ESP32 mẫu. Sáu ảnh ESP32 dùng trang cục bộ NET120 và API mô phỏng, chiều cao 840 px.
- Android có 7 ảnh bắt đầu bằng 0 từ APK phát hành mã 14, gồm đăng nhập, phục hồi và tìm thiết bị. 55 ảnh còn lại dùng App và WifiSetup từ D:/rm120, gói QA riêng với tài khoản, dữ liệu và Bluetooth mô phỏng. Thông tin chủ nhà trong mục quản trị có thể trống. SHA-256 APK QA 088717c25bdb977a734911c066edacb3776f89facfc5a9a9b84188ed15155b3f. Không phát hành gói QA.
- Lệnh chính trên Windows gồm python -X utf8 browser.py, extra.py, more.py, dialogs.py và portal.py tại D:/gallery120, gradlew.bat :app:assembleRelease -I D:/r120.gradle -I D:/gallery120/gallery.gradle -PreactNativeArchitectures=x86_64, adb install -r và adb exec-out screencap -p. Bộ công cụ tạm nằm ngoài kho. Không gửi lệnh cho thiết bị thật.
- python -X utf8 check.py xác minh 139 tệp PNG có SHA-256 riêng, kiểm tra bộ lọc, mở ảnh, chuyển ảnh, phóng to và đóng tại 390 và 1440 px. Không đánh giá độ chính xác của cảm biến qua ảnh. Chưa bao phủ mọi lỗi, quyền hệ thống, mã xác thực, iOS hoặc ghép bo thật.

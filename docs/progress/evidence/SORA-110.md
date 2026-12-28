# Sora Home v1.1.0 · Web và Android ngày 25/12/2026

Đã cập nhật [Web](https://smarthome-4ae.duckdns.org/) và [APK](https://smarthome-4ae.duckdns.org/downloads/SoraHome-Android.apk). Không thay firmware, API, tài khoản hoặc broker. Quản lý Wi-Fi từ xa vẫn tắt.

![Thẻ thiết bị Web với dữ liệu mô phỏng](sora110-web.png)

![Web 390 px và AVD Android 15 với kích thước hiển thị khác nhau](sora110-login.png)

## Kiểm tra

- Windows, Web feat/web-sync-v110 c6710e6 → 8cd11ae. npm ci, npm test 41/41, npm run build (Vite 5.4.21), python -X utf8 tests/network.browser.py 11/11. Bản phát hành index-DgtCPD6O.js và index-Di7a08Cc.css. Đã thử Edge ở 320, 390, 768, 1440 px trên dist và tên miền HTTPS với API giả trong trình duyệt. Cả bốn ảnh mỗi kích thước giải mã thành công, khung 3,2:1, không tràn ngang. Không gửi lệnh.
- Cả 5 ảnh JPEG trên HTTPS trùng SHA-256 với ảnh đóng gói trong Android, gồm đèn, giàn phơi, tưới, an ninh và phòng khách. Chọn ảnh Android và đồng bộ sắc độ lớp phủ. Bố cục đăng nhập thích ứng theo màn hình và tính năng riêng.
- Mobile feat/mobile-account-access 9105658. Gói ARM64 ban đầu không khởi động trên máy ảo vì thiếu libreactnative.so x86_64. Dựng lại từ D:/m/android bằng Gradle 9.4.1, JDK 21, NODE_ENV=production, GRADLE_USER_HOME=D:/g. Không dùng entry QA.

        ./gradlew.bat :app:assembleRelease "-PreactNativeArchitectures=arm64-v8a,x86_64" --max-workers=2 --console=plain -I D:/Android/tmp/sora-vc3-cmake.gradle

- Build đạt, 352 tác vụ. aapt dump badging và apksigner verify --print-certs xác nhận com.khoa2026.smarthomeiot, 1.1.0 (4), chữ ký Android Debug giống v3. APK 52.239.361 byte, SHA-256 92ebf1e0128ca2c9d9666b3c4394777a7003a714cd3e34f0e1ff20c985ad3c1d. adb -s emulator-5584 install --no-incremental -r cài đè v4 cũ, am start -W mở được bản chính trên AVD SoraHome_NET001, API 35. Đã bật mạng cho AVD, kiểm tra đến màn hình đăng nhập. Chưa thử tài khoản thật hoặc cài máy ARM64 thực.
- Web triển khai riêng bằng docker compose up -d --no-deps --no-build web. 4/4 healthy. API system/info xác nhận authRequired và accountAccess. Tải lại APK qua HTTPS, so SHA-256 với base.apk trên AVD và bản build đều khớp. Hai tên tải xuống và hai tệp checksum được cập nhật. Ảnh Docker cũ deploy-web:pre-110-sb74 và APK cũ trong /opt/SmartHomeIoT/sora110.Sb74WAjw/backup. Lưu log cục bộ ở D:/Android/tmp/sync110. Chưa merge master. Khi build lại cần dùng nguồn Web 8cd11ae.

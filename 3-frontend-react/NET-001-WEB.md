# NET-001 · Web · 25/12/2026

## Todo dự án và nhật ký ngày

Nhánh feat/frontend-web-react, nền df7c609. Khi nhận việc, worktree sạch, git diff HEAD release/v1.0.0 -- 3-frontend-react trống. Windows, Node v24.22.3. Mốc ban đầu 30/30 test đạt.

1. WEB-01 · tests/network.test.js và src/services/network.js kiểm tra quyền, SSID, ưu tiên, xác nhận và khôi phục theo ID. Chạy node --test tests/network.test.js.
2. WEB-01 · src/App.jsx, src/components/SettingsView.jsx, NetworkManager.jsx và network.css thêm giao diện trong Cài đặt. Chạy npm test và npm run build.
3. QA-03 · tests/network.browser.py và bộ mô phỏng cùng thư mục, kiểm tra bằng Playwright trên localhost. Xác nhận không có thiết bị giả trong bản phát hành.
4. QA-08 · Ghi kết quả và việc còn chờ cho điều phối. Chưa thay đổi hợp đồng MQTT/API hay bảng tiến độ chung.

## Minh chứng cập nhật · 12:39 UTC+7

- [x] WEB-01 · Giao diện Cài đặt → Kết nối thiết bị → Quản lý Wi-Fi có trạng thái hiện tại, RSSI, lần cập nhật, quét, nhập tay, đổi mật khẩu, lưu dự phòng, thử, ưu tiên, xóa và khôi phục. Chỉ chấp nhận phản hồi đúng mã yêu cầu và thiết bị, giữ mã thao tác đang chờ trong sessionStorage. Giao diện quản lý đang dùng một thiết bị do lớp tích hợp cung cấp.
- [x] WEB-01 · npm test đạt 41/41. Trong đó có 11 test mới kiểm tra phân quyền, giới hạn, thứ tự mạng, mất phản hồi, xác nhận theo ID và HTTPS. Đã tái hiện hai lỗi trước khi sửa, gồm xóa khi thiếu ID và bỏ trạng thái chờ nếu POST 202 rồi GET 503.
- [x] WEB-01 · npm run build đạt. dist/assets/index-C3PpvSCJ.js có SHA-256 3E5B76947913CF0B5E08BBA6BA64520BF25DE628877D77B10E2D90738E7155A0. Kiểm tra không có chuỗi fixture-001, session-test-only, testNetwork, sora-portal-web hay Home-Test trong bundle. Vite cảnh báo chú thích PURE trong SignalR. git diff --check đạt.
- [x] QA-03 · python -X utf8 tests/network.browser.py đạt 11/11 bằng Python Playwright 1.66.1 và Edge 159.0.4402.78. Đăng nhập bằng API giả tại loopback, thử User, ngoại tuyến, cấu hình mặc định khóa từ xa và Admin. Kiểm tra 320, 390, 768 và 1440 px ở hai giao diện, kích thước nút, tràn ngang, dự phòng chờ xác minh, xóa và ưu tiên. Luồng mở rộng ở 320 sáng và 1440 tối kiểm tra quét, sai mật khẩu, quay lui, mở lại sau mất phản hồi, không gửi lại lệnh, thay mạng thành công và kiểm tra mật khẩu ngắn. Ảnh trong %TEMP%/sora-net-web-3qx5wj36.
- [x] QA-03 · python -X utf8 tests/portal.browser.py D:/orca-worktrees/SmartHomeIoT-servo/1-firmware-esp32/SmartHome_ESP32_WiFi_MQTT/SoraPortalPage.h đạt 8/8. HTML thật từ header SHA-256 B8A29535029E7DE5DE6A9B6F8517D4E9420216AC3273B43C96DD593A0B16E804. Playwright giả lập API phiên và đồng hồ. Kiểm tra từ chối mã LCD, đăng nhập, quét, lưu, tra trạng thái, dự phòng, hết phiên, giới hạn 5 phút. Ảnh trong %TEMP%/sora-portal-web-xrfujgr4. Trang nhúng chỉ có CSS sáng ở cả hai tùy chọn màu. Không chứng minh máy chủ C++ đóng SoftAP, từ chối LAN hay bảo mật thật.
- [ ] INT-05 / G01 · Chờ chốt giao thức và lớp mã hóa đầu cuối. Mặc định App không truyền networkTransport. Chưa có khóa, liên kết, API hoặc MQTT thật trong thử nghiệm. Không kết nối endpoint hiện hành bằng payload rõ.
- [ ] G06–G08 · Chờ nghiệm thu trên mạch, trình duyệt điện thoại thật, LAN/SoftAP, tích hợp và duyệt phát hành. Chưa commit, merge hay deploy. Điều phối cập nhật tracker chung.

## Ghi chú tích hợp

src/services/networkHttps.js tách riêng khỏi điểm vào production. createNetworkHttps cần bật rõ ràng, HTTPS cùng origin, session Admin chưa hết hạn, thiết bị trực tuyến đã liên kết, đã xác minh và channel có cùng keyId, deviceId. Dùng seal/open do bên tích hợp cung cấp. Test dùng ký hiệu giả để kiểm tra ranh giới, không chứng minh mã hóa. POST /api/devices/{deviceId}/network/requests chỉ chuyển version, deviceId, requestId và envelope. Khi 202, GET theo requestId. Chỉ trả kết quả sau khi mở envelope và đối chiếu version, deviceId và requestId.

Dữ liệu từ xa dự kiến theo mẫu Mobile ban đầu, gồm activeId và networks với id riêng. Mẫu firmware nội bộ ngày 25/12 hiện dùng SSID, không có ID mạng. Cần thống nhất với điều phối trước khi bật giao diện từ xa. Không ghép trực tiếp hai hợp đồng. Chưa xác nhận có hỗ trợ nhiều thiết bị trên một tài khoản.

TC-23–27, TC-37–48 chỉ được kiểm tra từng phần ở mức mô phỏng. Tất cả ca cần ESP32, MQTT, khóa thật, thử quyền trên backend và đổi mạng thật vẫn PENDING.

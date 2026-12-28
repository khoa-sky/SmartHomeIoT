# Sora Home 1.4.3 · Rà soát trước báo cáo

Ngày 28/12/2026, khoảng 12 giờ 04 đến 12 giờ 09 (UTC+7). Có thể trình diễn Web và dữ liệu trực tiếp. Tạm loại phần chứng minh khóa bơm. Chưa nghiệm thu thiết bị vật lý.

## Việc cần xử lý

1. **Khóa bơm** — Fixed4G, SmartHome_ESP32_WiFi_MQTT.ino dòng 543–555. Khi không có cảnh báo lửa, START có thể xóa khóa, đặt lại số lượt khi đủ 5 và bỏ qua thời gian nghỉ. Đất đủ ẩm cũng tự đặt lại bộ đếm theo thiết kế. DeviceController.cs dòng 76 giới hạn UNLOCK cho Admin, nhưng START vẫn dành cho thành viên. App.jsx dòng 520 chặn khi đang chạy hoặc đang khóa, chưa chặn theo số lượt. Cần kiểm tra tại bo và API, thử lần thứ sáu, lệnh liên tiếp khi đang nghỉ, quyền mở khóa và trạng thái mất kết nối với tải giả. Đây là kết luận từ mã, chưa thử trên bơm thật.
2. **Cảnh báo** — Fixed4G so sánh trung bình 8 mẫu dưới 230 liên tục khoảng một giây. Giá trị bằng 230 chưa đạt điều kiện. Trong hai giờ quan sát có 1.840 bản ghi, mức lửa 2.791–4.095, không có báo cháy. 610 mẫu trong cửa sổ 30 phút sau đó đều ở 4.095. Chưa đủ để kết luận cảm biến tốt hay hỏng. Kiểm tra tiếp xúc dây khi ngắt nguồn và thử có giám sát bằng phương pháp an toàn. Thử còi hai giây chỉ xác minh đường điều khiển còi. Chưa xác nhận thông báo nền, giữ trang mở.
3. **Kết nối** — Firmware Fixed4G dùng điểm phát đã đặt sẵn. public/offline.html vẫn nhắc 192.168.4.1 của bản thiết lập cũ. Không dùng chỉ dẫn đó trong buổi báo cáo. Khi mất Internet, Web không xếp hàng lệnh. API gửi lệnh qua broker chưa tự xác minh cơ cấu đã chuyển động.
4. **Đăng nhập** — Program.cs giới hạn 5 yêu cầu xác thực mỗi phút theo IP. Tránh đăng nhập đồng loạt qua cùng mạng. Khôi phục email đang tắt. Chuẩn bị Authenticator và một tài khoản thành viên đã duyệt. Cài biểu tượng trước khi đăng nhập. Chỉ nhớ đăng nhập trên máy riêng.
5. **Báo cáo** — 465/777 sự kiện trong 24 giờ là chuyển động. Nên tổng hợp theo giờ và ưu tiên thay đổi trạng thái đèn, tưới và cảnh báo. Một lần phát hiện chuyển động không tương đương một lần bật đèn.
6. **Bàn giao** — D:/sora130 có thay đổi chưa commit trên ecdce00. Fixed4G nằm ngoài Git. Cần đóng gói đúng nguồn đã chạy, loại bí mật, ghi phiên bản ứng dụng và firmware riêng. Không dùng tài liệu React Native hoặc bản preview cũ để mô tả bản đang chạy.

## Minh chứng và giới hạn

- Windows, npm test 64/64. dotnet test trên .NET 10 và PostgreSQL 18 riêng 58/58, có kiểm tra tài khoản và phân quyền. Đã dừng cụm thử.
- Playwright Edge với tài nguyên Web từ VPS và dữ liệu mô phỏng, tests/shell.browser.py đạt 13 kích thước × 6 trang và 9 tình huống bổ sung. tests/fire.browser.py đạt 5 tình huống. Không thay thế Safari iPhone hoặc Android thật.
- HTTPS chính, kiểm tra chỉ đọc bằng Edge, Docker và truy vấn PostgreSQL. 4/4 dịch vụ khỏe. SHA-256 rút gọn API dedcd5d8150b, index 2f5b02c3c428 khớp bản cục bộ. API riêng tư trả 401 khi chưa đăng nhập. Bộ nhớ đệm chỉ có 11 tệp công khai. Thử ngoại tuyến và tải lại khi có mạng thành công. Khoảng cách mẫu lớn nhất trong hai giờ là 23,87 giây. Khi kiểm tra lại, mẫu mới nhất cách khoảng một giây.
- [Lần kiểm tra Excel và PDF với dữ liệu mẫu](SORA-140-family.md). Chưa xuất bằng Admin trên VPS trong lần rà soát này. Không nạp bo, không gửi lệnh thật, không thay đổi VPS.

## Trình tự diễn tập

- [ ] Bật điểm phát 2,4 GHz, cấp nguồn ổn định, kiểm tra thời gian cập nhật trên trang chính.
- [ ] Đăng nhập Admin trên máy tính và thành viên trên điện thoại. So sánh quyền xuất tệp và đặt lại lượt tưới.
- [ ] Bật tắt đèn, đối chiếu đèn thật với cả hai màn hình. Ở chế độ chuyển động, tạo chuyển động mới rồi tắt thủ công. Đèn không tự tắt theo thời gian.
- [ ] Nếu thử giàn phơi, dọn vùng chuyển động, chọn tự động và quan sát trực tiếp. Trạng thái lệnh chưa chứng minh vị trí thực.
- [ ] Báo trước khi thử còi. Không dùng lửa thật trong phòng báo cáo.
- [ ] Chọn khoảng có dữ liệu, tải và mở Excel và PDF trên máy trình chiếu. Lưu sẵn bản mẫu dự phòng khi mất mạng.

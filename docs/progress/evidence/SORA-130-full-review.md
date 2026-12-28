# Sora Home 1.3.0 · Rà soát trải nghiệm và cách tính báo cáo

Ngày 26/12/2026 · V111-008 · Mã 43efe65 tại D:/sora130 · [Preview](https://preview.smarthome-4ae.duckdns.org/)

## Phạm vi và bằng chứng

Python Playwright qua python -X utf8 -B - trên Windows, Edge headless, HTTPS, tài khoản quản trị thử. Mở Nhà, Thiết bị, Vườn, An ninh, Báo cáo, Cài đặt và cả 8 nhóm cài đặt. Màn hình cảm ứng mô phỏng 320×640, 390×844, 430×932, 768×1024 và chuột 1024×768, 1440×960, 1920×1080. So sánh scrollWidth và clientWidth ở trang và main, đo vùng bấm, xem chữ và chụp ảnh. Khi đổi từ cảm ứng sang desktop lần đầu menu bị ẩn, chạy lại desktop với ngữ cảnh chuột riêng. Không thấy tràn ngang cấp trang hoặc main. Kiểm tra thêm thông báo và báo cáo giao diện tối. Chưa thử từng thao tác quản trị, điện thoại thật, kết nối bo hay Push.

- [Nhà trên máy tính](audit-130-1440-house.png) · [Mô phỏng chuyển động](audit-130-motion.png) · [An ninh](audit-130-390-safety.png)
- [Chuông ở 320 px](audit-130-notifications-320.png) · [Báo cáo nền tối](audit-130-dark-report.png)

## Phát hiện cần xử lý trước

1. **Nhật ký xác nhận sai trạng thái đèn.** Lúc 14:52 đã thử một lần Chuyển động 10 giây trên Preview. Trước đó đèn tắt, tự bật đang mở. Kiểm tra ở khoảng 2,4 và 6,9 giây thấy chuyển động, ở 13 giây tín hiệu hết. Đèn tắt cả ba lần đọc. Trang Nhà và chuông vẫn báo tự bật. Bộ đếm chuyển động từ 8 lên 9, Báo cáo chỉ ghi phát hiện chuyển động. Sự kiện thử còn trong nhật ký mô phỏng.
2. **Preview chưa mô phỏng đúng firmware.** deploy/preview/simulator.py dòng 28–36 chỉ đổi tín hiệu chuyển động. Trong SmartHome_ESP32_WiFi_MQTT.ino dòng 130–148, 309–323, 541–548, 929–940, đèn tự bật khi có cạnh chuyển động mới, đang tắt, tự động được bật và đã qua thời gian chặn sau tắt thủ công hoặc mở khóa. Sau khi tắt phải quá 5 giây và có cạnh mới. Khóa tự động tắt luôn đèn. Chưa thấy đếm thời gian tự tắt khi hết chuyển động. Không kết luận firmware trên bo đang chạy giống checkout.
3. **Cần tách cảm biến và kết quả.** MqttWorkerService.cs dòng 344–369 gắn câu tự bật dựa vào khóa cảm biến, còn thay đổi đèn ghi riêng. Dùng cách diễn đạt trong ReportText.cs cho Trang Nhà, Thiết bị, Vườn, An ninh, chuông và báo cáo. Chỉ ghi nhận bật hoặc tắt khi có trạng thái thiết bị. Chưa có nguồn xác nhận nguyên nhân bật nên chưa thống kê riêng tự động và thủ công. Không thay hợp đồng MQTT khi chưa thống nhất.
4. **Thiếu dữ liệu bị hiểu thành không xảy ra.** Chọn ngày 01/01/2000 không có lần đo. Nhiệt độ, độ ẩm để trống nhưng tưới, chuyển động, mưa, báo cháy bằng 0, nước 0 ml. Nếu thiếu dữ liệu, hiển thị “Không có dữ liệu” hoặc “Chỉ ghi nhận một phần”. Giữ sự kiện thật nếu có. Không suy ra an toàn khi mất liên lạc.

## Các vấn đề khác

- 47 thông báo chưa đọc đều thuộc Hoạt động, 0 Cảnh báo và 0 Kết nối. Tách huy hiệu cảnh báo khỏi nhật ký thường. Nút đánh dấu đã đọc ở cuối danh sách phải cuộn mới thấy. Đưa lên đầu, nhất là trên điện thoại.
- Vườn → Xem lịch sử mở ALL, đầu danh sách là chuyển động phòng khách. Truyền bộ lọc theo trang, cho phép quay về tất cả. Nhật ký ở các trang vẫn lộ PIR, Servo, góc quay, mã chế độ. Lệnh đã gửi và trạng thái sau đó tách dòng gây hiểu nhầm.
- An ninh dùng ảnh camera cho cảm biến lửa. Dùng hình cảm biến đúng chức năng, tách chuyển động phục vụ đèn khỏi báo cháy. “Có người” nên đổi thành “Có chuyển động”.
- Cài đặt > Bảo mật và Quản lý tài khoản có vùng bấm lịch sử cao 24 px. Nên tăng lên khoảng 44 px. Ở 320 px thanh mô phỏng xuống hai dòng, bộ lọc chuông xuống dòng và nút tải báo cáo chiếm một hàng riêng.
- AnalyticsView.jsx dòng 47–66 vẽ điểm cách đều theo thứ tự, bỏ qua khoảng không có mẫu. Cần chia trục theo thời gian thật, ngắt đường nếu mất dữ liệu. AnalyticsController.cs dòng 75–83 đếm mưa và cháy theo đầu câu tiếng Việt, dễ sai khi đổi cách viết. Nhật ký và CSV chỉ lấy 2.000 sự kiện gần nhất, các bộ đếm tính cả kỳ. Nên phân trang khi vượt giới hạn và phân biệt phạm vi tìm kiếm với toàn bộ kỳ.

## Cấu trúc báo cáo đề nghị

| Câu hỏi của gia đình | Cách tính và trình bày |
|---|---|
| Đèn đã bật bao lâu, còn đang bật không? | Đếm lần chuyển tắt sang bật đã xác nhận. Cộng khoảng sáng có dữ liệu liên tục, cắt đúng đầu và cuối kỳ, không tính khoảng mất liên lạc. Hiện trạng thái cuối kèm giờ. Chỉ thêm số lần tự bật khi có bằng chứng nguyên nhân. |
| Cảm biến có hoạt động không? | Giữ thời điểm và số lượt chuyển động ở chi tiết đèn. Mỗi lần từ không phát hiện sang phát hiện tính một lượt. Không suy ra số người. Không tạo báo động mặc định. |
| Cây được tưới thế nào? | Số lần bơm bắt đầu chạy, thời gian chạy đã ghi nhận, độ ẩm đất và khóa bơm. 65 ml/lần chỉ là ước tính cho chu kỳ đủ 2,5 giây, không phải lượng đo. |
| Mưa có làm giàn thu vào được không? | Ghi mưa và trạng thái giàn riêng. Phân biệt giàn đã ở trong, chuyển vào sau mưa và chưa xác nhận. Không coi góc điều khiển là chứng cứ cơ khí độc lập. |
| Nhà có gì cần xử lý? | Ưu tiên cảnh báo cháy, bơm bị khóa, thiết bị mất kết nối, thời điểm bắt đầu và tín hiệu sau cùng. Phân biệt hết tín hiệu với xác nhận an toàn. |
| Nhiệt độ và độ ẩm thay đổi ra sao? | Giữ nhiệt độ và độ ẩm không khí, độ ẩm đất, min/trung bình/max, thời gian có dữ liệu. Không nối khoảng trống. |

Trình tự đề nghị là tình trạng dữ liệu và việc cần chú ý, hoạt động đèn/tưới/giàn phơi, biểu đồ môi trường, cuối cùng là một nhật ký có lọc. Tránh lặp năm dòng đầu ở hai khối. Trước khi có đủ dữ liệu thời gian sáng, chỉ hiển thị số lần bật đã xác nhận và trạng thái cuối. Đây là đánh giá, chưa sửa sản phẩm.

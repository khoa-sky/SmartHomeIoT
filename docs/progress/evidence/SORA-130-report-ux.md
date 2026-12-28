# Rà soát ngôn ngữ báo cáo Sora Home 1.3.0

26/12/2026 · V111-008 · [Preview](https://preview.smarthome-4ae.duckdns.org/) · [Ảnh máy tính](report-ux-1440.png) · [Ảnh điện thoại](report-ux-390.png)

Playwright Python chạy bằng python -X utf8 -B - với Edge trên Windows, mã tích hợp 3d59547. Đã đăng nhập riêng trên máy tính 1440 × 960 và web cảm ứng 390 × 844, xem 25 sự kiện, thử 3 lựa chọn biểu đồ, 7 bộ lọc, tìm kiếm, mở chi tiết, mở rồi hủy đặt lại và tải CSV ở cả hai kích thước. Chưa kiểm tra trên điện thoại thật. Đây là đề xuất, chưa sửa sản phẩm.

## Nội dung thấy trên cả hai giao diện

| Vị trí và chữ hiện tại | Đề xuất |
|---|---|
| Chế độ mô phỏng · Không điều khiển bo thật | Bản dùng thử · Không điều khiển thiết bị thật |
| Thống kê & Nhật ký, Phân tích dữ liệu & Lịch sử vận hành | Dùng một tiêu đề “Báo cáo và hoạt động”. Bỏ tiêu đề thứ hai |
| Tổng hợp từ dữ liệu đo đạc thời gian thực của mạch Vietduino ESP32 | Preview ghi “Số liệu mô phỏng”. Bản thật ghi thời điểm nhận dữ liệu gần nhất |
| 10 mẫu, 20 mẫu, 30 mẫu | “Số lần đo trên biểu đồ” kèm 10, 20, 30. Có thể ghi khoảng giờ thực tế |
| Xuất báo cáo (.CSV) | Tải báo cáo. Đưa định dạng CSV vào dòng phụ |
| Nhiệt độ trung bình, Độ ẩm trung bình | Nhiệt độ phòng trung bình, Độ ẩm không khí trung bình. Ghi rõ khoảng tính trung bình |
| 28.1°C, 65.5%, 51.7% | 28,1 °C, 65,5%, 51,7% |
| Hoạt động tưới cây, 0 đợt | Tưới cây · 0 lần |
| Lượng nước ước tính: ~0 ml | Ước tính 0 ml. Khi cần giải thích, ghi “Tính theo 65 ml mỗi lần tưới” |
| An ninh & Thời tiết, 5 PIR | Tách “5 lần phát hiện chuyển động”, “0 lần phát hiện mưa”, “0 lần báo cháy”. Không suy ra số người |
| Mưa thu đồ | Lần phát hiện mưa. Bộ đếm ghi nhận mưa, chưa chứng minh giàn đã thu |
| 1. Biểu đồ nhiệt độ, Biến thiên nhiệt độ phòng (°C) | Nhiệt độ phòng (°C) |
| 2. Biểu đồ độ ẩm không khí, Độ ẩm tương đối trong phòng (%) | Độ ẩm không khí (%) |
| 3. Biểu đồ độ ẩm đất, Độ ẩm đất vườn & ngưỡng tưới (%) | Độ ẩm đất (%) |
| 30% Tưới, 40% Ẩm | Mốc tưới 30%, Mốc đủ ẩm 40%. Xác minh quy tắc thực tế trước khi diễn giải thành hành động tự động |
| 4. Lịch sử bật/tắt thiết bị | Hoạt động thiết bị. Phần này còn chứa yêu cầu điều khiển và giàn phơi |
| 5. Lịch sử hoạt động máy bơm | Lịch sử tưới cây |
| Chưa ghi nhận đợt bơm tưới nào trong phiên này | Chưa có lần tưới nào trong nhật ký đang xem |
| 6. Lịch sử cảnh báo an ninh | Chuyển động và báo cháy. Chuyển động thường không nhất thiết là cảnh báo |
| Cảm biến PIR, 14:15:32 • PIR | Chuyển động, 14:15:32 · Cảm biến chuyển động |
| Phát hiện chuyển động của người (PIR: CO) -> Tự động bật sáng Đèn Trắng | “Phát hiện chuyển động.” Chỉ thêm “Đèn phòng khách đã bật” khi có dữ liệu xác nhận |
| Đèn Trắng phòng khách (IO32) đã BẬT SÁNG / đã TẮT | Đèn phòng khách đã bật / đã tắt |
| HE_THONG, WEB_MOBILE, CAM_BIEN_PIR | Hệ thống, Điều khiển từ xa, Cảm biến chuyển động. Bỏ dòng nguồn khi trùng nhãn trên thẻ |
| Đã gửi yêu cầu bật/tắt đèn. Chưa có xác nhận từ thiết bị. | Nhật ký ghi “Đã gửi yêu cầu bật/tắt đèn”. Tách trạng thái hiện tại khỏi sự kiện quá khứ |
| Chi tiết kỹ thuật, broker, [LIGHT = ON/OFF], ESP32, telemetry | Chỉ hiện theo nhu cầu hỗ trợ. Giữ thông điệp gốc riêng cho chẩn đoán |
| Nhật ký sự kiện toàn hệ thống, Hiển thị 25 sự kiện được ghi nhận | Nhật ký hoạt động · 25 sự kiện |
| An ninh & Cháy | Báo cháy. Bộ lọc này chỉ khớp BAO_CHAY |
| Làm mới, Đặt lại nhật ký | Giữ “Làm mới”. Đổi nút thứ hai thành “Xóa nhật ký và đặt lại thống kê” |
| Đặt lại nhật ký hoạt động? … bộ đếm số lần tưới, mưa, PIR và báo cháy về 0. Xác nhận đặt lại | “Xóa nhật ký và đưa số lần tưới, phát hiện mưa, chuyển động và báo cháy về 0?” Nút “Hủy” và “Xóa và đặt lại” |
| Tìm từ khóa sự kiện… | Tìm hoạt động, thiết bị hoặc nguồn… sau khi hỗ trợ tìm theo tên hiển thị |

## Khác biệt giữa hai cách trình bày

- Máy tính dùng hàng nút “Tất cả” và bảng “Thời gian / Danh mục / Nguồn / Chi tiết hoạt động”. Có thể đổi thành “Thời gian / Nhóm / Nguồn / Hoạt động”. Dùng tên tiếng Việt trong cột nguồn.
- Điện thoại dùng danh sách “Tất cả danh mục” và thẻ có dòng “Nguồn · WEB_MOBILE”. Đổi thành “Tất cả hoạt động”, bỏ dòng lặp với tên nhóm. Giữ thời gian và nội dung ở vị trí dễ đọc. Đưa phần hỗ trợ kỹ thuật vào một nơi riêng để tránh lặp trên từng thẻ.
- Hai giao diện đều dùng giờ kèm ngày dạng 14:15:32 26-12. Đề xuất 14:15:32 · 26/12, thêm năm khi cần đối chiếu lịch sử.

## Ba vấn đề ảnh hưởng cách hiểu số liệu

1. Tìm “hệ thống” được 0, “HE_THONG” được 10. Tìm “điều khiển từ xa” được 0 dù bộ lọc cùng tên có 10. “broker” trả 10 và “chuyển động” trả 5. Cần tìm theo tên tiếng Việt đang hiển thị.
2. Chọn 10, 20, 30 chỉ đổi số điểm biểu đồ. Trung bình tính từ tối đa 500 lần đo gần nhất, các bộ đếm cộng dồn riêng. Cần ghi rõ phạm vi từng nhóm.
3. Sự kiện số 25 lúc 14:15:32 ngày 26/12 trên web lại là 07:15:32 trong CSV, lệch 7 giờ và thiếu nhãn múi giờ. Nên xuất theo giờ trên web và ghi rõ múi giờ.

## Tệp CSV từ cả hai giao diện

- “BÁO CÁO THỐNG KÊ & NHẬT KÝ HỆ THỐNG SMART HOME - VIETDUINO ESP32” → “Báo cáo Sora Home”. Ghi rõ dữ liệu mô phỏng.
- “ID”, “Phân Loại”, “Nguồn Kích Hoạt”, “Nội Dung Chi Tiết” → “Mã sự kiện”, “Nhóm”, “Nguồn”, “Hoạt động”. Dùng cùng cách dịch cho PIR, DEN, DIEU_KHIEN và các mã nguồn. Nội dung hiện xuất cả câu lệnh kỹ thuật gốc.
- “LỊCH SỬ ĐO ĐẠC CẢM BIẾN” → “Các lần đo”. “Chỉ Số Lửa (ADC)” và giá trị như 4095 dành cho bản kỹ thuật. “An toàn” → “Không ghi nhận báo cháy”, “Khô” → “Không phát hiện mưa”, “OFF” → “Tắt”, “ON” → “Bật”.

## Tình huống trong mã, chưa xuất hiện trong 25 sự kiện

- PIR bị khóa, KHÓA/MỞ LẠI, Bíp dài, Bíp-Bíp → “Đã tắt/bật chế độ tự bật đèn khi phát hiện chuyển động”.
- CAM_BIEN_MUA, SERVO_SG90, Servo, góc quay, chế độ trong ngoặc vuông, khô ráo sau 2s → “Cảm biến mưa”, “Giàn phơi”, “Phát hiện mưa”, “Không còn phát hiện mưa”. Ghi trạng thái giàn riêng khi đã xác nhận.
- MAY_BOM, BAO_VE_BOM, Đợt …/5 - 2.5 giây + Chớp 2 Đèn Đỏ → “Máy bơm”, “Bảo vệ máy bơm”, “Bắt đầu tưới lần … trong 5 lần”. Giữ cảnh báo khóa bơm và hướng dẫn kiểm tra.
- BAO_CHAY, CAM_BIEN_LUA, ADC, câu gốc khẳng định đã dập lửa → “Báo cháy”, “Cảm biến lửa”. Giữ câu thận trọng hiện có trên giao diện khi hết tín hiệu. Tránh kết luận đã an toàn trong CSV.
- Lệnh SERVO, PIR_LOCK, PUMP, ALARM_TEST và giá trị IN, OUT, AUTO, LOCK, UNLOCK, START, STOP, ON, OFF chỉ cần ở dữ liệu chẩn đoán. Giao diện đã dịch nhiều lệnh, cần dùng cùng cách viết cho tệp tải về.

## Nơi đối chiếu trong mã 3d59547

- 3-frontend-react/src/components/AnalyticsView.jsx dòng 277–335, 348–545, 561–651 và 668–840. App.jsx dòng 850–870. utils/display.js dòng 1–17.
- 2-backend-csharp/SmartHome.Api/Services/MqttWorkerService.cs dòng 336–437. Data/PostgresSmartHomeStore.cs dòng 110–128. Controllers/AnalyticsController.cs dòng 47–64.

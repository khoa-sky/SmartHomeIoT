# DOC-003 · 28/12/2026

Windows, Playwright Edge và bản giao diện 1.4.3 với dữ liệu thử cô lập. Thư mục Downloads/SoraHome-DuyetAnh có Duyet-anh.pdf, Bo-anh/index.html và SoraHome-27-anh.zip. Không đưa ảnh cá nhân vào Git.

Đã kiểm tra document.images trên trang duyệt có 27 ảnh tải được. PyMuPDF kiểm tra 10 trang, 16 liên kết nguồn. ZipFile.testzip() không báo lỗi. 01 là hình mô hình do nhóm gửi. 02–17 là ảnh minh họa từ Hshop và Thế Giới IC. 18–27 là giao diện và bản xuất thử. Ở bước chuẩn bị, chưa chèn ảnh vào Word.

- 02-513.png | Vietduino ESP32 | 4.1 | Bo điều khiển trung tâm | Hshop.vn https://hshop.vn/mach-phat-trien-vietduino-esp32
- 03-58.png | Breadboard 830 lỗ | 4.1 | Bảng cắm thử, chưa xác nhận số lỗ qua ảnh | Hshop.vn https://hshop.vn/test-board-cammb-102
- 04-32.png | Dây nối đực – cái | 4.1 | Ví dụ dây nối, chưa xác nhận chiều dài | Hshop.vn https://hshop.vn/day-cam-breadboard-duc-cai-20cm-cap-det-40-soi-m-f-jumper-wire
- 05-500.png | Relay MKE-M05 | 4.2 | Mạch đóng ngắt một kênh | Hshop.vn https://hshop.vn/mach-dong-ngat-tai-mke-m05-1-relay-module
- 06-501.png | LCD1602 I2C MKE-M07 | 5.1 | Màn hình mẫu, không thể đọc số đo thực từ ảnh tổng | Hshop.vn https://hshop.vn/mach-hien-thi-mke-m07-lcd1602-i2c-module
- 07-669.png | DHT20 MKE-S11 | 4.2 | Cảm biến nhiệt độ và độ ẩm | Hshop.vn https://hshop.vn/cam-bien-do-am-nhiet-do-mke-s11-dht20-i2c-temperature-humidity-sensor
- 08-9.png | PIR HC-SR501 | 5.2 | Phát hiện chuyển động | Hshop.vn https://hshop.vn/cam-bien-chuyen-dong-pir-5v-2
- 09-496.png | LED MKE-M01 | 5.2 | Dòng nhiều màu, mô hình dùng đèn trắng | Hshop.vn https://hshop.vn/mach-led-don-mke-m01-1-led-10mm-rgybw-module
- 10-button.png | Nút nhấn 4 chân | 5.2 | Mẫu 6 × 6 mm, kích thước tham khảo | Thế Giới IC https://www.thegioiic.com/nut-nhan-6x6mm-cao-6mm-4-chan-xuyen-lo
- 11-672.png | Servo SG90+PRO | 5.3 | Biến thể tham khảo của SG90, chưa xác nhận bản PRO | Hshop.vn https://hshop.vn/dong-co-rc-servo-sg90-pro-0-180-loai-tot
- 12-18.png | Cảm biến mưa | 5.3 | Ảnh mô hình ghi MH-RD, chưa xác nhận HS0217V | Hshop.vn https://hshop.vn/cam-bien-mua-2
- 13-11.png | Độ ẩm đất LM393 | 5.4 | Minh họa đầu dò và mạch so sánh | Hshop.vn https://hshop.vn/cam-bien-do-am-dat-2
- 14-679.png | Bơm chìm mini 3–6 V | 5.4 | Cùng loại, chưa xác nhận đúng mã bơm | Hshop.vn https://hshop.vn/dong-co-bom-nuoc-mini-dang-chim-3-6vdc
- 15-509.png | Cảm biến lửa MKE-S04 | 5.5 | Cảm biến hồng ngoại | Hshop.vn https://hshop.vn/cam-bien-lua-hong-ngoai-mke-s04-ir-flame-sensor
- 16-499.png | Còi MKE-M03 | 5.5 | Còi báo trên mô hình | Hshop.vn https://hshop.vn/mach-coi-bao-mke-m03-buzzer-module
- 17-red.png | LED đỏ hai chân | 5.5 | Mẫu 5 mm tham khảo, chưa xác nhận kích thước | Thế Giới IC https://www.thegioiic.com/led-do-5mm-chan-dai
## Sau khi duyệt

Đã tạo bản sao báo cáo 1.4.3 trong Downloads, giữ nguyên Word gốc. Microsoft Word COM cập nhật các mục lục và xuất PDF 52 trang. Python ZipFile.testzip và hashlib xác nhận DOCX hợp lệ với đủ 27 PNG khớp bộ đã duyệt. PyMuPDF kiểm tra 16 liên kết nguồn trong PDF. SHA-256 rút gọn DOCX f807b9e4067c và PDF 5a6098cbd80d. Không đưa tài liệu chứa thông tin cá nhân vào Git. Các hình minh họa và dữ liệu mô phỏng không thay thế nghiệm thu mô hình thật.

## PowerPoint và Canva

28/12/2026 · Sora-Home-DThU.pptx trong Downloads, SHA-256 rút gọn e88011d92e91. Dùng ảnh nền từ mẫu Canva của nhóm. PowerPoint COM xuất PDF và 18 ảnh, kiểm tra BoundHeight và BoundWidth. Canva MCP nhập tệp PPTX thành thiết kế mới. read_design trả 18 trang và 18 ghi chú, đã xem trước 18 ảnh. Chưa quay video.

Canva MCP xác nhận commit sau khi duyệt trang cảm ơn. read_design cho thấy 12 trang đầu và trang cảm ơn số 13. Trang dự phòng MQTT ở cuối trước đó không còn trong bản đồng bộ. Không chỉnh sửa PowerPoint gốc.

28/12 · Đã đối chiếu tài sản nền của mẫu Canva mới trên bản nháp trang 1, 2, 4–10. PDF xem trước trong Downloads chỉ có độ phân giải 600 × 337. Chờ kết nối lại để kiểm tra giao dịch, chỉnh 3, 11–13 và duyệt trước khi lưu.

28/12 · Bản riêng Sora-Home-DThU-13-trang.pptx và PDF trong Downloads. SHA-256 PPTX 5e5b6d2af8f4. Nền 1920 × 1080, 2400 × 1350 và logo 183 × 192 từ bản xuất Canva của nhóm. ZipFile kiểm tra đủ 3 ảnh gốc, PowerPoint COM xuất 13 trang và không phát hiện chữ vượt khung. Đã rà bản xem trước. Chưa cập nhật Canva trực tuyến.

28/12 · Canva MCP import_design_from_url báo thành công với Sora-Home-DThU-13-trang.pptx. read_design xác nhận 13 trang, 13 ghi chú, đã xem 13 ảnh và đối chiếu nội dung. Bản trước được bảo toàn.

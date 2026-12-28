# Rà soát Web Sora Home 1.2.0 · 26/12/2026

[Ảnh Cài đặt trên Edge](review-settings-1440.png) · [Bản thử round120](V111-008-v15.md)

Windows, D:/w12/3-frontend-react nền 8cd11ae, dist/index.html SHA-256 b1aef83306c64679779ef777f53d78cd3e8a0070643287cd65b0f5ce4385a67b. Python 3.12, Playwright, Edge 159.0.4402.78. Chạy python -X utf8 -B D:/qa12/review2.py và review-tab.py cùng thư mục script. Dữ liệu tài khoản và cảm biến giả lập, không gửi lệnh. Lần đầu thiếu mảng thiết bị của tài khoản mẫu, đã bổ sung trước khi đo.

| Chiều rộng | Khối tài khoản | Khối cài đặt | Tọa độ trái bảng thông báo |
|---|---|---|---|
| 320 | 288 | 288 | −102 |
| 390 | 358 | 358 | −102 |
| 768 | 720 | 720 | 277 |
| 1440 | 1288 | 896 | 941 |
| 1920 | 1376 | 896 | 1257 |

## Ưu tiên sửa

1. Mở chuông ở Tổng quan. Bảng 320 px bị cắt bên trái trên hai màn hẹp. Esc và bấm tiêu đề ngoài bảng đều không đóng ở cả 5 cỡ. Header.jsx dùng w-80 và right-0. Giới hạn theo màn hình, hỗ trợ Esc, bấm ngoài và trả tiêu điểm.
2. Tại 390 px đóng menu rồi nhấn Tab từ đầu trang. Bốn nút đầu tiên có cạnh phải âm. Sidebar.jsx chỉ dịch menu ra ngoài. Dùng inert khi ngăn kéo đóng ở màn hẹp, trả tiêu điểm khi đóng. Desktop nên có tên mục, thu gọn được, báo mục hiện tại và nhãn khi dùng bàn phím.
3. SettingsView.jsx giới hạn max-w-4xl riêng khối dưới. Dùng chung khung cho tài khoản và hệ thống, tách Hồ sơ, Kết nối, Giao diện và âm báo, Bảo mật. Giữ quản trị tài khoản theo quyền. Thu gọn dòng phiên bản.
4. Header.jsx dùng hai ký tự đầu và mở Cài đặt khi nhấn. Đề xuất ảnh mẫu hoặc chọn ảnh có xem trước, đổi và xóa. Bỏ tìm nhanh toàn cục, giữ bộ lọc nhật ký. Phân biệt trạng thái kết nối và cảnh báo. Chấm ở chuông đang phụ thuộc có nhật ký, không phản ánh đã đọc. AnalyticsView.jsx mặc định 25 mẫu nhưng nút chỉ có 10/20/30.

Không phát hiện tràn ngang tài liệu khi chuyển trang ở năm cỡ đã đo. Kiểm tra riêng bảng nổi vẫn cần thiết. Mẫu trong chat đã thử nhóm cài đặt và ảnh mẫu ở 320/390/720 px. Đây là đánh giá Web, chưa sửa ứng dụng, thử người dùng, đánh giá Android hay triển khai.

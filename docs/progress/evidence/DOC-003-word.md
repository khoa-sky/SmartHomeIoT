# DOC-003 · Rà Word Sora Home 1.4.3

28/12/2026 · Windows, Microsoft Word 16, Python 3.12. Tài liệu cục bộ trong Downloads/Sora-143-Word, không đưa thông tin sinh viên vào Git.

- Bản gốc 52 trang, SHA-256 bắt đầu bằng f807b9e4067c9338. Bản sửa Sora-143.docx có SHA-256 bắt đầu bằng 10b19bd1838ca509.
- Đã chạy python fix.py, python render.py Sora-143, python audit.py, python render.py Doi-chieu Danh-dau, python verify.py trong thư mục trên. Word cập nhật mục lục và hai danh mục. PDF mới 49 trang, bản đối chiếu 21 trang, bản đánh dấu 53 trang. Không phát hiện trang trắng.
- Giữ 17 bảng, 35 đối tượng vẽ, 42 tệp media khớp nội dung và 17 đích liên kết ngoài. Danh mục có 16 bảng và 24 hình hoặc sơ đồ. Chi-tiet.xlsx có 211 dòng đối chiếu nội dung, kiểu bảng và mục lục cùng 909 dòng định dạng. Đây là số thay đổi, không phải số lỗi độc lập.
- Chưa có quy cách trình bày riêng của khoa. Chưa kiểm tra trực tuyến từng nguồn, chưa nghiệm thu phần cứng hoặc video. Giữ giới hạn TC-06, TC-12 và phân biệt mã Git với Fixed4G.

## Bản Word sau khi duyệt

Sora-143-Bang-mau.docx trong thư mục bàn giao cục bộ. Danh sách thành viên là văn bản thường. Ngoài bảng giữ chữ đen. Kiểm tra bằng python-docx và XML cho thấy 16 bảng được tô màu, toàn bộ đoạn văn ngoài bảng giống bản chữ đen. Không xuất thêm PDF.

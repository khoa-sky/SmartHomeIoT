# Graphify trong SmartHomeIoT

Graphify tạo bản đồ quan hệ mã nguồn để agent tìm đúng thành phần trước khi đọc nhiều file. Cấu hình chung nằm ở `.graphifyrc`, skill ở `.agents/skills/graphify/`, quy tắc Antigravity ở `.agents/rules/graphify.md`. Graph chia sẻ nằm trong `graphify-out/graph.json`; `GRAPH_REPORT.md` và `graph.html` giúp xem tổng quan.

## Cài CLI trên mỗi máy

Graphify cần Python 3.11.5–3.14. `uv` có thể tải Python tương thích vào môi trường riêng:

```powershell
winget install --id astral-sh.uv --exact --scope user
uv tool install graphifyy
graphify --version
```

Mở terminal mới nếu `uv` hoặc `graphify` chưa có trong PATH. Gói chính thức là **`graphifyy`** (hai chữ `y`); lệnh sử dụng là `graphify`. Skill đã được cài theo phạm vi dự án cho agent đọc `.agents/skills/`; Antigravity có thêm workflow `/graphify`. Nếu agent chạy ở máy khác, cần cài CLI trên máy đó.

## Dùng graph tiết kiệm ngữ cảnh

Trong thư mục gốc của **checkout đang làm việc**:

```powershell
graphify query "MqttWorkerService gọi repository như thế nào?" --budget 400
graphify explain "MqttWorkerService"
graphify path "DeviceController" "SmartHomeRepository"
```

Truy vấn nên nêu tên thành phần cụ thể và đặt `--budget` nhỏ. Nếu kết quả bị cắt, thu hẹp câu hỏi trước khi tăng budget. Agent đọc kết quả graph rồi mở đúng đoạn mã nguồn để xác nhận hành vi. Graph không thay thế hợp đồng MQTT/API, test hoặc log chạy thật.

## Khi đổi nhánh hoặc sửa mã

Graph được commit là ảnh chụp từ `team/integration-stage5` tại `08af154` với Graphify `0.9.126`. Các worktree có mã khác nhau phải cập nhật graph **trong checkout của mình**:

```powershell
graphify extract . --code-only
graphify cluster-only . --no-label
```

`--code-only` phân tích AST cục bộ, bỏ qua tài liệu và ảnh nên không gọi API/LLM. `.graphifyrc` ánh xạ firmware Arduino `.ino` sang C++ để hai sketch ESP32 có mặt trong graph. Lượt tạo đầu đã quét 151 file mã, 1.223 node và 2.473 quan hệ. Các tệp cache/trạng thái máy được Git bỏ qua. Không commit graph được tạo từ checkout có dữ liệu nhạy cảm hoặc thay đổi dở ngoài phạm vi được giao.

Graphify giúp giảm lượng mã phải đưa vào ngữ cảnh agent; **không thể bảo đảm làm việc hoàn toàn không tốn token**. Tài liệu Markdown không nằm trong graph code-only nên vẫn cần đọc trực tiếp tài liệu kiến trúc và quy tắc dự án khi công việc yêu cầu.

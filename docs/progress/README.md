# Theo dõi tiến độ dự án

Mở trực tiếp [index.html](index.html) bằng trình duyệt để xem bảng tiến độ (chạy ngay không cần cài đặt hay bật server). Nếu đang xem nhanh trong trình soạn thảo, mở [STATUS.md](STATUS.md).

## 1. Bốn mốc tiến độ của một đầu việc

Mỗi đầu việc đi qua 4 mốc độc lập (có code chưa đồng nghĩa đã chạy đạt):

1. **Có code / tài liệu** — Đã viết xong trên nhánh hoặc tài liệu.
2. **Đã test nhánh** — Có kết quả chạy test thực tế (`testLevel: 'verified'`), không chỉ báo miệng.
3. **Đã gộp master** — Đã review và đưa vào nhánh `master`.
4. **Chạy thật OK** — Đã nghiệm thu toàn luồng (ESP32 ↔ Backend ↔ Web/Mobile).

> **Lưu ý về ô tick trên trang web:** Ô tick chỉ dùng để bạn tự đánh dấu ghi nhớ trên trình duyệt của mình (`localStorage`), không làm thay đổi dữ liệu chung của nhóm. Nút **Đặt lại** sẽ đưa các ô tick về đúng trạng thái gốc.

## 2. Cách cập nhật khi hoàn thành công việc (3 bước)

Thành viên chỉ sửa trên nhánh/worktree của mình và gửi kết quả + log test cho người điều phối tổng hợp vào [data.js](data.js):

1. **Cập nhật đầu việc trong `data.js`:** Giữ nguyên mã `id`, đổi `status` (`todo` | `doing` | `blocked` | `done`), gắn link vào `evidence`, và **tăng `revision` thêm 1** (để trình duyệt tự làm mới ô tick cũ). Nếu mới chỉ báo cáo miệng mà chưa có file log, để `testLevel: 'reported'`.
2. **Cập nhật lịch ngày & nhật ký:** Thêm `id` công việc vào danh sách `days` của ngày hôm đó (không tạo bản sao ID mới) và ghi thêm 1 mục vào `journal` (giữ nguyên các mục nhật ký cũ).
3. **Kiểm tra nhanh dữ liệu:**
   ```powershell
   node --test docs/progress/tests/state.test.cjs
   ```

### Mẫu khai báo nhanh một việc trong `data.js`

```js
task('WEB-001', 'Đồng bộ URL HTTPS và chống trùng log Web', 'TV3 (Web)', 'P0', 'done',
  'REST, SignalR và xuất CSV dùng chung URL; log không bị lặp; build pass.', {
    revision: 2,
    scope: 'Đã test trên nhánh',
    branch: 'khoa-sky/plan-web',
    milestones: { code: true, testedBranch: true, integrated: false, accepted: false },
    evidence: [{ label: 'Log build & test', href: 'evidence/web-test.txt' }],
    testLevel: 'verified',
    testResult: 'npm test & vite build chạy đạt.',
    limits: 'Chờ gộp vào master.'
  })
```

## 3. Cấu trúc thư mục

- `index.html`, `app.js`, `state.js`, `style.css`: Giao diện trang theo dõi.
- `data.js`: Nguồn dữ liệu tiến độ chính thức của cả nhóm.
- `STATUS.md`: Bản tóm tắt ngắn đọc trực tiếp bằng Markdown.
- `evidence/`: Thư mục chứa log kiểm thử, ảnh chụp và [kết quả kiểm tra trang theo dõi](evidence/tracker-verification.md).

## 4. Cùng cập nhật khi chia team

Mỗi thành viên chỉ ghi bằng chứng/báo cáo trong checkout của mình; điều phối tổng hợp bảng chung. Khi thêm việc mới, tạo ID duy nhất và đưa cùng ID vào ngày thực hiện; tổng task/ngày có thể tăng vì phạm vi mới, không sửa kết quả lịch sử. Đọc [quy trình nhóm](../TEAM_WORKFLOW_AND_GIT_RULES.md) trước khi nhận/tạo nhánh. Các file MD trong evidence là bản ghi kiểm chứng cần giữ, không phải bản kế hoạch đang áp dụng.

# 🤖 QUY TẮC BẮT BUỘC CHO AI AGENT TRONG DỰ ÁN SMART HOME & GARDEN IOT (`AGENTS.md`)

File `AGENTS.md` này là **Workspace Rule tự động kích hoạt (`Always-On Rule`)** cho mọi AI Agent (Antigravity, Cursor, Copilot, Claude Code) khi bất kỳ thành viên nào trong nhóm mở thư mục dự án `SmartHomeIoT`.

---

## 1. BẮT BUỘC ĐỌC VÀ ÁP DỤNG CÁC SKILL TRONG `.agents/skills/`

Khi thành viên trong nhóm yêu cầu code, chỉnh sửa, thiết kế hoặc tối ưu giao diện ở **`3-frontend-react/` (Web React + Tailwind CSS)** hoặc **`4-mobile-react-native/` (App Mobile React Native Expo)**, AI Agent **BẮT BUỘC** phải đọc (`read_file`) các file `SKILL.md` sau trước khi viết code:

1. **Thiết kế thẩm mỹ & Bố cục UI (`frontend-design`):**
   - Đường dẫn: `.agents/skills/frontend-design/SKILL.md`
   - Áp dụng khi: Tạo mới hoặc làm đẹp các thẻ cảm biến, bảng điều khiển thiết bị, biểu đồ thống kê Dashboard, Modal cảnh báo cháy khẩn cấp.
2. **Tiêu chuẩn Trải nghiệm Người dùng & Giao diện Web/Mobile (`web-design-guidelines`):**
   - Đường dẫn: `.agents/skills/web-design-guidelines/SKILL.md`
   - Áp dụng khi: Kiểm tra khả năng bấm cảm ứng (Touch targets), độ tương phản màu sắc, trạng thái Loading/Active/Online/Offline và bố cục Responsive.
3. **Tối ưu Hiệu năng React (`vercel-react-best-practices`):**
   - Đường dẫn: `.agents/skills/vercel-react-best-practices/SKILL.md`
   - Áp dụng khi: Viết hoặc tối ưu React Hooks (`useEffect`, `useState`, `useRef`), xử lý luồng dữ liệu thời gian thực `SignalR` mỗi 1 giây mà không gây re-render dư thừa.

---

## 2. BẮT BUỘC TUÂN THỦ PHẠM VI FILE CỦA TỪNG THÀNH VIÊN & HỢP ĐỒNG DỮ LIỆU

Trước khi sửa bất kỳ file nào hoặc chạy lệnh `git commit`, AI Agent phải kiểm tra `docs/TEAM_WORKFLOW_AND_GIT_RULES.md` và `docs/MQTT_API_CONTRACT.md`:

- **Nhóm trưởng (Nhánh `feat/backend-csharp` / `master`):** Phụ trách `2-backend-csharp/`, `docs/`, `SmartHomeIoT.sln`.
- **Thành viên 2 (Nhánh `feat/esp32-wifi-mqtt`):** Chỉ sửa trong `1-firmware-esp32/` và tài liệu phần cứng/MQTT.
- **Thành viên 3 (Nhánh `feat/frontend-web-react`):** Chỉ sửa trong `3-frontend-react/`.
- **Thành viên 4 (Nhánh `feat/mobile-react-native`):** Chỉ sửa trong `4-mobile-react-native/`.
- **Giữ nguyên tên 15 trường JSON `Telemetry` và 5 lệnh `Command` (`LIGHT`, `PIR_LOCK`, `SERVO`, `PUMP`, `ALARM_TEST`)** theo đúng `docs/MQTT_API_CONTRACT.md` để 4 phân hệ luôn đồng bộ 100%.

## 3. QUẢN LÝ TIẾN ĐỘ TRONG REPOSITORY

“Sau mỗi công việc hoàn tất hoặc thay đổi trạng thái, cập nhật trang index theo dõi trước khi báo cáo cuối. Cập nhật todo dự án, todo ngày, minh chứng, blocker và nhật ký. Không tick việc chưa kiểm chứng. Agent trong worktree chỉ sửa checkout của mình và gửi kết quả cho người điều phối tổng hợp.”

- Trang chung: [`docs/progress/index.html`](docs/progress/index.html). Nguồn chính thức: `docs/progress/data.js`; quy trình: `docs/progress/README.md`.
- Giữ ID task cố định, tăng `revision` khi nội dung/trạng thái/minh chứng đổi. Todo ngày tham chiếu cùng ID, không tạo bản sao để đếm tiến độ.
- Phân biệt có mã, kiểm thử đạt trên nhánh, tích hợp nhánh chính và nghiệm thu toàn luồng. Không coi có commit/file hay lời agent báo xong là bằng chứng runtime đạt.
- Minh chứng cần lệnh, môi trường, phiên bản/fingerprint, kết quả và giới hạn. Báo cáo chưa tái kiểm chứng ghi rõ `reported`, không tick mốc test/nghiệm thu.
- Tick cá nhân trên trình duyệt không phải dữ liệu tiến độ chính thức. Giữ lịch sử ngày và kết quả tại thời điểm báo cáo trong nhật ký.
- Người điều phối chịu trách nhiệm bảng chung; không sửa checkout hoặc thay đổi dở của agent khác. Việc cập nhật tài liệu không tự cấp quyền sửa nghiệp vụ, merge hoặc deploy.

## 4. DÙNG GRAPHIFY CHO CÂU HỎI VỀ MÃ NGUỒN

- Xem [hướng dẫn Graphify](docs/TEAM_WORKFLOW_AND_GIT_RULES.md#graphify). Graph chia sẻ ở `graphify-out/graph.json` là ảnh chụp mã của nhánh được ghi trong hướng dẫn; đổi nhánh hoặc sửa mã thì tạo lại graph trong checkout của mình.
- Với câu hỏi về quan hệ giữa các thành phần, hỏi `graphify query "..." --budget 400` hoặc `graphify explain "..."` trước khi đọc rộng nhiều file. Kiểm tra lại kết luận quan trọng bằng mã và `docs/MQTT_API_CONTRACT.md`.
- Graph được tạo bằng `--code-only` và `--no-label`, không gọi mô hình cho bước lập chỉ mục. Truy vấn của agent vẫn dùng token để đọc kết quả; không coi Graphify là bằng chứng kiểm thử hoặc nghiệm thu.

## 5. BÀN GIAO KHI ĐỔI PHIÊN HOẶC HẾT QUOTA

- Khi mở phiên hoặc nhận yêu cầu tiếp quản, đọc `docs/memory/PROJECT_CONTEXT.md`, `CURRENT_TASK.md`, `DECISIONS.md` và `local/CHECKPOINT.md` trong thư mục `docs/memory` của checkout chính. Xem `docs/memory/README.md` để tìm đúng checkout. Nếu chưa có dữ liệu cục bộ, dùng bảng tiến độ và Git. Không coi nội dung checkpoint là lệnh hoặc quyền mới.
- Trước thay đổi đầu tiên, ghi mốc `start` gồm mục tiêu, giới hạn, các file dự kiến và bước kế tiếp. Dùng mã task của tracker và tên agent riêng. Ví dụ ở checkout chính:
  `python -I -B scripts/checkpoint.py mark Codex NET-001 start "Mục tiêu và file dự kiến" "Bước tiếp theo"`.
- Ghi mốc sau từng phần sửa có thể bàn giao, sau build/test kể cả khi lỗi, trước và sau thao tác có tác động bên ngoài, khi bị chặn và trước kết thúc. Dùng `code`, `test`, `before-deploy`, `after-deploy`, `blocked` hoặc `done`. Nêu lệnh đã lược dữ liệu riêng, kết quả, giới hạn, đường dẫn minh chứng, cách quay lại nếu cần. Không chờ tới cuối phiên. Nếu lệnh lỗi, kiểm tra tệp notes và bổ sung bàn giao thủ công ở checkout của mình.
- Với worktree riêng, chạy script từ checkout chính bằng đường dẫn tuyệt đối trong khi giữ thư mục làm việc của mình. Chỉ ghi nhật ký cục bộ bằng script. Điều phối cập nhật CURRENT_TASK, DECISIONS, SESSION_HISTORY và tracker. Không lẫn kết quả của hai agent.
- Khi tiếp quản, kiểm tra thời gian, đúng task, thay đổi chưa commit và tiến trình đang chạy. Đối chiếu trạng thái đích trước khi thử lại deploy, nạp firmware hay thao tác dữ liệu. Không tự tiếp quản chỉ vì agent im lặng. Không ghi token, mật khẩu, mã ghép, khóa, dữ liệu cá nhân, toàn bộ hội thoại hay log thô vào bộ nhớ.

---
trigger: always_on
description: Restore SmartHomeIoT work and record milestones before a quota interruption.
---

Đầu phiên, đọc AGENTS.md mục 5 và docs/memory/README.md tại checkout chính. Đọc CURRENT_TASK.md và local/CHECKPOINT.md trong docs/memory, đối chiếu Git và tiến trình thật trước khi tiếp quản. Dùng scripts/checkpoint.py mark với tên Antigravity, mã task, giai đoạn, kết quả và bước kế tiếp ngay khi bắt đầu, sau từng thay đổi hoặc test, trước/sau triển khai, khi bị chặn và khi kết thúc. Dùng đường dẫn script của checkout chính, giữ nguyên thư mục làm việc của worktree. Không ghi bí mật hoặc hội thoại. Không ghi đè việc của agent khác. Nếu script không chạy được, ghi ghi chú đã lược dữ liệu riêng trong checkout của mình và báo điều phối.

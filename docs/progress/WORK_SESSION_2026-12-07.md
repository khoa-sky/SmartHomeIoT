# Phiên chuẩn bị triển khai Internet — 07/12/2026

**Nhánh điều phối:** `khoa-sky/stage6-integration-20261207`, tạo từ Stage6 `99722d8` (đã chứa lịch sử Stage5). `master` vẫn ở `5bd1209`. Mọi kết quả dưới đây là trạng thái giao việc, chưa phải nghiệm thu.

| ID | Worktree / model OpenCode miễn phí | Việc giao | Điều kiện kiểm tra |
| --- | --- | --- | --- |
| OPS-004 | `stage6-broker` / DeepSeek V4.1 Flash Free | Broker Mosquitto trên cùng VPS: TLS, tài khoản riêng, ACL; chỉ sửa `deploy/` | Compose hợp lệ; probe MQTT TLS/ACL cho phép và từ chối; commit, không có secret thật |
| OPS-003 | `stage6-db` / Flint 40B Free | Backup/restore PostgreSQL và kiểm tra migration; chỉ sửa backend và `scripts/` | Restore DB trống, kiểm đếm dữ liệu/ID, backend tests, commit |
| WEB-002 | `stage6-web` / MiMo V2.6 Flash Free | Rà soát Web HTTPS/WSS, đăng nhập/reconnect không cần mạch; chỉ sửa Web | Test/build và kiểm tra lỗi tái hiện, commit nếu có thay đổi |
| MOB-004 | `stage6-mobile` / HY4 Flash Free | Rà soát Expo Go URL HTTPS, auth/reconnect, test/export và checklist 4G; chỉ sửa Mobile | Test/export, checklist và giới hạn chưa có điện thoại/mạch, commit |

**Điều phối:** chờ worker hoàn tất, đọc diff/commit, chạy lại test cần thiết, rồi mới đưa commit đạt vào nhánh tích hợp. Không merge `master` trong phiên này. Nếu model miễn phí hết quota, thử model miễn phí khác trước; chỉ dùng Codex/Antigravity cho vấn đề khó hoặc review. Không có phần cứng tại chỗ nên MQTT client mô phỏng chỉ chứng minh giao thức, không chứng minh ESP32 thật.

**VPS:** người dùng đã có Ubuntu 24.04, 2 CPU/4 GB/30 GB và `smarthome-4ae.duckdns.org`. Mật khẩu root từng xuất hiện trong ảnh đã được người dùng báo đổi. SSH key công khai đã cung cấp; chờ người dùng thêm vào VPS rồi mới kiểm tra truy cập. Chưa đăng nhập, cài Docker, deploy hoặc thử 4G. Secret thật không lưu trong repo.

**Thứ tự sau khi có kết quả:** review từng nhánh → tích hợp → kiểm thử bản ghép → kiểm tra SSH/VPS → triển khai thử và smoke test HTTPS/API/MQTT mô phỏng → ghi log/giới hạn → đợi ESP32 thật để nghiệm thu đủ 5 lệnh, cảm biến và an toàn.

# Kiểm chứng chuẩn bị giai đoạn 6 — 05/12/2026

**Checkout:** `khoa-sky/stage6`, base `e1886bc` từ nhánh tích hợp stage5. Các thay đổi giai đoạn 6 hiện ở checkout này; chưa merge `master`, chưa có VPS/domain/broker riêng. Không xem bản build hoặc lời người dùng xác nhận mạch hoạt động như nghiệm thu 4G.

**Fingerprint SHA256 sau thử:** `SmartHomeAuth.cs` `79c3da12e9c601c5c4450a7660f759aa902c431d74a545e35c8ecd96626a4d23`; `Program.cs` `5265cf0e1c9fb57ef7370b2e4dfe3394706d3c34e2cc3e637c41abdf622f8add`; `MqttWorkerService.cs` `078ea7a907c6660149c6b037dcb935c6426cf0f352074fd4d1b8e8cfcc7ec2f5`; firmware `.ino` `ee9fc4152de1a492ac9e1f8bf723aa35b562c5fe1b042c61f0104706f1536bb3`; Web `App.jsx` `e6f159bc1aabd85b2d63d49fa4a394afbbcd7714a205d5437c4c5b20f7837d54`; Mobile `App.js` `4c61ecb68111976dad76c2faa1ee2070c4ae534c2cad755466acec6d6def4264`; Compose `2f9722c2248ecb4f65c361b906f5b0732826b9763f32b9cdde5a5a73e7dc4350`.

## Kết quả đã chạy trên Windows / PowerShell

| Lệnh | Kết quả | Giới hạn |
| --- | --- | --- |
| `dotnet test 2-backend-csharp/SmartHome.Api.Tests/SmartHome.Api.Tests.csproj --nologo --verbosity quiet` | 38/38 pass; build .NET 10 không cảnh báo/lỗi | Kiểm thử controller/mock, không thay cho thiết bị thật |
| `pwsh -NoProfile -File scripts/verify-auth-local.ps1` | REST không token 401; sai mật khẩu 401; viewer đọc 200/điều khiển 403; operator gửi khi broker offline 503; SignalR negotiate không token 401/có token 200; CORS chỉ trả origin đã cho phép; lần đăng nhập vượt giới hạn trả 429 | Chạy local HTTP, auth bật, JSON store và broker giả cổng 1; chưa thử HTTPS/WSS trên Internet |
| `pwsh -NoProfile -File scripts/verify-mqtt-tls-local.ps1` | Backend kết nối MQTT TLS `broker.emqx.io:8883`; `brokerConnected=true` | Chủ động chỉ đọc; không nhận telemetry mới trong cửa sổ thử, chưa xác nhận tài khoản/ACL riêng hay ESP32 TLS |
| `npm test` và `npm run build` trong `3-frontend-react` | 19/19 test pass (gồm header token), Vite production build thành công | Chưa mở giao diện Web ngoài mạng với server công khai |
| `npm test` trong `4-mobile-react-native` | 19/19 test helper pass (gồm header token) | Chưa đăng nhập hoặc điều khiển bằng điện thoại trên 4G |
| `npx expo export --platform android/ios` | Cả hai xuất bundle Hermes thành công | Bundle Expo không phải APK/IPA; `--platform all` lỗi vì dự án không cài React Native Web, không ảnh hưởng mục tiêu Android/iOS |
| `arduino-cli compile --fqbn esp32:esp32:esp32` | ESP32 core 3.3.12 compile thành công: mặc định 78% flash/15% RAM; với `secrets.h` giả bật TLS 80% flash/15% RAM | File secrets giả đã xóa sau compile; chưa nạp firmware mới, chưa thử CA/cert/broker thật. Có cảnh báo thư viện LiquidCrystal I2C khai báo kiến trúc AVR |
| `docker compose --env-file deploy/.env.example -f deploy/compose.yml config --quiet` | Cấu hình Compose hợp lệ | Chưa chạy stack Production vì chưa có domain, VPS và secret thật |
| `docker compose --env-file deploy/.env.example -f deploy/compose.yml build --pull` | API .NET 10 và Web/Caddy image build thành công | Chưa chạy container Production hoặc xin chứng chỉ HTTPS thật |
| `docker run --rm -e DOMAIN=home.example.com deploy-web caddy validate --config /etc/caddy/Caddyfile` | `Valid configuration` | Chỉ kiểm tra cú pháp proxy, chưa thử kết nối WebSocket hay cấp chứng chỉ |
| `node scripts/verify-integration-api.cjs` với PostgreSQL 16 tạm `127.0.0.1:55443`, MQTT giả `127.0.0.1:1` | Postman 13/13 request và 27/27 assertion đạt; sau restart cả hai lượt kiểm tra tiếp đều exit 0 | API thật + DB tạm, không gửi lệnh tới mạch; [log/lifecycle](stage6-command-2026-12-05/api-lifecycle.json). Container tmpfs đã dừng |
| `graphify extract . --code-only`, `graphify cluster-only . --no-label`, truy vấn `SmartHomeAuth` | Graph cập nhật 1337 node/2599 cạnh/91 cụm, truy vấn thấy mã auth và controller | Một số file cấu hình/top-level không có symbol AST; graph không thay runtime test |

## Quan sát LAN trước khi sửa mã

Trong môi trường kiểm thử PostgreSQL 16 tạm, backend nhận telemetry ESP32 qua MQTT công khai, lưu 19 readings, REST/history/summary và SignalR negotiate phản hồi. Lệnh `LIGHT OFF` rồi `ON` từ REST đi qua broker và telemetry mới phản ánh trạng thái; 2 log điều khiển được lưu. Đây chỉ là **một phần luồng LAN**, chưa có thao tác Web/Mobile thật, chưa thử lửa/mưa/bơm/servo trong lượt này. Container PostgreSQL tạm dùng tmpfs và backend tạm đã dừng sau thử.

## Thay đổi kỹ thuật và rủi ro còn lại

- REST lệnh trả `202` sau khi ghi MQTT QoS 0 vào socket; trả `503` khi không gửi được. Giao diện nói “đã gửi, chờ thiết bị cập nhật”; chưa có ID lệnh/ACK và bộ đếm quá hạn nên API-002 chưa đạt đủ tiêu chí.
- Production buộc JWT Bearer cho API/SignalR và phân quyền operator; CORS giới hạn HTTPS origin, login có rate limit. Token 30 phút ở bộ nhớ Web/Mobile; chưa thử hết hạn thực trong phiên WebSocket dài hoặc quản lý refresh token. Không có server công khai để thử HTTPS thực.
- Backend/firmware đã có cấu hình MQTT TLS và tài khoản riêng. Firmware compile nhưng chưa nạp với CA/cấu hình broker riêng; `FW-001` chưa được nghiệm thu.
- Docker Compose/Caddy/API/PostgreSQL cấu hình hợp lệ, nhưng chưa chạy Production. Cần tên miền, VPS, broker riêng có ACL và secret; sau đó kiểm thử WSS, 4G, tự phục hồi và sao lưu/khôi phục.
- `npm audit` thấy Web 1 high/1 moderate trong Vite/esbuild và Mobile 1 critical/3 moderate trong cross-spawn/Expo toolchain. Chưa cập nhật dependency trong lượt này; cần rà soát trước phát hành ứng dụng độc lập.
- Người dùng báo phần cứng đã hoạt động bình thường sau lỗi cảm biến lửa, nhưng không có log/video toàn bộ kịch bản mới trong lượt này. Không tick FW-002/E2E-001.

# Sora Home 1.3.0 Preview

Từ bản gia đình 1.3.0, chỉ khi biên dịch API riêng cho mô phỏng mới dùng tùy chọn MSBuild `-p:DefineConstants=SORA_PREVIEW`. Bản bình thường không chứa nhánh đăng nhập thử.

Bản thử chỉ có dữ liệu mô phỏng, không nối bo thật. Dùng đúng checkout tích hợp `D:/sora130` và xem hướng dẫn USB trong checkout điều phối. Không chuyển khóa hoặc dữ liệu giữa hệ thống thử và hệ thống gia đình.

## Trạng thái triển khai 26/12/2026

- HTTPS riêng tại https://preview.smarthome-4ae.duckdns.org/. Web thật vẫn dùng hostname cũ. Thư mục thử trên VPS là `/opt/sora130`, project Compose `sora130`.
- Năm dịch vụ gồm preview-static, preview-api, preview-db, preview-broker và simulator. Broker TLS riêng, topic preview/telemetry và preview/command. Không có cổng công khai cho DB, MQTT hoặc simulator. Không có lệnh chuyển sang broker thật. API đã tắt Network__Enabled. Wi-Fi trong giao diện chỉ mô phỏng trong bộ nhớ của tab.
- Caddy hiện hành có thêm virtual host thông qua reload và kết nối mạng sora130_edge của container web. Không sửa image Web 1.2.1. Nếu **tạo lại** container web chính, kiểm tra lại mạng và route. So sánh Caddyfile hiện hành trước khi ghép riêng block preview từ Caddyfile.preview. Không dùng bản cũ ghi đè cấu hình mới.
- Chạy `docker compose ps` trong đúng thư mục preview. Xác minh HTTP 200 ở `/api/system/info`, `/manifest.webmanifest`, `/sw.js`, tài khoản thử, thời gian Readings tăng và Web chính còn hoạt động. Không xuất env, thông tin đăng nhập hoặc log thô.
- Dữ liệu thử phát mỗi giây. Theo dõi dung lượng bằng `df -h /` và kích thước DB trong kỳ thử. Khi kết thúc thử, tắt stack riêng theo quy trình dưới. Không dùng bộ này làm nguồn dữ liệu nhà thật.

## Chạy kiểm thử

Từ 3-frontend-react chạy npm ci, npm test. Chỉ khi build mô phỏng mới đặt biến môi trường VITE_SORA_SIMULATION=true trước npm run build. Bản tích hợp thật phải bỏ biến đó hoàn toàn và kiểm tra không có mã preview trong bundle. Không dùng dist còn lại của lần build trước.

Từ deploy/preview chạy `python -B -m unittest test_simulator.py`. Trên máy người phụ trách, `python -B verify_browser.py <thư-mục-riêng>` yêu cầu Playwright, Edge và tài khoản thử đã khởi tạo. Lệnh thử đăng nhập bằng mật khẩu, kiểm tra nhật ký ở 6 chiều rộng, thay đổi đèn giả hai lần, mô phỏng PIR, kiểm tra Wi-Fi và trang ngoại tuyến. Chỉ bật Preview__PasswordOnly cho tài khoản web preview trên tên miền thử với broker và topic riêng, Push mô phỏng và Network tắt. Tắt cờ và tạo lại preview-api để yêu cầu OTP trên trình duyệt mới.

## Tái tạo khi cần môi trường hoàn toàn mới

1. Chỉ dùng init_private.py với thư mục mới ngoài Git, ACL chỉ cho người vận hành. Không chạy lại cho DB đang có. Dùng tên miền thử đã xác minh. Giữ khóa và tệp đăng nhập ở nơi riêng.
2. Publish SmartHome.Api .NET 10 Release vào thư mục api và build Web mô phỏng ra dist. Chuyển đúng các tệp deploy/preview, api, dist và cấu hình riêng .env, api.env vào thư mục thử riêng được bảo vệ. Đặt quyền 600 cho hai tệp môi trường. Không đưa các tệp đó vào build context.
3. Trên VPS có Docker Compose, openssl và kho chứng chỉ máy chủ, chạy `sh prepare.sh` một lần, `docker compose config -q`, sau đó `docker compose up -d --build`. Xác minh 2 tài khoản trong DB mới, đổi Accounts__Bootstrap thành false và gỡ các biến tạo tài khoản ban đầu cùng mã dự phòng khỏi api.env trên VPS. Tạo lại riêng preview-api và xác nhận đăng nhập trước khi mở route.
4. Chỉ dùng publish-route.sh khi chưa mở route và cấu hình live trùng cấu hình đã kiểm tra. Script xác minh file, lưu bản trước và kiểm tra Caddy trước khi reload. Xác minh TLS và hash trang chính trước/sau.

## Quay lui

- Nếu chỉ lỗi Web preview, phục hồi web.tgz đã kiểm tra thay cho web-final.tgz trong /opt/sora130 và kiểm tra lại tài nguyên cùng Service Worker. Khi cập nhật, thông báo trình duyệt tải bản mới.
- Muốn gỡ preview, đối chiếu file đang chạy với Caddyfile.preview. Nếu vẫn giống, dùng bản Caddyfile.before đã lưu để validate và reload Caddy trong container web chính, đồng thời khôi phục tệp trong container. Nếu đã khác thì chỉ gỡ block của hostname preview sau khi đối chiếu.
- Ngắt container web chính khỏi sora130_edge, dừng riêng project thử bằng `docker compose -p sora130 stop` trong /opt/sora130. Giữ volume và dữ liệu, xác minh dịch vụ chính. Không dừng Compose sản xuất.

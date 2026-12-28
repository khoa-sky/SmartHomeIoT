# Sora Home 1.4.3 · Bàn giao ngày 28/12/2026

**Nhánh nhóm cần lấy là `integration/sora-1.4.3`.** Đây là bản tập hợp Web, API, firmware và tài liệu để review. Chưa gộp vào `master` và chưa chốt nghiệm thu trên thiết bị thật.

[Commit mã nguồn 2c2d521](https://github.com/khoa-sky/SmartHomeIoT/commit/2c2d5217fa4a811635b139b9adacaf9778a2deb6) đã được đối chiếu với GitHub bằng `git ls-remote`.

## Mở đúng phiên bản

Nếu đang có thay đổi dở, mở một thư mục riêng từ thư mục chứa kho Git. Chọn tên thư mục mới chưa tồn tại.

```powershell
git fetch origin
git worktree add --detach ../sora-review-143 origin/integration/sora-1.4.3
Set-Location ../sora-review-143
git log -1 --oneline
```

Muốn sửa mã, tạo nhánh cá nhân từ bản vừa lấy bằng `git switch -c ten-nhanh-cua-ban`. Xem [phân công và quy trình Git](docs/TEAM_WORKFLOW_AND_GIT_RULES.md).

## Đang dùng gì

| Thành phần | Hiện trạng |
| --- | --- |
| [Web Sora Home](https://smarthome-4ae.duckdns.org/) | React 1.4.3 dùng chung trên máy tính và điện thoại. Có thể thêm vào màn hình chính dưới dạng PWA. React Native và APK cũ được giữ để đối chiếu. |
| Máy chủ | ASP.NET Core trên .NET 10, PostgreSQL, MQTT và SignalR. Bản ghi ngày 28/12 cho biết VPS chạy family143. Lần đóng gói này không thay đổi VPS. |
| Tài khoản | Mỗi người dùng tài khoản cá nhân đã duyệt. Thành viên xem báo cáo và thử còi. Chỉ quản trị viên được đặt lại lượt tưới và tải Excel hoặc PDF. CSV đã được gỡ. |
| [Firmware trình diễn](1-firmware-esp32/Fixed4G/SmartHome_ESP32_WiFi_MQTT/) | Fixed4G dùng điểm phát Wi-Fi 2,4 GHz cấu hình sẵn. Ngưỡng lửa dưới 230 liên tục khoảng một giây, lấy trung bình tám mẫu. Chưa hiệu chuẩn thực địa. |
| [Firmware có cổng cấu hình](1-firmware-esp32/SmartHome_ESP32_WiFi_MQTT/) | Biến thể riêng có chọn mạng, ngưỡng lửa 15. Không dùng hướng dẫn mở cổng cấu hình cho bản Fixed4G. |

Khi chuẩn bị Fixed4G, sao chép `secrets.example.h` thành `secrets.h` trong cùng thư mục và điền cấu hình được cấp riêng. Giữ tệp thật ngoài Git. Không nạp lại bo chỉ để xem mã. Xem [hợp đồng MQTT và API](docs/MQTT_API_CONTRACT.md) trước khi thay đổi 15 trường dữ liệu hoặc năm lệnh điều khiển.

## Việc cần làm trước buổi bảo vệ

1. **Firmware và API** cùng xử lý trường hợp lệnh START tự đặt lại số lượt và bỏ khóa tưới. Thử TC-06 và TC-12 với tải giả, gồm lệnh lặp khi đang nghỉ, mất mạng và phân quyền mở khóa. Tạm thời không trình diễn bơm thật.
2. **Phần cứng** kiểm tra dây và phản hồi cảm biến có giám sát. Thử còi chỉ xác nhận đầu ra. Trong hai giờ quan sát trước đó có 1.840 mẫu và không thấy tín hiệu lửa dưới ngưỡng.
3. **Web và kiểm thử** đối chiếu đèn trên mô hình với trạng thái hiển thị sau khi bấm nút vật lý và sau khi gửi lệnh từ Web. Thử cài PWA, thông báo nền trên Android và iPhone thật. API nhận lệnh chưa chứng minh thiết bị đã thực hiện.
4. **Nhóm trưởng** kiểm tra video dự phòng, mẫu báo cáo của khoa, duyệt nhánh và ghi nhận nghiệm thu trước khi chốt phiên bản. File Word có thông tin sinh viên được bàn giao riêng.

## Kết quả chạy lại khi đóng gói

| Kiểm tra | Kết quả trên Windows |
| --- | --- |
| Web trong `3-frontend-react` | `npm ci`, `npm test` đạt 64/64, `npm run build` đạt với `VITE_FIXED_WIFI=true` và `VITE_SORA_SIMULATION=false`. |
| API | `dotnet test 2-backend-csharp/SmartHome.Api.Tests` đạt 58/58 trên .NET 10 với PostgreSQL 18 thử nghiệm, không bỏ qua ca nào. |
| Firmware | Cả hai biến thể đạt 53/53 kiểm tra tĩnh mỗi bản. Fixed4G biên dịch với cấu hình mẫu, dùng 85% bộ nhớ chương trình. Thư viện LiquidCrystal I2C cảnh báo tương thích AVR. Chưa nạp bo trong lượt này. |
| Công cụ | Portal giả lập qua Playwright đạt. Ba kiểm tra mẫu giao tiếp và năm kiểm tra công cụ bàn giao đạt. |

Để chạy lại đủ kiểm thử API, dùng ba cơ sở dữ liệu PostgreSQL cục bộ trống, riêng biệt. Đặt `SORA_ACCESS_TEST_DB`, `SORA_PUSH_TEST_DB`, `SORA_REPORT_TEST_DB` lần lượt trỏ đến `sora_test_access`, `sora_test_push`, `sora_test_reports`. Không dùng dữ liệu VPS. Kiểm tra số ca bị bỏ qua nếu thiếu biến môi trường.

## Tài liệu đối chiếu

- [Tiến độ của nhóm](docs/progress/index.html) và [nhật ký công việc](docs/memory/CURRENT_TASK.md). Mở trang HTML từ bản tải về để xem bảng tương tác.
- [Kết quả triển khai 1.4.3 và tệp báo cáo mẫu](docs/progress/evidence/SORA-140-family.md) cùng [các giới hạn đã ghi nhận](docs/progress/evidence/SORA-143-review.md).
- [Nhật ký kiểm tra ESP32](docs/progress/evidence/SORA-130-COM5.md) và [lịch sử hiệu đính Word](docs/progress/evidence/DOC-003-word.md).

Các ghi chú trước thời điểm đóng gói mô tả Fixed4G nằm ngoài Git. Nhánh này đã bổ sung mã nguồn Fixed4G, chỉ giữ cấu hình thật trên máy riêng.

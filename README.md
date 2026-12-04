# Smart Home & Garden IoT

Dự án gồm firmware ESP32, backend C#/.NET, Web React và Mobile React Native/Expo. ESP32 trao đổi với backend qua MQTT; Web/Mobile gọi REST API và nhận cập nhật qua SignalR.

## Bắt đầu từ đây

| Cần biết | Tài liệu chính |
| --- | --- |
| Hiện trạng, todo, blocker, nhật ký | [Trang tiến độ](docs/progress/index.html), mở trực tiếp bằng trình duyệt |
| Tóm tắt kết quả đang có | [Hiện trạng](docs/progress/STATUS.md) |
| Thành viên nhận phần việc, worktree và nhánh nào | [Quy trình nhóm và Git](docs/TEAM_WORKFLOW_AND_GIT_RULES.md) |
| Kiến trúc, luồng hoạt động, yêu cầu nghiệm thu | [Đặc tả hệ thống](docs/SYSTEM_SPECIFICATION.md) |
| 15 trường telemetry, 5 nhóm lệnh, REST/SignalR | [Hợp đồng MQTT/API](docs/MQTT_API_CONTRACT.md) |
| Đấu nối ESP32 | [Sơ đồ chân](docs/HARDWARE_PINOUT.md) |
| Cách cập nhật tiến độ | [Hướng dẫn tracker](docs/progress/README.md) |
| Quy tắc cho agent | [AGENTS.md](AGENTS.md) |

## Hiện trạng cần hiểu trước khi code

Mốc kiểm tra ngày04/12/2026: master ở `5bd1209`. Các sửa PostgreSQL, Compose, server tests, Web và Mobile đã được kiểm thử trong các worktree `plan-*`, nhưng **chưa commit/push/tích hợp master**. Tạo nhánh mới từ master lúc này sẽ có bản nền, không tự nhận các thay đổi chưa commit.

Đã có bằng chứng12/12 repository tests PostgreSQL,38/38 controller tests,15/15 Web tests và build,18/18 Mobile helper tests và export Android/iOS. Xem [báo cáo ngày](docs/progress/DAY_RESULT_2026-12-04.md). Chưa nghiệm thu ESP32/điện thoại thật hoặc toàn luồng khác mạng. Bundle Expo chưa phải APK/IPA. Số task hoàn thành không phải tỷ lệ chất lượng sản phẩm.

## Chạy đúng checkout

Chạy lệnh trong thư mục của worktree đang nhận, không mặc định đường dẫn máy khác. Đọc phiên bản .NET/Node/Expo trong project và lockfile; không tự nâng framework để sửa môi trường.

Backend bản nền trên master:
```powershell
dotnet run --project 2-backend-csharp/SmartHome.Api
```

Bản nền lưu JSON; mã PostgreSQL hiện ở `plan-postgresql`. Bản Compose ở `plan-deployment` dùng `127.0.0.1:5433`, DB/user `smarthome`. Runbook đã kiểm chứng nằm trong [bằng chứng Compose](docs/progress/evidence/machine-a-compose-2026-12-04/RUNBOOK.md). Đặt Storage/ConnectionStrings trong cùng phiên shell khi chạy bản PostgreSQL; dotnet không tự đọc .env. Các phần này cần được review/tích hợp trước khi có một checkout chạy chung.

Web, từ thư mục `3-frontend-react` của đúng worktree:
```powershell
npm ci
npm run dev
```

Mobile, từ thư mục `4-mobile-react-native` của đúng worktree:
```powershell
npm ci
npx expo start
```

Dùng Expo Go/dev client tương thích phiên bản project. Điện thoại cần truy cập được cả Metro và backend. Backend mặc định cổng5000; Vite thường5173. Dùng IP LAN của máy chạy backend khi thử cùng mạng, hoặc URL test truy cập được đã được điều phối cung cấp. Expo tunnel không tự đưa backend lên Internet.

Firmware: mở sketch WiFi/MQTT trong `1-firmware-esp32`, cấu hình Wi-Fi và nạp bằng công cụ phù hợp. Dùng [hợp đồng MQTT/API](docs/MQTT_API_CONTRACT.md) và [checklist phần cứng](docs/progress/evidence/firmware-checklist-snapshot.md) khi kiểm thử.

## Làm việc nhóm

Mỗi thành viên sở hữu một phân hệ, mỗi nhánh/worktree chỉ một người hoặc agent ghi. Nhóm trưởng quản lý tích hợp và bảng tiến độ chung. Trên cùng máy có thể tiếp quản worktree hiện có sau khi bàn giao người ghi; trên máy riêng phải nhận commit/nhánh đã push. Chi tiết và các bước chuẩn bị seed nằm trong [quy trình nhóm](docs/TEAM_WORKFLOW_AND_GIT_RULES.md).

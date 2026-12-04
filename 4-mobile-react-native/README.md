# Mobile React Native / Expo

Phân hệ Mobile kết nối backend qua REST và SignalR để giám sát, điều khiển và xem lịch sử Smart Home. Phiên bản Expo/React Native/React lấy từ [package.json](package.json) và lockfile của đúng checkout; hướng dẫn SDK51 cũ đã được thay bỏ.

## Nhận đúng phần việc

Đọc [quy trình nhóm/worktree](../docs/TEAM_WORKFLOW_AND_GIT_RULES.md) trước khi code. Mã URL/dedup/chart mới đã kiểm thử ở plan-mobile (nhánh khoa-sky/plan-mobile), chưa commit/push/tích hợp master tại mốc04/12/2026. Worktree mới từ master không tự có phần thay đổi này.

## Chạy phát triển

Từ thư mục4-mobile-react-native của worktree đã nhận:

```powershell
npm ci
npx expo start
```

Dùng Expo Go/dev client tương thích project; cấu hình URL backend mà điện thoại truy cập được. IP Metro và IP backend có thể là hai máy khác nhau. Expo tunnel không tự public backend.

## Bằng chứng và phần còn lại

[Báo cáo ngày](../docs/progress/DAY_RESULT_2026-12-04.md) ghi18/18 helper tests và export Android/iOS đạt trên plan-mobile; đây không phải APK/IPA hoặc nghiệm thu điện thoại thật. Chart30/50 mới được đối chiếu tĩnh, chưa đo FPS. Tiếp theo cần thử thiết bị, reconnect, nhật ký và kết nối với backend test theo phân công.

[Trang tiến độ chung](../docs/progress/index.html) do điều phối tổng hợp. Giữ tên15trường và5nhóm lệnh theo [hợp đồng MQTT/API](../docs/MQTT_API_CONTRACT.md). Lệnh test/export chỉ dùng khi project/scripts của checkout đó đã có; không coi kết quả nhánh khác là kết quả máy mình.

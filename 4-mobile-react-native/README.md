# Mobile React Native / Expo

Phân hệ Mobile kết nối backend qua REST và SignalR để giám sát, điều khiển và xem lịch sử Smart Home. Phiên bản Expo/React Native/React lấy từ [package.json](package.json) và lockfile của đúng checkout; hướng dẫn SDK51 cũ đã được thay bỏ.

## Nhận đúng phần việc

Đọc [quy trình nhóm/worktree](../docs/TEAM_WORKFLOW_AND_GIT_RULES.md) trước khi code. Mã URL/dedup/chart đã được commit và hợp nhất trong khoa-sky/team-integration-20261204. Thành viên tạo worktree/nhánh riêng từ origin/khoa-sky/team-integration-20261204; master vẫn bản nền cũ.

## Chạy phát triển

Từ thư mục4-mobile-react-native của worktree đã nhận:

```powershell
npm ci
npx expo start
```

Dùng Expo Go/dev client tương thích project; cấu hình URL backend mà điện thoại truy cập được. IP Metro và IP backend có thể là hai máy khác nhau. Expo tunnel không tự public backend.

## APK Android để dùng thử nội bộ

Từ thư mục `4-mobile-react-native`, dùng Node.js, JDK 21 và Android SDK đã đặt trong `ANDROID_HOME`. Cài SDK Platform 37, Build Tools 37.0.0, NDK 27.1.12297006 và CMake 3.31.6. CMake này đi kèm phiên bản Ninja hỗ trợ đường dẫn dài trên Windows khi hệ thống bật `LongPathsEnabled`. [Hướng dẫn của Expo về đường dẫn dài](https://docs.expo.dev/troubleshooting/windows-long-paths/).

```powershell
npm ci
npx expo prebuild --platform android --no-install
Push-Location android
.\gradlew.bat :app:assembleRelease "-PreactNativeArchitectures=arm64-v8a,x86_64" "-Pandroid.enableMinifyInReleaseBuilds=false" "-Pandroid.cmakeVersion=3.31.6"
Pop-Location
```

APK tại `android/app/build/outputs/apk/release/app-release.apk` chứa sẵn bundle JavaScript và chạy độc lập với Metro. Hai ABI trong lệnh hỗ trợ điện thoại ARM64 và máy ảo x86-64. Bản build cục bộ dùng chữ ký preview của template Expo để cài thử trực tiếp.

```powershell
adb install -r android/app/build/outputs/apk/release/app-release.apk
```

APK điền sẵn `https://smarthome-4ae.duckdns.org`. Nếu dùng máy chủ khác, nhập địa chỉ HTTPS của API rồi bấm **Kiểm tra địa chỉ này** trước khi đăng nhập. Token JWT được giữ trong bộ nhớ, vì vậy người dùng đăng nhập lại sau khi đóng hẳn ứng dụng hoặc khi phiên hết hạn.

## Remote HTTPS / 4G

[Checklist thử điện thoại 4G](REMOTE_4G_TEST_CHECKLIST.md) hướng dẫn nhập endpoint HTTPS công khai, đăng nhập, thử REST/SignalR, reconnect (máy bay/restart backend), lệnh, CSV và rung báo cháy. Kết quả review helper layer và export/test tại repo này nằm trong [evidence remote-review-2026-12-07](evidence-mobile-device/remote-review-2026-12-07/report.md).

Đã sửa hai blocker remote: (1) Xuất CSV ở `AnalyticsTab`/`SettingsTab` tải qua `fetch` có Bearer rồi chia sẻ bằng `expo-sharing` (không còn `Linking.openURL`, không đưa token vào URL/log); (2) `/api/system/info` không tới được giờ là trạng thái "không xác định/đang retry", không bị coi là `authRequired=false`, và 401 ở API được bảo vệ sẽ đưa về màn hình đăng nhập. Kết quả/bằng chứng tại [evidence remote-fix-2026-12-07](evidence-mobile-device/remote-fix-2026-12-07/report.md); vẫn cần xác nhận share sheet và luồng 4G trên máy thật.

## Bằng chứng và phần còn lại

[Báo cáo ngày](../docs/progress/DAY_RESULT_2026-12-04.md) ghi18/18 helper tests và export Android/iOS đạt trên plan-mobile và đã chạy lại trên checkout tích hợp; đây không phải APK/IPA hoặc nghiệm thu điện thoại thật. Chart30/50 mới được đối chiếu tĩnh, chưa đo FPS. Tiếp theo cần thử thiết bị, reconnect, nhật ký và kết nối với backend test theo phân công.

[Trang tiến độ chung](../docs/progress/index.html) do điều phối tổng hợp. Giữ tên15trường và5nhóm lệnh theo [hợp đồng MQTT/API](../docs/MQTT_API_CONTRACT.md). Nhánh tích hợp đã có scripts test/export; người nhận chạy lại baseline trên máy mình và ghi rõ môi trường.

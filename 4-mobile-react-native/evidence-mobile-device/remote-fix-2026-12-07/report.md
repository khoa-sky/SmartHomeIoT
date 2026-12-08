# Mobile Remote Production Fix Evidence — CSV Bearer export + auth detection

> Task `task_dbfb4e48bfeb` — owner: Mobile (Thành viên 4), scope `4-mobile-react-native/` only.
> Branch `khoa-sky/stage6-mobile`; base at start `685f9cce68cc8e84c83b1c8a66c239910c529202`.
> No backend / deploy / Web / docs/progress edits, no VPS login, no master merge.
> Tiếp nối evidence review: `../remote-review-2026-12-07/report.md`.

## 1. Môi trường

| Thành phần | Phiên bản |
| --- | --- |
| Node / npm | `v24.19.0` / `11.17.0` |
| Expo CLI / SDK package | `58.1.23` / `expo ^58.0.26` |
| `expo-file-system` | `~58.0.16` (SDK 58 compatible, cài bằng `npx expo install`) |
| `expo-sharing` | `~58.0.24` (SDK 58 compatible, có config plugin trong `app.json`) |
| `react-native` / `react` | `0.88.1` / `19.3.0` |
| `@microsoft/signalr` | `^8.0.7` |

`expo install` exit `0`; `package.json`, `package-lock.json`, `app.json` cập nhật trong phạm vi mobile.

## 2. Hai blocker đã sửa

### 2.1 CSV export không gửi Bearer (Production/Auth)

- Trước: `AnalyticsTab` và `SettingsTab` dùng `Linking.openURL(getMobileExportCsvUrl(...))`; trình duyệt hệ thống không gửi `Authorization: Bearer` nên `/api/analytics/export-csv` trả 401 khi bật auth (`MQTT_API_CONTRACT.md` mục 9).
- Sau:
  - `src/services/mobileApi.js` tách `requestWithTimeout` dùng chung cho JSON và text; hàm mới `fetchMobileExportCsv(serverIp)` gọi endpoint bằng `fetch` + header Bearer từ `setMobileAccessToken`, trả `{ text, fileName }`. Token **không** nằm trong URL và không bị log.
  - `src/services/csvExport.js` (mới) ghi UTF-8 (giữ BOM) vào `new File(Paths.cache, 'smarthome-report.csv')` rồi `Sharing.shareAsync(..., { mimeType: 'text/csv' })`.
  - `AnalyticsTab.js` / `SettingsTab.js` gọi `exportMobileCsv(activeIp)`, có trạng thái `exporting` (disable nút, nhãn "Đang xuất…"/"Đang tải…").
  - 401 → xoá token, gọi handler UI, alert "Phiên đăng nhập hết hạn…"; offline/timeout → alert lỗi rõ ràng từ helper (thông báo timeout 5 s tiếng Việt).

### 2.2 `/api/system/info` không tới được bị coi là `authRequired=false`

- Trước: `fetchServerRootInfo` trả `null` cho mọi lỗi; `App.js` map `Boolean(root?.authRequired)` → `false` nên bỏ qua login.
- Sau: `resolveServerAuthState(root)` phân biệt `{ reachable: false, authRequired: null }` với `{ reachable: true, authRequired: bool }`; `App.js` giữ `authRequired=null` + hiển thị "Chưa kết nối được máy chủ", thông báo lỗi và nút "Kiểm tra địa chỉ này"; không tự vào dashboard. Nếu đã xác định cần auth thì giữ nguyên trạng thái đó. Handler 401 của API được bảo vệ cũng đưa về màn hình đăng nhập (`setAuthRequired(true)`).

## 3. Kiểm chứng

| Bước | Lệnh | Exit | Kết quả |
| --- | --- | --- | --- |
| Unit tests | `npm test` | `0` | **27/27 pass, 0 fail** (trước: 23/23) |
| Export Android | `npx expo export --platform android --output-dir .../export-android` | `0` | bundle `_expo/static/js/android/AppEntry-063226e54cbf23bf2d0c6b8437491b45.hbc` |
| Export iOS | `npx expo export --platform ios --output-dir .../export-ios` | `0` | bundle `_expo/static/js/ios/AppEntry-07a9366eec844351680467b18024d706.hbc` |

Test mới trong `__tests__/remoteUse.test.mjs`: Bearer/URL sạch cho CSV, 401 xoá token + alert path, timeout message, và `resolveServerAuthState(null) !== authRequired:false`.

Các `.hbc` là **JS/Hermes bundle**, không phải APK/IPA. Log thô và SHA-256 trong thư mục này (`npm-test.log`, `export-android.log`, `export-ios.log`, `sha256.txt`).

## 4. Tệp đổi

`App.js`, `src/services/mobileApi.js`, `src/services/csvExport.js` (mới), `src/components/AnalyticsTab.js`, `src/components/SettingsTab.js`, `__tests__/remoteUse.test.mjs`, `package.json`, `package-lock.json`, `app.json`, `README.md`, `REMOTE_4G_TEST_CHECKLIST.md`, evidence này.

15 trường `Telemetry` và 5 lệnh (`LIGHT`, `PIR_LOCK`, `SERVO`, `PUMP`, `ALARM_TEST`) giữ nguyên; không đụng backend/firmware/Web/deploy/docs/progress.

## 5. Giới hạn trung thực

- Không có điện thoại/4G thật, Android SDK/adb, Xcode/iOS simulator → không chạy được share sheet, drop-test SignalR hay nghiệm thu IoT vật lý; khôngclaim physical acceptance.
- Không có backend Production công khai từ điều phối → 401/offline được mô phỏng bằng `fetch` mock trong unit test, chưa đo trên server thật.
- `expo-sharing` phụ thuộc khả năng chia sẻ tệp của Expo Go/OS; nếu thiết bị không hỗ trợ, app hiện alert riêng — cần xác nhận trên máy thật theo checklist.
- Không push/merge; báo SHA commit cho điều phối.

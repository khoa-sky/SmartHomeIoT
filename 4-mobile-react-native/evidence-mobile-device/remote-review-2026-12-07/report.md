# Remote HTTPS / Login / SignalR Review — Mobile Worktree Evidence

> Task `task_93d28f16f58d` — owner: Mobile (Thành viên 4), scope `4-mobile-react-native/` only.
> Worktree/checkout: `C:/Users/khoaA/orca/workspaces/SmartHomeIoT/stage6-mobile`, branch `khoa-sky/stage6-mobile`.
> Base/HEAD at review start: `99722d8bc37167e31cc91a230135d6f771ec0a44`.
> No backend, deploy, Web, docs/progress, VPS login or master merge was touched.

## 1. Môi trường (đo thực tế)

| Thành phần | Phiên bản |
| --- | --- |
| Node | `v24.19.0` |
| npm | `11.17.0` |
| Expo CLI (`npx expo --version`) | `58.1.23` |
| `expo` (package.json / lockfile) | `^58.0.26` |
| `react-native` / `react` | `0.88.1` / `19.3.0` |
| `@microsoft/signalr` | `^8.0.7` |
| OS | `win32` |
| Graphify | `0.9.126` (truy vấn code-only, không thay graph commit) |

`npm ci` exit `0` (489 packages, 490 audited; 3 moderate + 1 critical npm audit findings — informational).

## 2. Đọc bắt buộc trước khi code

`AGENTS.md`, `docs/TEAM_WORKFLOW_AND_GIT_RULES.md`, `docs/MQTT_API_CONTRACT.md`,
`docs/GRAPHIFY.md`, và 3 skill: `frontend-design`, `web-design-guidelines`,
`vercel-react-best-practices`. Truy vấn Graphify:
`graphify query "How does mobile React Native resolve remote HTTPS server URL, login/auth token and SignalR reconnect?" --budget 400`.

## 3. Kết quả kiểm thử / export

| Bước | Lệnh | Exit | Kết quả |
| --- | --- | --- | --- |
| Unit tests | `npm test` (`node --test "__tests__/*.test.mjs"`) | `0` | **23/23 pass, 0 fail** (trước khi thêm test: 19/19) |
| Export Android | `npx expo export --platform android --output-dir .../export-android` | `0` | bundle `_expo/static/js/android/AppEntry-4135bd7d18311d2e275bb396d562191a.hbc` |
| Export iOS | `npx expo export --platform ios --output-dir .../export-ios` | `0` | bundle `_expo/static/js/ios/AppEntry-61b18f5cc96666c4c7b5fceb0f379db8.hbc` |

Các file `.hbc` là **JS/Hermes bundle**, không phải APK/IPA cài được. Log:
`npm-test.log`, `export-android.log`, `export-ios.log`. Hash SHA-256 của bundle và metadata
nằm trong `sha256.txt` cùng thư mục.

## 4. Review remote-use (không phần cứng)

| Khu vực | Đánh giá | Bằng chứng |
| --- | --- | --- |
| URL HTTPS công khai | `normalizeServerUrl` giữ `https`, port/path; host công khai không scheme → https; host LAN → http + `:5000`. REST/hub/CSV dùng chung một base. | `src/services/serverUrl.js`, `src/services/mobileApi.js`, test `remoteUse.test.mjs` |
| Đăng nhập / token | `POST /api/auth/login` gửi đúng `{username,password}`; token đính kèm `Authorization: Bearer …` cho REST có bảo vệ; 401 xoá token module và gọi handler UI đúng 1 lần. | test `remoteUse.test.mjs` (mock fetch HTTPS) |
| SignalR | `buildSignalRUrl` ra `https://…/hubs/smarthome`; cấu hình `withAutomaticReconnect([0,1500,3000,5000])`, `onreconnecting`/`onreconnected`/`onclose` + retry `reconnectTick` ~3.5–4 s trong `App.js`. | đọc mã `App.js:266`, `App.js:354`, `App.js:365`, `App.js:411` |
| Dedup realtime/REST | 42 test cũ + 4 test mới đều pass; log/history chống nhân đôi sau reconnect. | `eventDedup.test.mjs`, `remoteUse.test.mjs` |

### Giới hạn remote đã xác nhận (không sửa vì không có bằng chứng runtime trên thiết bị)

1. **CSV export với auth**: `AnalyticsTab.handleExportCsv` dùng `Linking.openURL(url)` → trình duyệt
   hệ thống không gửi được `Authorization: Bearer`. Theo `MQTT_API_CONTRACT.md` mục 9, mọi REST API
   (kể cả `/api/analytics/export-csv`) yêu cầu JWT khi Production/`Auth:Enabled=true` → dự kiến **401**
   trên endpoint công khai có auth. Chưa fix: sửa đúng cần cơ chế tải file có token (`expo-file-system`
   + `expo-sharing` hoặc tuỳ chọn backend cho phép token query) và phải thử trên máy thật.
2. **`/api/system/info` không tới được**: `fetchServerRootInfo` trả `null` cho mọi lỗi mạng; `App.js`
   map `Boolean(root?.authRequired)` → `false`, tức là hiểu nhầm là "không cần đăng nhập". Trên 4G
   có thể xảy ra lúc mạng chập chờn. Chưa fix: thay đổi luồng UI này cần kiểm chứng design trên thiết bị.
3. **Reconnect drop-test** chưa chạy: không có điện thoại/thiết bị và không có backend công khai do điều phối cung cấp.
4. Không có APK/IPA, Android SDK/adb, Xcode/iOS simulator trong checkout này → khôngclaim nghiệm thu thiết bị.

## 5. Tệp thay đổi (phạm vi Mobile)

- `__tests__/remoteUse.test.mjs` (mới) — 4 test tập trung remote HTTPS/login/401/reconnect-URL.
- `REMOTE_4G_TEST_CHECKLIST.md` (mới) — checklist thủ công trên điện thoại 4G.
- `evidence-mobile-device/remote-review-2026-12-07/` (mới) — log test, log export, metadata, `sha256.txt`, report.
- `README.md` — liên kết checklist + tóm tắt review.

**Không sửa** source `App.js`, `mobileApi.js`, `serverUrl.js`, components; không xoá/block code speculative.
Không đụng `deploy/`, backend, Web, `docs/progress/`, master.

## 6. Kết luận trung thực

Tests và export đạt trên checkout này. Helper layer xử lý đúng HTTPS/login/token/401; không có blocker
client nào **tái hiện được bằng unit test** để sửa trong phạm vi này. Hai giới hạn remote nêu trên là
phát hiện review, cần xác nhận bằng bài test 4G trên điện thoại thật theo checklist.
Khôngclaim IoT/physical acceptance, không tick E2E/MOB nghiệm thu.

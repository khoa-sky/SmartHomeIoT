# WEB-001 — result.md (web-local-2026-12-04)

## Trạng thái
DONE — dừng lại để review. Không commit / push / merge / deploy. Không đụng backend, firmware, mobile, `docs/progress/data.js`.

Checkout: `C:\Users\khoaA\orca\workspaces\SmartHomeIoT\plan-web` (branch `khoa-sky/plan-web`). Phạm vi sửa: `3-frontend-react/` + `docs/progress/evidence/web-local-2026-12-04/`.

## Phạm vi công việc
Giữ nguyên toàn bộ thay đổi dang dở có sẵn (URL same-origin / HTTP-HTTPS / REST-SignalR-CSV dùng chung base URL; dedup log theo ID cho reconnect/live; hooks cleanup). Không redesign, không thêm tính năng.

### Lỗi đã được chứng minh và sửa tối thiểu
Trước khi sửa, probe edge-case (`edge-probe.stdout.txt`) cho thấy 2 ca sai do normalize base URL:

| Input `VITE_API_BASE_URL` | Trước | Sau |
| :--- | :--- | :--- |
| `http://` / `https://` / `//` | `http:` / `https:` (base sai, mọi request hỏng) | `''` (fallback same-origin) |
| `https://api.example.com/root?x=1` | buildApiUrl → `.../root?x=1/api/device/status` | `.../root/api/device/status` |
| `/gateway/?x=1` | `/gateway?x=1/hubs/smarthome` | `/gateway/hubs/smarthome` |

Sửa trong `src/services/apiClient.js` (2 helper nhỏ `stripBaseSuffix` / `isSchemeOnly` + 3 điểm gọi trong `normalizeApiBaseUrl`). Query/hash trên **path truyền vào** (vd `?limit=25`) vẫn giữ nguyên — regression test kiểm chứng. Không broaden sang module khác.

Regression tests mới trong `tests/apiClient.test.js`:
- `normalizeApiBaseUrl rejects scheme-only bases and strips query/hash from the base`
- `buildApiUrl never appends an endpoint after a base query string and keeps path queries intact`

## Kiểm chứng (raw log trong thư mục này)
| Lệnh | exit code | pass | fail | skipped | File log |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `npm test` | 0 | 15 | 0 | 0 (todo 0, cancelled 0) | `npm-test.stdout.txt`, `npm-test.stderr.txt`, `npm-test.exitcode.txt` |
| `npm run build` | 0 | ✓ built in 9.87s | 0 | 0 | `npm-run-build.stdout.txt`, `npm-run-build.stderr.txt`, `npm-run-build.exitcode.txt` |
| edge probe (node) | 0 | — | — | — | `edge-probe.stdout.txt`, `edge-probe.stderr.txt` |

Baseline trước sửa: `npm test` 13/13 pass, `npm run build` exit 0. Sau sửa: 15/15 pass, build exit 0.

`npm-run-build.stderr.txt` chỉ chứa 2 cảnh báo Rollup vô hại từ `@microsoft/signalr/dist/esm/Utils.js` (annotation `/*#__PURE__*/`), không phải lỗi; build vẫn exit 0.

`npm-test.stderr.txt` rỗng. Không có dependency thiếu; `npm ls --depth=0` sạch (`versions.txt`). Không cài đặt/nâng cấp gì ngoài lockfile.

## Edge cases URL / dedup đã kiểm tra
- trailing slash, scheme viết hoa, proto-relative `//host` trên HTTP và HTTPS, same-host `:5000` trên HTTPS → same-origin, loopback trên HTTPS → same-origin, LAN HTTP giữ nguyên, whitespace / `same-origin` token → `''`.
- REST (`status`, `connection`, `command`, `summary`, `history`, `logs`, `export-csv`) + SignalR hub + root info đều dùng chung 1 base; path query `?limit`/`?keyword` không bị dời.
- Dedup: ID số/0/chuỗi/PascalCase, trùng realtime sau snapshot, realtime tới trước khi snapshot resolve, reconnect snapshot có event mới, cắt theo `maxItems`, sort cùng mili-giây theo ID giảm dần, upsert trả cùng tham chiếu mảng khi nội dung trùng (tránh re-render).

## Hooks cleanup (review, không đổi code)
- `src/App.jsx`: effect chính có `disposed`, `clearInterval(livePollTimer)`, `clearTimeout(retryTimer)`, `startPromise.finally(() => connection.stop())`; event handler SignalR dùng `HUB_EVENTS`. Các handler telemetry/summary/log đều guard `disposed`.
- `src/hooks/useSmartHomeHub.js`: callback `onEventLog` giữ trong ref, effect kết nối chạy 1 lần, cleanup `clearTimeout(retryTimer)` + stop sau `startPromise`.
- Không phát hiện lỗi cleanup mới cần sửa trong phạm vi WEB-001.

## SHA-256 nguồn cuối
`sha256-sources.txt` — 26 file (src, tests, package.json, package-lock.json, vite.config.js), tính bằng `node:crypto` `createHash('sha256')` (tương thích PowerShell 5.1). Các file thay đổi trong đợt này:

| File | SHA-256 |
| :--- | :--- |
| `src/services/apiClient.js` | `1cb0692b86ab8d9c1838fe175a6cb5708606bf0eac0ddefbe0fc1e556359fbad` |
| `tests/apiClient.test.js` | `55e72b8edb2abfe170c22db4c4a5219f4af8f62cf0bd3b1f8161bdc0e3c7652d` |

Coordinator có thể chốt snapshot độc lập bằng `sha256-sources.txt`.

## Ghi chú
Không có lỗi build/test còn lại. Dừng tại đây chờ review.

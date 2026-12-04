# MOB-001 Result — Mobile local verification (2026-12-04)

Checkout: `C:\Users\khoaA\orca\workspaces\SmartHomeIoT\plan-mobile` (branch `khoa-sky/plan-mobile`)
Base SHA: `5bd120905cdc02f26e2e0bb7c06807762e1bd08d`
Scope touched: `4-mobile-react-native/` + `docs/progress/evidence/mobile-local-2026-12-04/` only.
No commit / push / merge / deploy. No backend, firmware, or web changes. 15 Telemetry fields + 5 Commands untouched.

## Commands, versions, results

| Step | Command | Version / env | Exit | Result |
| :--- | :--- | :--- | :---: | :--- |
| Unit tests | `npm test` (`node --test "__tests__/*.test.mjs"`) | Node v24.19.0, npm 11.17.0 | 0 | **18 pass / 0 fail / 0 skipped** |
| Deps install | `npm ci --no-audit --no-fund` (lockfile; `node_modules` was missing) | package-lock.json | 0 | 489 packages, no version upgrades |
| Expo CLI | `npx expo export --help` | expo 58.1.21 (`expo@^58.0.26`) | 0 | CLI supports `-p android/ios` |
| Android export | `npx expo export -p android --output-dir <checkout>/4-mobile-react-native/dist/android` | react-native 0.88.1, react 19.3.0 | **0** | Bundled 631 modules → Hermes `.hbc` (1.7MB) |
| iOS export | `npx expo export -p ios --output-dir <checkout>/4-mobile-react-native/dist/ios` | same | **0** | Bundled 633 modules → Hermes `.hbc` (1.7MB) |

Raw logs + exit codes (all under this evidence dir):
- `npm-test.raw.log`, `npm-test.exitcode.txt` (0)
- `expo-export-android.raw.log`, `expo-export-android.exitcode.txt` (0)
- `expo-export-ios.raw.log`, `expo-export-ios.exitcode.txt` (0)

Expo / RN / React versions kept as-is (`^58.0.26` / `0.88.1` / `19.3.0`) — no upgrades or float changes.

## Scope of code changes (pre-existing working tree, continued, no redesign)

- URL HTTP/HTTPS/LAN normalization: `src/services/serverUrl.js` + `src/services/mobileApi.js`
- Log/history dedup + chart 30/50 samples: `src/services/eventDedup.js`, wired in `App.js`, `AnalyticsTab.js`
- Tests: `__tests__/{serverUrl,eventDedup,mobileApi}.test.mjs` + `loadModules.mjs`
- User-owned `AnalyticsCard` test/component and other checkouts: not modified.

## Fingerprints (SHA-256, node crypto)

Final source hashes: `source-sha256.txt` (13 files). Key entries:
- `App.js` = `5f0213fe7f2ed9b75c2f5639e375ae095a156263027cedae5168951ef12640ac`
- `src/services/mobileApi.js` = `ad33702d922e59903fa0695aedff9a0ca5fb81dc4daa4780b9c2c5bfcdd060fe`
- `src/services/serverUrl.js` = `bf8673bd6b3c62231b5e0093c42224524d525c5fa2478dc39ed640689186535c`
- `src/services/eventDedup.js` = `7322250d8a53afe06059b1d68834d44c5b82e43e828d6128898e7f2ec1cc1d93`
- `package-lock.json` = `8d2c8c20d3afe3572063cb1bfaf2ec252cb2bc0acebd856c21866789483954b8`

Artifact hashes: `artifact-sha256.txt`. Key entries:
- android `metadata.json` = `f59b7e36dee0212c3c6ead9840593282f0fac2ec014a213af6505cb3e8350a6e`
- android `.hbc` = `cd36bbdc6a5fa7c8375bf1b07b97ed9be27f6c8d1561e9bd74a0d1561f287735`
- ios `metadata.json` = `b4f3808da025159639961a87cc9f9c8737e55dc116fd6cf2ee9d20fbf32dcd8d`
- ios `.hbc` = `6ac67ed26ea4f854121b27a47093ed61406b3498d39e3b4691540c0131df0785`

## Important caveats (explicit)

- **Export ≠ APK/IPA.** These are Metro/Hermes JS bundles only — not installable Android APK or iOS IPA, and **not a phone real-device acceptance test**. 18/18 unit tests are not phone acceptance either.
- **Stray empty dirs** created by an earlier wrong relative path (no source files inside; left in place per instruction, not removed):
  - `4-mobile-react-native/docs/` (empty)
  - `4-mobile-react-native/4-mobile-react-native/dist/` (empty)
- Attempted path `C:\Users\khoaA\orca\workspaces\SmartHomeIoT\docs\progress` (OUTSIDE plan-mobile): `Test-Path=False` — never existed, **no Remove-Item ever executed there**.
- Evidence root (verified): `C:\Users\khoaA\orca\workspaces\SmartHomeIoT\plan-mobile\docs\progress\evidence\mobile-local-2026-12-04`

## Verdict

**PASS (bundle export local):** npm test 18/18 exit 0; `expo export` android exit 0 + ios exit 0; source SHA256 recorded; artifacts hashed. Ready for coordinator review — stopped here, no further changes.

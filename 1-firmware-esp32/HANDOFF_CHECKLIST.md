# Nạp và nghiệm thu firmware ESP32 qua MQTT TLS

## Sora Home 1.3.0 Preview · Tiếp quản USB

Đọc mục đầu của `docs/PLAN_SORA_HOME_1.3.0.md` trong checkout điều phối. Với bo đã nạp trước đây, **không chạy lệnh upload cả bộ trong phần hướng dẫn cũ bên dưới**. Biên dịch bản riêng trong thư mục ngoài Git, chép toàn bộ sketch công khai hiện tại cùng các tệp cấu hình riêng của đúng bo. Không dùng ảnh từ `compile_firmware.ps1` để nạp.

1. Xác nhận phiên bản, đọc log trước reset, kiểm tra NVS và xác minh bo. Sao lưu ứng dụng, bảng phân vùng, NVS và flash, kiểm tra hash trước mọi thay đổi. Bản cũ dùng hai bản ghi `wifiA` và `wifiB` 504 byte, bản mới 512 byte có lựa chọn tự nối. Khi cần quay lui phải đối chiếu cả NVS, vì firmware cũ không đọc được bản ghi mới sau khi cả hai khe đã được cập nhật. Không xóa toàn bộ flash.
2. Mạng nhà chỉ là mạng ưu tiên ban đầu. Nếu được phép chuyển đổi danh sách cũ và đã xác minh cấu hình mạng mặc định khớp, thêm `#define SORA_IMPORT_INITIAL_WIFI_ONCE 1` vào `secrets.h` riêng **trước lần chạy đầu tiên**. Nếu danh sách đã đầy, chọn hồ sơ thay thế trên trang tại chỗ. Nếu danh sách đã bị xóa chủ đích, hãy thêm lại qua giao diện. Chuyển đổi không ghi đè mật khẩu của hồ sơ đã có.
3. Đối chiếu flash và phân vùng với cấu hình thử `esp32:esp32:esp32:FlashSize=16M,PartitionScheme=app3M_fat9M_16MB`. Chỉ ghi ảnh ứng dụng sau khi xác nhận địa chỉ đích, quyền nạp và trạng thái an toàn. Kiểm tra lại sau ghi. Khôi phục có kiểm soát khi lỗi khởi động hoặc an toàn.
4. Thực hiện USB-1…5, H1…7 và W1…7. Kiểm tra riêng giai đoạn nâng cấp, mất nguồn khi lưu, quét trong lúc MQTT hoạt động, bộ nhớ BLE/TLS, AP cứu hộ, màn hình, trạng thái đèn thật, dữ liệu mới và chạy bền. Nếu mất Internet nhưng Wi-Fi còn, bo giữ liên kết Wi-Fi. Cần có mặt tại chỗ và khởi động lại an toàn để mở cửa sổ cấu hình nếu AP đã đóng.

### Màn hình cấu hình 1.3.0 · setup-v2

Kiểm tra dấu hiệu khởi động bằng chuỗi LCD=setup-v2 trên Serial 115200. Không chép mã đăng nhập, mật khẩu hoặc ảnh màn hình có mã vào biên bản.

1. Khi bo chưa vào Wi-Fi và điểm phát đang mở, kiểm tra tên SoraHome và MK AP đứng yên ít nhất 20 giây. Dùng điện thoại kết nối mạng này và chọn giữ kết nối dù không có Internet.
2. Khi điện thoại đã kết nối, màn hình hiện địa chỉ IP và Ma web. Mở địa chỉ bằng HTTP, nhập mã sáu số rồi xác nhận. Khi mã đã dùng, kiểm tra mã biến mất. Nếu chưa có Wi-Fi, màn hình hiện Chon Wi-Fi.
3. Chọn mạng và kết nối. Khi đã nhận IP và hoàn tất đăng nhập, màn hình trở về thông số cảm biến. Xác minh MQTT riêng qua Serial và dữ liệu mới trên VPS.
4. Kiểm tra điện thoại rời điểm phát khi bo còn ngoại tuyến. Khi điểm phát vẫn mở, màn hình trở lại MK AP. Cửa sổ cấu hình kéo dài 5 phút. Nếu hết hạn trong lúc mất mạng, chờ điểm phát mở lại sau khoảng 30 giây và dùng mã mới.
5. Chế độ ghép BLE dùng thao tác giữ nút khi khởi động và thả trong khoảng 6–15 giây khi có chủ đích. Báo cháy vẫn được ưu tiên. Không thử với lửa thật.

Kiểm tra logic chọn trang bằng lệnh clang++ -std=c++17 -fsyntax-only test_display.cpp trong thư mục firmware. Kiểm tra phần cứng và điện thoại riêng.

### Kiểm tra khi chưa có bo

Từ `1-firmware-esp32`, chạy các lệnh sau với Arduino CLI, Python Playwright + Edge và biến `CLANGXX` trỏ đến clang++ có wasm-ld. Các test không mở cổng COM hoặc gửi yêu cầu tới thiết bị thật.

```powershell
pwsh -File ./verify_firmware_contract.ps1
pwsh -File ./verify_wifi_setup.ps1
pwsh -File ./verify_lcd_pairing.ps1
node ./test_lcd_claim.mjs
node ./test_profiles.mjs
python -B ./test_web_portal.py
pwsh -File ./compile_firmware.ps1 -TlsProbe
```

## Hướng dẫn cũ cho giai đoạn trước 1.3.0

Dùng sketch `SmartHome_ESP32_WiFi_MQTT` với Vietduino ESP32. Xem [sơ đồ chân](../docs/HARDWARE_PINOUT.md), [hợp đồng MQTT/API](../docs/MQTT_API_CONTRACT.md) và [checklist phần cứng](../docs/FIRMWARE_ACCEPTANCE_CHECKLIST.md). Kết quả compile trước đây và SHA256 của sketch nằm trong [báo cáo chuẩn bị Stage 6](evidence-firmware-ready-stage6/report.md).

## Chuẩn bị broker và máy nạp

1. Dùng broker riêng ở cổng TLS `8883`, tắt anonymous và kiểm tra tên miền khớp chứng chỉ. Lấy root CA PEM từ nhà cung cấp broker.
2. Cấu hình hai tài khoản với quyền đúng theo topic trong bảng. Điền chính xác hai topic này vào `MQTT_TELEMETRY_TOPIC` và `MQTT_COMMAND_TOPIC` trong `deploy/.env`.

   | Tài khoản | Publish | Subscribe |
   | --- | --- | --- |
   | ESP32 | `smarthome/khoa2026/telemetry` | `smarthome/khoa2026/command` |
   | Backend | `smarthome/khoa2026/command` | `smarthome/khoa2026/telemetry` |

3. Trong thư mục sketch, tạo `secrets.h` từ `secrets.example.h` nếu chưa có. Giữ file này tại máy nạp. Điền Wi-Fi 2.4 GHz, tên miền broker, cổng `8883`, user/password ESP32, `SMARTHOME_MQTT_USE_TLS true` và toàn bộ root CA PEM. Mạng ESP32 cần truy cập NTP để xác thực thời hạn chứng chỉ.
4. Từ gốc repo, chạy hai kiểm tra dưới đây. Cả hai dùng dữ liệu mẫu và có thể chạy khi file `secrets.h` cục bộ đã có.

   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File .\1-firmware-esp32\verify_firmware_contract.ps1
   powershell -NoProfile -ExecutionPolicy Bypass -File .\1-firmware-esp32\compile_firmware.ps1 -TlsProbe
   ```

   Cần `STATIC_CONTRACT_CHECK=PASS`, `COMPILE_PLAINTEXT=PASS`, `COMPILE_TLS_PROBE=PASS` và exit code `0`. Hai build kiểm tra dùng cấu hình mẫu. Build để nạp nằm ở bước tiếp theo.

## Biên dịch và nạp bản đã cấu hình

1. Kiểm tra nối đất chung, nguồn riêng phù hợp cho servo/bơm và chân COM/NO của relay theo sơ đồ. Ngắt nguồn khi đổi dây. Xác nhận COM của đúng ESP32 trong Device Manager, rồi đóng Serial Monitor đang giữ cổng.
2. Biên dịch và lưu SHA256 của binary. Ví dụ dùng Vietduino ESP32 N16 với flash 16 MB, Arduino CLI, core `esp32:esp32` và thư viện `DHT20`, `LiquidCrystal I2C`.

   ```powershell
   $sketch = '.\1-firmware-esp32\SmartHome_ESP32_WiFi_MQTT'
   $fqbn = 'esp32:esp32:esp32:FlashSize=16M'
   $build = Join-Path ([IO.Path]::GetTempPath()) ('stage6-device-' + [guid]::NewGuid().ToString('N'))
   if (-not (Test-Path -LiteralPath (Join-Path $sketch 'secrets.h'))) { throw 'Missing local secrets.h' }
   arduino-cli compile --fqbn $fqbn --build-path $build $sketch
   if ($LASTEXITCODE -ne 0) { throw 'Configured firmware compilation failed' }
   Get-FileHash -Algorithm SHA256 (Join-Path $build 'SmartHome_ESP32_WiFi_MQTT.ino.bin')
   ```

3. Nếu mạch chỉ có nút RESET và cần vào chế độ nạp thủ công, kiểm tra đúng chân `IO0` (`GPIO0`) và `GND` theo nhãn hoặc sơ đồ của đúng phiên bản mạch. Nếu chữ in chưa rõ, xác minh bằng ảnh cận cảnh trước khi nối. Ngắt nguồn mạch, cắm jumper `GPIO0` → `GND`, cấp nguồn lại và nhấn rồi thả RESET trong khi vẫn giữ jumper. [Hướng dẫn chế độ nạp ESP32 của Espressif](https://docs.espressif.com/projects/esptool/en/latest/esp32/advanced-topics/boot-mode-selection.html#manual-bootloader)
4. Điền COM đã xác nhận, rồi nạp và kiểm tra bản binary vừa biên dịch.

   ```powershell
   $devicePort = 'COMx' # Replace with the verified device port.
   arduino-cli upload --fqbn $fqbn --port $devicePort --input-dir $build --verify $sketch
   if ($LASTEXITCODE -ne 0) { throw 'Firmware upload or verification failed' }
   ```

5. Sau khi chương trình nạp báo thành công, ngắt nguồn mạch để tháo jumper nếu đã dùng. Cấp nguồn lại để chạy firmware, xác nhận COM, rồi mở Serial Monitor.

   ```powershell
   arduino-cli monitor --port $devicePort --config baudrate=115200
   ```

   Giữ thư mục build ngoài Git vì binary chứa thông tin kết nối. Ghi SHA256 của binary, commit, cổng COM, FQBN, phiên bản Arduino CLI/core và giờ nạp vào báo cáo.

## Kiểm tra trên mạch

- [ ] Serial báo `[MQTT OK]` với broker riêng ở cổng `8883`. Kiểm tra broker ghi nhận kết nối TLS đúng tài khoản; dòng Serial xác nhận CONNACK.
- [ ] Dùng backend hoặc tài khoản kiểm thử riêng có ACL như backend để đọc telemetry và gửi lệnh trên đúng hai topic. Kiểm tra mỗi gói có đủ 15 trường và nhận gói khoảng mỗi giây. Gửi lệnh với retain tắt.
- [ ] Thử `LIGHT ON/OFF`, `PIR_LOCK LOCK/UNLOCK`, `SERVO IN/OUT/AUTO`, `PUMP START/STOP/UNLOCK` và `ALARM_TEST ON/OFF`. Đối chiếu telemetry mới và thao tác vật lý, gồm servo tới 15°/165° và tự động theo cảm biến mưa. Chạy kiểm tra bơm và cảnh báo theo [checklist phần cứng](../docs/FIRMWARE_ACCEPTANCE_CHECKLIST.md).
- [ ] Ngắt Wi-Fi rồi thử nút IO25 và các chế độ tự động. Khôi phục Wi-Fi, đo thời gian kết nối lại và xác nhận cả telemetry lẫn lệnh tiếp tục hoạt động.
- [ ] Lưu log Serial và MQTT đã che thông tin nhạy cảm, kết quả từng kịch bản, ảnh/video phần cứng và thời điểm chạy. Gửi bằng chứng cho người điều phối trước khi cập nhật trạng thái nghiệm thu.

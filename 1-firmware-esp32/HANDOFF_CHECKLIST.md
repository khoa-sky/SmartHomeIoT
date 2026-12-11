# Nạp và nghiệm thu firmware ESP32 qua MQTT TLS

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

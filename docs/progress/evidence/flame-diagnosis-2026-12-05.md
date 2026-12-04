# Chẩn đoán sơ bộ giá trị lửa về 0

- Lúc 00:00 ngày 05/12/2026 (+07), COM7 vẫn được Windows nhận là CH340. Arduino IDE đang mở nên không giành cổng Serial.
- Subscribe **chỉ đọc** MQTT 3.1.1 `broker.emqx.io:1883`, topic `smarthome/khoa2026/telemetry`: 11 gói trong 11 giây. `flame`: `865, 242, 242, 242, 242, 174, 109, 84, 0, 0, 0`; `fireAlert=true` 1/11 gói; `rain=true` 0/11 gói. Không publish lệnh.
- Lượt trước (23:54 ngày 04/12) đã thấy `flame` chủ yếu 0 với xen 257/656/658, `fireAlert=true` 13/13. Giá trị dao động và trạng thái thay đổi theo thời gian; không phải một hằng số 0 trong mọi phiên.
- Firmware checkout `4579a38`: `FLAME_PIN=34`, đọc 8 lần `analogRead(34)` lấy trung bình mỗi 100 ms; `NGUONG_LUA=15`; dưới ngưỡng liên tục 1 giây mới bật `coLua`, giữ cảnh báo 3 giây sau lần dưới ngưỡng cuối. Không có chỗ nào trong firmware cố ý ép `flame=0`.
- Nhà sản xuất MKE-S04 ghi rõ nguồn 5V, chân `SIG` là **analog 0–3.3V**, và ví dụ ESP32 của họ cũng dùng `analogRead(34)`: https://github.com/makereduvn/MKE-S04-IR-FLAME-SENSOR . Espressif xác nhận GPIO34 là ADC1_CH6, input-only, không có pull-up/pull-down nội bộ; ADC1 không bị Wi-Fi chiếm: https://docs.espressif.com/projects/esp-idf/en/latest/esp32/api-reference/peripherals/gpio.html . Vì vậy chọn GPIO34 và cách gọi ADC phù hợp với tài liệu.

## Giả thuyết ưu tiên và phép phân biệt

1. **Tín hiệu `SIG` thực sự thấp hoặc dao động** vì mắt cảm biến nhận hồng ngoại mạnh, dây SIG/GND/5V tiếp xúc kém, nguồn không ổn định hoặc cảm biến hỏng. Phép thử không dùng lửa: che kín mắt cảm biến khoảng 10 giây rồi xem `Lua` có tăng rõ không. Nếu không tăng, ngắt nguồn và kiểm tra đúng thứ tự chân `-`, `+`, `SIG`, dây SIG vào **IO34**, GND chung và nguồn 5V theo `docs/HARDWARE_PINOUT.md`.
2. **Nếu có đồng hồ đo:** khi đã kiểm tra đấu dây an toàn, đo điện áp `SIG` so với GND ngay trên cảm biến và ngay tại IO34 trong trạng thái không có lửa. Nếu SIG gần 0V ở cả hai điểm, kiểm tra cảm biến/nguồn/môi trường. Nếu SIG có điện áp nhưng IO34 gần 0V, lỗi đường dây/tiếp xúc. Nếu IO34 có điện áp mà firmware vẫn đọc 0, cần xác minh firmware đã nạp và thử ADC/pin trên mạch.
3. **Ngưỡng 15 chưa được hiệu chuẩn trên phần cứng thật.** Không đổi ngưỡng hoặc tắt cảnh báo để che lỗi tín hiệu. Thu hai dải giá trị khi không có lửa và khi kích thích có kiểm soát rồi mới hiệu chuẩn.

Chưa có quan sát trực tiếp mắt cảm biến, giá trị điện áp hoặc fingerprint firmware đang nạp. Topic MQTT công khai không có `deviceId`; người dùng nhìn thấy Serial 0 là dấu hiệu hỗ trợ nhưng chưa có log Serial xuất từ lượt này. **Chưa xác định được nguyên nhân cuối cùng và FW-002 chưa nghiệm thu.**

## Kiểm tra lại lúc 00:06 (+07)

- Windows vẫn nhận CH340 COM7 trạng thái OK nhưng Arduino Serial Monitor giữ cổng, lệnh mở COM7 riêng trả `Access to the path 'COM7' is denied`; không đóng ứng dụng của người dùng.
- Subscribe MQTT **chỉ đọc** thêm 9 giây, nhận 8 gói: cả 8 có `flame=4095`, `fireAlert=false`, `rain=false`; `soil=63–64`, `temp=29.4`, `hum=79`.
- Tín hiệu đã trở lại trạng thái bình thường tại thời điểm này. Đây chỉ là mẫu ngắn; chưa chứng minh nguyên nhân cũ đã hết hoặc phần cứng ổn định dài hạn. Chưa có log chữ từ Arduino Serial Monitor.

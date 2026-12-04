# Quan sát phần cứng/MQTT khi báo cháy liên tục

- Thời điểm: 2026-12-04 23:54 +07:00; Windows, ESP32 qua CH340 COM7, checkout `7db4ec5`.
- COM7 có trong PnP và trạng thái OK. Arduino IDE đang giữ cổng (`Access to the path 'COM7' is denied` khi mở bằng .NET); lượt này không đọc được trực tiếp Serial Monitor, không đóng Arduino IDE của người dùng.
- Dùng Node.js TCP MQTT 3.1.1 **chỉ subscribe**, không publish lệnh, tới `broker.emqx.io:1883`, topic `smarthome/khoa2026/telemetry`. `CONNACK 0000`, `SUBACK 000100`; nhận 13 gói JSON trong 14 giây.
- Các gói quan sát: `fireAlert=true` cả 13 gói; `flame` chủ yếu `0`, xen `257`, `656`, `658`; `rain=true`; `servoAngle=165`; `temp=29.4`, `hum=79`, `soil=63–64`; `pumpOn=false`, `pumpCount=0`, `pumpLocked=false`; `pir=false`, `lightOn=true`; `redLedOn` thay đổi `true/false`.
- Đối chiếu mã firmware trong checkout: `NGUONG_LUA=15`, xác nhận giá trị dưới ngưỡng liên tục 1 giây rồi bật `coLua`; giữ cảnh báo 3 giây từ lần đọc dưới ngưỡng cuối. Khi có cháy, mã chặn tự khởi động bơm và ngắt bơm đang chạy. Cảm biến mưa dùng DO active LOW; khi `rain=true` ở AUTO, servo đặt góc thu đồ 165°.

## Đánh giá từng phần

| Phần | Bằng chứng hiện có | Kết luận |
| --- | --- | --- |
| COM7/ESP32 | PnP OK; lượt trước đọc Serial boot/I2C/Wi-Fi/MQTT | Kết nối USB hoạt động; lượt này Serial bị Arduino IDE chiếm |
| MQTT telemetry | 13 gói nhận trực tiếp từ broker | Luồng publish trên topic đang hoạt động; topic công khai không có `deviceId` nên chưa chứng minh tuyệt đối gói của đúng bo COM7 |
| DHT20 | 29.4°C, 79% trong telemetry; lượt trước I2C 0x38 | Có dữ liệu, chưa đối chiếu nhiệt/ẩm chuẩn |
| Độ ẩm đất | 63–64% | Có dữ liệu, chưa thử đất khô/ướt và bơm tự động |
| Cảm biến lửa | `flame` thường 0, `fireAlert` liên tục true | Đang báo cháy; nếu không có lửa thật thì cảm biến/nguồn/dây AO–GPIO34 hoặc ngưỡng cần kiểm tra. Chưa xác định nguyên nhân vật lý |
| Mưa/servo | `rain=true`, `servoAngle=165` | Logic báo mưa và ra lệnh thu đồ; chưa xác nhận có nước trên cảm biến hay servo quay thật |
| PIR/đèn trắng | `pir=false`, `lightOn=true` | Chỉ biết trạng thái, chưa thử kích PIR/nút hoặc xác nhận đèn sáng thật |
| LED đỏ/còi | `redLedOn` đổi true/false trong báo cháy | Có trạng thái chớp trong telemetry; chưa nghe/nhìn xác nhận ngõ ra thật |
| Relay/bơm | `pumpOn=false`, `pumpCount=0` trong cảnh báo cháy | Phù hợp logic khóa bơm khi cháy; chưa thử relay, nước hoặc dừng bơm thật |
| Backend/Web/Mobile | Không có tiến trình SmartHome API hoặc cổng API 5000/5001/5199 lắng nghe | Chưa thử toàn luồng ứng dụng |

**Giới hạn:** Không nạp firmware, không gửi bất cứ lệnh điều khiển MQTT nào, không dùng lửa thật, không làm bơm/servo chạy. Chưa có video/quan sát trực tiếp trạng thái vật lý, chưa xác nhận firmware đang nạp trùng checkout. Không tick nghiệm thu FW-002/E2E.

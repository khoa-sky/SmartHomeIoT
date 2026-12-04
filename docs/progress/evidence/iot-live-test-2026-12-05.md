# Thử trực tiếp ESP32 qua COM7 và MQTT

- Thời điểm: 2026-12-05 khoảng 00:12–00:15 +07:00; Windows, CH340 COM7 115200, MQTT 3.1.1 `broker.emqx.io:1883`, checkout theo dõi `863b5f2`.
- Người dùng xác nhận bơm có nước/đường xả an toàn, servo có khoảng trống, không có lửa thật. Người dùng chưa xác nhận bằng mắt/tai các ngõ ra khi lệnh chạy.
- COM7 mở được. Lượt nền 15 giây: 31 dòng `[MQTT:OK]`, 25 dòng `Lua:0`, 30 dòng báo cháy, không có reset. Bơm OFF.
- Dùng MQTT TCP subscribe telemetry và publish từng lệnh trong hợp đồng. Serial COM7 chạy đồng thời, thấy `[MQTT NHAN LENH]` cho LIGHT, PIR_LOCK, SERVO; script nhận `CONNACK 0000`, `SUBACK 000100`. Không có backend SmartHome trong vòng kiểm tra.

| Bài thử | Kết quả đọc từ telemetry/Serial | Kết luận giới hạn |
| --- | --- | --- |
| LIGHT OFF → ON | `lightOn` false → true; Serial ghi lệnh và `DenTrang` OFF → ON | Logic nhận lệnh đạt; chưa có xác nhận đèn vật lý bằng mắt |
| PIR_LOCK LOCK → UNLOCK | `pirLocked` true → false; Serial `PIR:KHOA` → `PIR:KO` | Logic nhận lệnh đạt; chưa xác nhận tiếng bíp vật lý |
| SERVO IN → OUT → AUTO | `servoMode` IN/OUT/AUTO, `servoAngle` 165/15/15; rain=false | Logic góc đạt; chưa xác nhận trục servo quay thực tế |
| PUMP START → STOP | Trước lệnh `fireAlert=true`, `pumpOn=false`; sau START vẫn `pumpOn=false`, count=0 | Phù hợp khóa bơm khi báo cháy; chưa thử bơm chạy/nước ra |
| ALARM_TEST ON → OFF | Lệnh gửi, `redLedOn` có true/false nhưng `fireAlert=true` suốt lượt | Không tách được hiệu ứng ALARM_TEST khỏi báo cháy đang chạy; chưa nghiệm thu còi/LED đỏ |
| PIR thực tế | 31 gói theo dõi sau thử lệnh, `pir` false → true → false hai lần | Tín hiệu PIR phản ứng; chưa kiểm tra tự bật đèn từ trạng thái OFF |
| Mưa và servo AUTO | 31 gói, `rain=false` suốt, servo AUTO 15° | Chưa xác nhận nước đã được nhỏ đúng khoảng; chưa kết luận cảm biến mưa đạt/hỏng |
| DHT20/đất/lửa | Temp ~29.5°C, hum 79%, soil 61–67%; flame thường 0 và `fireAlert=true` | DHT/đất có dữ liệu nhưng chưa hiệu chuẩn; lỗi lửa còn chặn nghiệm thu |

Sau lệnh: LIGHT ON, PIR_UNLOCK, SERVO AUTO, PUMP STOP, ALARM_TEST OFF. Không sửa code/nạp firmware. Topic công khai không có deviceId; Serial nhận một số lệnh trực tiếp chứng minh bo COM7 xử lý, nhưng không bảo đảm không có thiết bị khác cùng topic. Chưa thử nút vật lý, đất khô/bơm 5 lần, Wi-Fi offline/reconnect, backend/Web/Mobile hoặc quan sát cơ cấu chấp hành. **FW-002 chưa đạt nghiệm thu.**

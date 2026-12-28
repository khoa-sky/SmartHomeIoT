# NET-001 · Tìm mạch và chọn Wi-Fi ngày 25/12/2026

## Kiểm tra tại chỗ (UTC+7)

Windows, master 30b691f. Theo [bàn giao COM6](NET-001-remote-20261225.md), firmware 9f8f89f9. Không đọc lại flash. [Bản phát hành có minh chứng](NET-001-fire-20261225.md) là 1.1.3 (7), SHA-256 f5c45f58… Nguồn đang sửa trong sora-mqtt-mobile ghi 1.1.4 (8). Chưa biết bản cài trên máy chụp ảnh. adb devices chỉ có emulator-5584.

- Python 3.12, Bleak 3.1.0. Lần đầu POWERED_OFF trên PC. Bật tạm Bluetooth bằng Windows Radio, chạy ba lượt await BleakScanner.discover(timeout=15, return_adv=True), trả radio về Off. Lúc 18:01:38, 18:01:53 và 18:02:08 thấy 5, 7 và 6 thiết bị. Cả ba lượt đều có SoraHome-9CA6, UUID 7a9a0000-a631-4c94-a562-2461cbe1a69c, RSSI −30, −35 và −35 dBm. Không mở phiên BLE.
- PowerShell System.IO.Ports.SerialPort COM6 115200, DtrEnable và RtsEnable đều false, ReadExisting mỗi giây trong 20 giây tới 18:02:37. Đếm 33 OFFLINE, 0 WIFI:OK, 0 MQTT:OK, không thấy mã reason mới. Lỗi 201 và 15 thuộc lần đo trước. Chưa đủ căn cứ kết luận sai mật khẩu.
- Node v24.22.3 trong sora-mqtt-mobile/4-mobile-react-native chạy node --test __tests__/connectivity.test.mjs __tests__/homeWifi.test.mjs __tests__/rememberHome.test.mjs __tests__/remoteWifi.test.mjs đạt 36/36. Không kiểm tra radio Android. Get-FileHash SHA-256 rút gọn cho src/components/WifiSetup.js là 1c339ffb56ec, cho SmartHomeIoT-com6-ble/.../SoraNetwork.cpp là 478d6d71419e.

## Đề xuất cho nút Tìm thiết bị

1. Dùng phiên quản trị đã liên kết nếu mạch online. Khi ngoại tuyến, tìm BLE ngay cả khi điện thoại không có Internet. Nếu chỉ có một mạch đã ghép, tự kết nối. Nhiều mạch thì cho chọn theo hậu tố. Lần đầu quét QR riêng của mạch một lần để xác thực. Chỉ lưu thông tin ghép nối trong SecureStore. Không tự tin cậy tên Bluetooth.
2. Tự chạy wifi.list và wifi.scan rồi chờ wifi.scan.result sau xác thực. Bỏ bước bấm Chọn Wi-Fi. Hiện mạng 2,4 GHz trong tầm ESP32, gộp tên trùng, xếp theo tín hiệu, đánh dấu Đang dùng và Đã lưu. Cho nhập tên mạng ẩn. Firmware hiện giữ tối đa 10 kết quả mỗi lượt. Nếu SESSION_BUSY do đang thử kết nối lại, thử quét lại có giới hạn. Cần phân biệt quét lỗi với danh sách trống.
3. WifiSetup.js hiện gọi edit(n,true) cho mọi mạng nhìn thấy. Với mạng đã lưu, dùng wifi.reorder theo SSID để kết nối và ưu tiên nếu thành công. Giữ Đổi mật khẩu và Quên mạng riêng. Mạng mới dùng wifi.save với verifyNow=true. SoraNetwork.cpp thử trước khi ghi NVS, giới hạn 5 mạng theo SoraProfiles.h. Khi đầy, cho chọn mạng cần quên. Không trả mật khẩu về app hoặc ghi vào log. Nếu thất bại, giữ cấu hình cũ. Phân biệt có IP với MQTT đã online.
4. Tách thông báo theo quyền Android, Bluetooth tắt, không thấy quảng bá, GATT, xác thực, đọc thông tin, quét Wi-Fi và kết nối router. Chỉ ghi bước, mã lỗi và thời gian. SoraBle.cpp có thể dừng BLE để nhường RAM cho TLS sau 45 giây không hoạt động. Hàm capNhatWiFiVaMqtt thử mở lại khi mất Wi-Fi 15 giây. Nếu có IP nhưng mất máy chủ và BLE đã tắt, cần bổ sung mở lại BLE có thời hạn khi MQTT mất kéo dài, kiểm thử RAM và phục hồi TLS. Không yêu cầu RESET trong luồng thường.

## Điều kiện nghiệm thu còn thiếu

Điện thoại Android thật cần ghi nhận bước lỗi của bản đang cài. Thử ghép lần đầu, tìm lại khi không Internet, chọn mạng mới, chọn lại mạng đã lưu không nhập mật khẩu, thử sai mật khẩu không mất mạng cũ, tắt bật nguồn và mất router chính. Xác nhận mạch tự nối lại, có dữ liệu mới trên máy chủ và vẫn xử lý cảnh báo. Không đổi cấu hình mạch hay phát hành APK trong lần rà soát này.

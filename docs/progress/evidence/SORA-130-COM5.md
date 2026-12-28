# Sora Home 1.3.0 · COM5 · 27/12/2026

Giờ Việt Nam, Windows, Arduino CLI, Arduino ESP32 4.0.0, esptool 5.3.1. NET-001, checkout D:/sora130, integration/sora-1.3.0 nền ecdce00 và thay đổi cục bộ tại SmartHome_ESP32_WiFi_MQTT.ino, SoraNetwork.h, SoraNetwork.cpp. Không thay hợp đồng MQTT.

## M1 và chuyển đổi

- Serial Monitor 115200 trước reset báo ngoại tuyến. Người dùng xác nhận vùng an toàn và cho phép sao lưu, reset, ghi riêng ứng dụng đúng bo. Đối chiếu định danh phần cứng với biên bản riêng COM6, chip ESP32-D0WD-V3 16 MB trùng. Ứng dụng đang chạy trùng SHA-256 của 1.1.5 với 1.916.992 byte đầu. OTA chọn app0 tại 0x10000, 3 MiB.
- esptool --chip esp32 --port COM5 --baud 921600 --after no-reset read-flash 0 0x1000000 và verify-flash 0 trên bản sao thành công. Bản sao toàn bộ flash SHA-256 fbce6e9ddc654ecf6891c6d017b727203a21445ec34b254846badc591a41cc19. Thư mục riêng D:/SoraHome-private/COM5-130-20261227/backup có SHA256SUMS, flash, bảng phân vùng, NVS, otadata, app0 và app1. Không đưa dữ liệu này vào Git. Nếu cần quay lui, xác minh lại bo và hash, lưu trạng thái mới trước, kiểm tra định dạng NVS và quyền phục hồi. Không tự khôi phục toàn flash.
- Hai bản ghi 504 byte hợp lệ CRC, thế hệ 2 và 3, đều có hai hồ sơ. Kinn đứng thứ hai và khớp cấu hình riêng. Bật SORA_IMPORT_INITIAL_WIFI_ONCE=1 trong bản riêng. Ứng dụng chuyển đổi và ưu tiên mạng có sẵn, không thay mật khẩu. Không xóa phân vùng. Chưa đọc lại NVS sau khởi động.
- Arduino CLI compile --fqbn esp32:esp32:esp32:FlashSize=16M,PartitionScheme=app3M_fat9M_16MB --jobs 4. RAM tĩnh 69.284 byte, ảnh 1.947.232 byte, esptool image-info checksum và hash hợp lệ. Cảnh báo LiquidCrystal I2C dành cho AVR. Uploader kiểm tra lại bo rồi write-flash 0x10000 riêng ứng dụng SHA-256 49e7f0e2d57a6e5dcb000f3a28167a5b6f24913ceaffbd47afcc049f0b66085f, esptool xác nhận hash trùng.
- Mã nguồn đồng bộ số phiên bản khởi động và device.info, bổ sung log số điểm phát, trạng thái nhận IP, RSSI và kết quả ghi PWM. Khi ghi PWM thất bại không cập nhật góc đã yêu cầu. Không có phản hồi vị trí vật lý từ SG90.
- PowerShell verify_firmware_contract.ps1 đạt 53, verify_wifi_setup.ps1 và verify_lcd_pairing.ps1 đạt. Node test_profiles.mjs đạt 17 và test_lcd_claim.mjs đạt 15 với CLANGXX của Android NDK 27.1 sau lần đầu thiếu clang++ trên PATH.

## Sau khởi động và M2

15:06:55, PWM AUTO mục tiêu 15° trả thành công, LCD và DHT20 được nhận diện. Có hai hồ sơ, SoftAP và BLE khởi động. 15:07:03 có 9 điểm phát, danh sách 9, một hồ sơ nhìn thấy. Các vòng thử có lỗi 15 (hết thời gian bắt tay), 201 (không thấy điểm phát), 36 (rời mạng). Không kết luận mật khẩu sai. Đến 15:09 chưa có IP. Đây là quét tự động của bo, chưa phải nghiệm thu USB-1 qua trang.

## Web và VPS

Nhóm QA báo npm test 64/64, Edge 159 Playwright 13 kích thước × 6 trang, 9 ca thao tác, 14 ca mạng, 5 ca cháy. Service Worker thử ngoại tuyến ở 320, 390 và 1440 px. HTTPS 14/14 tệp khớp build gia đình, chưa thiết lập Cache-Control rõ ràng. API báo 4/4 dịch vụ gia đình healthy, TLS từ Windows xác minh qua CA riêng, VAPID chính chưa cấu hình. PostgreSQL đọc trước nạp có 28.882 mẫu, gần nhất 16:49:44 ngày 25/12. Chưa thay đổi VPS hoặc gửi lệnh điều khiển.

Tiếp tục USB-1 đến USB-5 theo kế hoạch. Cần người tại chỗ kiểm tra portal, điện thoại 4G/5G, điện độc lập và xác nhận cơ cấu. Chưa nghiệm thu Push, PWA trên máy thật, H/W, 48 ca hoặc chạy bền 24 giờ.

## LCD setup-v2 · COM5 ngày 27/12

- Đã đọc lại 2 MiB đầu và ghép với phần còn lại từ bản sao đúng bo. esptool verify-flash 0 đối chiếu toàn bộ 16 MiB trùng. Bản sao ngoài Git ở COM5-130-20261227/LCD/backup, flash SHA-256 0197fac7b497611016c85d24f2db62a9c9a56419925992ee55c7e7347690a38f. NVS thế hệ 4, hai mạng, Kinn đầu tiên. Không bật lại import. Ảnh trước lưu riêng previous-app.bin, cần đối chiếu hash 49e7f0e2 trước khi xem xét phục hồi.
- SoraDisplay.h và sketch thay vòng 4 giây bằng trạng thái tham gia điểm phát, đăng nhập và nhận IP. BLE ghép mới qua giữ nút khi khởi động theo HANDOFF_CHECKLIST. Cảnh báo cháy ưu tiên. Giữ thời hạn bảo mật điểm phát 5 phút. clang++ -std=c++17 -fsyntax-only test_display.cpp đạt 9 ca, kiểm tra tĩnh, profile và claim đạt.
- Arduino CLI cùng cấu hình 16 MB, app 1.947.456 byte, esptool image-info hợp lệ. 15:24:57 ghi riêng địa chỉ 0x10000, hash xác minh thành công. SHA-256 937e64fe9ea1f868ae25657541bb7f6c21ca4dbb27d27f13c6b0c17c6fd41454. Không ghi phân vùng NVS.
- Sau reset, ESP32 báo DOWNLOAD_BOOT và chờ nạp. Không có mẫu sau thử reset qua RTS. Cần kiểm tra BOOT/IO0, nhả EN, đối chiếu Serial 115200 và màn hình. Chưa nghiệm thu thực tế.

- 15:28:56–15:29:18 sau khi người dùng rút dây nạp và reset, ứng dụng chạy, COM5 115200 có 10 và 27 mẫu, người dùng nhìn thấy MK AP trên màn hình. Đã hết vướng DOWNLOAD_BOOT. Còn ngoại tuyến với các mã 15 và 201. Windows không thấy điểm phát trong lần liệt kê đó. Chờ xác nhận từ điện thoại và thử chuyển trang, chưa nghiệm thu USB-1.
- 15:33:21–15:33:33, Windows SerialPort COM5 115200, setup-v2 937e64fe. Sau khi người dùng thấy Ma web rồi báo nghi báo cháy giả và LCD lỗi, đọc 25 mẫu ngoại tuyến, lửa 3901–4027, đèn đỏ và bơm tắt, không có cờ báo cháy. PostgreSQL SELECT max trong giao dịch chỉ đọc vẫn ở 25/12. Không thu được thời điểm phát sinh. Chưa xác định nguyên nhân, chưa reset, chưa đổi ngưỡng.
- 15:43–15:45, setup-v2, Windows WlanScan và netsh wlan show networks mode=bssid thấy SoraHome 98% trên 2,4 GHz kênh 6. COM5 115200 còn ngoại tuyến, quét 6 điểm phát, mã STA 15 và 201. Điện thoại hiện Ma web theo người dùng. ADB chỉ thấy giả lập. Chưa có IP phía điện thoại hay mã lỗi Chrome, không kết luận hết phiên.

## Portal v3 · COM5 ngày 27/12

- Điện thoại có địa chỉ DHCP, mở trang HTTP thấy tiêu đề thiếu biểu mẫu. Playwright Edge thử HTML gốc 2.800 byte đầu tái hiện hình ảnh, 15.556 byte đủ có ô mã. Chưa có trace HTTP trên điện thoại để kết luận chắc chắn nguyên nhân.
- D:/sora130, thay đổi cục bộ SoraPortal.cpp gửi từng khối 1.024 byte, xử lý ghi thiếu, log số byte đã ghi vào socket. SoraPortalPage.h có liên kết tải lại cho trang dở và chỉ bật đăng nhập khi script sẵn sàng. SoraNetwork.cpp tạm hoãn thử tự động tối đa 60 giây sau khi điện thoại vào mạng khi chưa liên kết Wi-Fi. Giữ yêu cầu quét và thử mạng thủ công. Thời hạn điểm phát vẫn là 5 phút.
- Windows, python -X utf8 -B test_web_portal.py với HTTP mô phỏng đạt ca trang dở, đăng nhập và các luồng quản lý mạng. verify_lcd_pairing.ps1, verify_wifi_setup.ps1 và verify_firmware_contract.ps1 đạt. ESP32 core 4.0.0, bản sao PortalFix/backup 05dfa8abeb552e1c verify-flash khớp 16 MiB. NVS thế hệ 4 có 2 hồ sơ, Kinn đầu tiên. Đã đối chiếu đúng bo và app trước với LCD/application.bin.
- esptool write-flash 0x10000 chỉ ghi ứng dụng 1.947.648 byte SHA-256 d3ec5740aa22f716ec7f61ed931342d1142fd1319392900b70a2e472e7e87071. Hash verified. 15:58:21 ROM chờ nạp. Chờ tháo dây nạp và reset, chưa thấy dữ liệu ứng dụng.
- 16:00:31–16:01:28, Windows SerialPort COM5 115200, portal v3 d3ec5740 chạy sau reset. Hai lần theo dõi 13 và 91 mẫu. Quét tự động 9 điểm phát, 1 hồ sơ hiện. 16:01:28 ứng dụng ghi 15.734/15.734 byte vào socket. Chưa xác nhận Chrome hiển thị, đăng nhập, quét từ trang hoặc kết nối Kinn.

- 16:06:41–16:08:17 ngày 27/12/2026, COM5 115200 portal v3 d3ec5740. Người dùng nhập Kinn. Serial Wi-Fi OK, MQTT OK lúc 16:07:01, thêm 64 giây không thấy mất kết nối. Docker logs broker gia đình khớp client của bo. PostgreSQL giao dịch chỉ đọc SELECT trên Readings từ 16:07 có 65 mẫu trong 74,096 giây, khoảng cách tối đa 3,207 giây, không có FireAlert. Bốn cặp PWM IN/OUT thành công, chưa quan sát chuyển động. Không gửi lệnh. Chưa đọc SSID trực tiếp, kiểm tra SignalR, thao tác qua 4G hoặc nguồn độc lập.

## 27/12 · Bản 4G cố định, thay các hướng dẫn portal trên bo này

- Bản tạm ab2d421d ưu tiên điểm phát nhưng vẫn có dự phòng. Theo lựa chọn mới đã thay bằng bản riêng Fixed4G ngoài Git trong thư mục COM5-130-20261227. Chỉ thử một SSID đã cấp qua WiFi.begin, thử lại mỗi 15 giây khi chưa nhận IP. Không gọi quét danh sách, không chuyển sang hồ sơ NVS, không phát AP cấu hình, không chạy BLE hoặc nhận lệnh đổi mạng. Wi-Fi vẫn dùng radio 2,4 GHz của ESP32, Internet qua điện thoại. Không chỉnh Web hoặc VPS.
- Trước nạp, esptool verify-flash toàn bộ 16 MiB trùng bản sao 1513c823c6c380c734d1ba90a721c2499b5b5b04d56320d1f356ff51e24c8a07, app0 trùng Demo/application.bin. NVS hai hồ sơ vẫn còn. Trở về chức năng portal cần ảnh PortalFix/application.bin và xác nhận an toàn trước khi ghi. Không đưa bản riêng hoặc ảnh ứng dụng vào Git.
- Windows, Arduino ESP32 4.0.0, Arduino CLI FQBN esp32:esp32:esp32:FlashSize=16M,PartitionScheme=app3M_fat9M_16MB. verify_firmware_contract.ps1 chạy với bản sao mã không có secrets.h đạt 53 kiểm tra tĩnh. Còn cảnh báo LiquidCrystal I2C dành cho AVR. esptool image-info hợp lệ, write-flash 0x10000 riêng ứng dụng 1.123.984 byte 6f2c28f9db2d4cd1522e9a7f3a0b13f03d170c7ec503be24e99c3c17211a9b34, xác minh hash đạt.
- COM5 115200 tự khởi động 16:27:36. SSID trùng cấu hình và có IP 16:27:41, RSSI -27 dBm. MQTT TLS 16:28:03. Đối chiếu docker logs broker theo định danh đúng bo và SELECT chỉ đọc trên Readings kể từ khi reset. VPS nhận 63 mẫu trong hơn 72 giây, không có lần ngắt MQTT trong khoảng kiểm tra. Chưa thử mất sóng, nguồn độc lập và điều khiển qua Web.
- 28/12, Windows. Đã thay lối tắt cũ bằng Sora Home 1.3.0 - ESP32 4G.lnk trên Desktop. WScript.Shell kiểm tra đích Arduino IDE và đối số sketch Fixed4G. Đối chiếu mã nguồn với bản merged của Arduino CLI và Get-FileHash application.bin trùng 6f2c28f9. Không sao chép cấu hình lên Desktop, không upload.

## 28/12 · Cùng bo chuyển sang COM7

Windows, bản riêng Fixed4G/Fire170. Đã tạm dừng Serial Monitor do cổng bận. Chỉ đổi NGUONG_LUA từ 15 thành 170, điều kiện nhỏ hơn liên tục 1 giây. verify_firmware_contract.ps1 đạt 53. Arduino CLI cấu hình như trên và image-info hợp lệ, còn cảnh báo LiquidCrystal I2C AVR. Đối chiếu ID, app cũ và verify-flash 16 MiB khớp 50e283aa. esptool 5.3.1 --port COM7 --after no-reset write-flash 0x10000 xác minh hash b16ca22b99a78c1f84c2ea677d83d2ca14771c24a940c5ee1067cf7f8e9d868f. Không ghi NVS. Để bo chờ người dùng reset. Chưa thử thực tế, có nguy cơ báo giả tăng. Bản cũ ở Fire170/previous.bin và previous.ino.
- 28/12, Arduino IDE 2.3.11 trên Windows. Đối chiếu sketch Fixed4G và mã merged lúc 10:08, ngưỡng 200, chỉ thay hằng số so với bản trước. Build 10:09:09 có FlashSize=4M, PartitionScheme=default. Đọc Serial Monitor 10:10:00–10:12:34, 309 mẫu, thấp nhất 161, không thấy cờ cháy. Khoảng in 500 ms không đủ chứng minh mọi lần đọc 100 ms đều dưới 200. Không kiểm chứng ảnh trong flash, không reset hay nạp lại.

- 28/12, COM7 Fixed4G/Fire230. Xác minh app0 cũ trùng ảnh Arduino IDE e3ed058c ngưỡng 200. Bản sao verify-flash 16 MiB d08bdafe, bảng phân vùng 4M/default, app0 0x10000 kích thước 0x140000. Chỉ đổi NGUONG_LUA thành 230. Điều kiện nhỏ hơn 230 liên tục 1 giây. Kiểm tra hợp đồng 53 đạt. Arduino CLI, image-info và esptool write-flash --after no-reset thành công, hash ứng dụng F96791A408E9158917FF03352CBFD27FCB610DBC51F7AB2118073487984DC186. Giữ NVS, bản cũ ở Fire230/ide200.bin. Chờ reset và kiểm tra thực tế, chưa hiệu chuẩn nguy cơ báo giả.

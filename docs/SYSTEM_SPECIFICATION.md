# Sora Home · Hệ thống và hướng dẫn sử dụng

**Ngày 26/12/2026** · [Web](https://smarthome-4ae.duckdns.org/) · [Tải Android 1.1.10](https://smarthome-4ae.duckdns.org/downloads/SoraHome-1.1.10-v14.apk) · [Tiến độ và minh chứng](progress/index.html)

Web và Android 1.1.10 đã phát hành thử. Mạch COM6 có minh chứng nạp 1.1.5. NET120 đã biên dịch, chưa nạp lên bo và chưa nghiệm thu thực tế. Cài APK không tự cập nhật ESP32. Muốn ghép bằng mã LCD 6 số cần nâng cấp firmware một lần.

| Bạn cần làm gì? | Đọc phần nào? |
|---|---|
| Xem phương án đơn giản hóa | [Đặc tả Wi-Fi trên Android và Web](WIFI_SPEC.md) |
| Kết nối lần đầu | [Mạch 1.1.5](#mach-cu) · [Android với NET120](#android) · [Trình duyệt tại chỗ](#tai-cho) |
| Đổi router hoặc điện thoại | [Đổi Wi-Fi](#doi-mang) · [Quản lý từ xa](#tu-xa) · [Ghép lại](#ghep-lai) |
| Kiểm tra lỗi | [Chẩn đoán](#chan-doan) · [Thử trên mạch](#thu-mach) |
| Phát triển và kiểm thử | [Kiến trúc và yêu cầu](#kien-truc) · [Sơ đồ chân](#pinout) · [Nghiệm thu ESP32](#kiem-thu-esp32) · [48 ca Wi-Fi](#tc-wifi) |
| Tra cứu tài liệu khác | [Hợp đồng MQTT, API và tài khoản](MQTT_API_CONTRACT.md) · [Phát triển và vận hành](TEAM_WORKFLOW_AND_GIT_RULES.md) |


<a id="wifi"></a>

## Kết nối Wi-Fi

### 1. Chọn đúng cách kết nối

| Tình huống | Cách làm |
|---|---|
| Mạch đang dùng bản 1.1.5, có thẻ riêng hoặc đã ghép trước đây | Dùng [cách dành cho mạch cũ](#mach-cu). |
| Màn hình bộ điều khiển hiện **Ma ghep** | [Ghép lần đầu bằng Android](#android). |
| Đã ghép và mang thiết bị đến nơi có Wi-Fi mới | [Chọn mạng mới](#doi-mang). Bình thường chỉ nhập mật khẩu Wi-Fi. |
| Không có app hoặc Bluetooth không dùng được | Nếu mạch hiện **MK AP** và **Ma web**, dùng [trình duyệt tại chỗ](#tai-cho). |
| Đang ở xa và mạch vẫn trực tuyến | Dùng [quản lý từ xa](#tu-xa) nếu đã liên kết và có quyền Admin. |
| Đổi điện thoại, mất dữ liệu hoặc cần thay chủ | Xem [cách ghép lại](#ghep-lai) trước khi thao tác. |

#### Phân biệt các mã trên bản NET120

| Thông tin | Nhập ở đâu? | Dùng khi nào? |
|---|---|---|
| **Ma ghep** · 6 số | Ứng dụng Android | Ghép điện thoại lần đầu hoặc cấp lại quyền. Mã có hiệu lực 2 phút. |
| **MK AP** · 10 số | Cài đặt Wi-Fi của điện thoại | Vào mạng tạm do ESP32 phát để mở trang cục bộ. |
| **Ma web** · 6 số | Trang nội bộ của ESP32 | Đăng nhập phiên cấu hình tại chỗ. |
| Mật khẩu Wi-Fi nhà | Sau khi chọn tên mạng | Cho ESP32 kết nối router hoặc điểm phát sóng mới. |
| Mã liên kết trình duyệt | Sao chép giữa Web Sora Home và trang nội bộ | Cấp quyền quản lý từ xa cho một trình duyệt. Có thể bỏ qua nếu chỉ dùng app. |

Hai mã 6 số có mục đích riêng. **Không nhập Ma web vào ô Ma ghep.** Không chia sẻ ảnh LCD có mã, QR, mật khẩu hoặc thông tin tài khoản.

### 2. Mức xác minh theo thành phần

| Thành phần | Vai trò | Mức xác minh |
|---|---|---|
| ESP32 | Đọc cảm biến, điều khiển thiết bị, lưu mạng và tự kết nối lại | Trên 1.1.5, Windows từng xác thực Bluetooth và yêu cầu bo quét được 8 rồi 7 mạng. Chưa xác nhận ghép thành công bằng điện thoại thật. |
| Android 1.1.10 | Tìm mạch gần, ghép, chọn Wi-Fi, quản lý từ xa khi đủ quyền | APK đã tải và đối chiếu chữ ký. 103/103 kiểm thử logic. Đã nâng cấp từ mã 13 trên máy ảo. Đây là APK thử nghiệm ký Android Debug. |
| Web 1.1.10 | Xem trạng thái, quản lý mạng và hướng dẫn phục hồi | Đã kiểm tra trang đăng nhập trên domain. 47/47 kiểm thử logic và 12/12 ca trình duyệt với thiết bị mô phỏng. |
| API, MQTT, PostgreSQL và Web trên VPS | Xác thực, chuyển yêu cầu, nhận dữ liệu và lưu lịch sử | Lúc 09:44 ngày 26/12, cả 4 dịch vụ báo khỏe. Chưa xác nhận ESP32 đang gửi dữ liệu mới. |
| Firmware NET120 | Mã ghép LCD, kết nối lại, trang cục bộ và cấp quyền trình duyệt | Đã kiểm tra tính toàn vẹn của firmware dành cho bo 16 MB. Trang nội bộ đạt 8/8 ca trình duyệt mô phỏng. Chưa thử radio, LCD hay đổi mạng trên bo thật. |

Mã thử nghiệm nằm ở các nhánh riêng, chưa hợp nhất vào master. [Biên bản 1.1.10 và ảnh kiểm thử](progress/evidence/NET-001-v120.md) ghi phiên bản, lệnh và kết quả. [Bảng tiến độ](progress/index.html) theo dõi các phần còn chờ nghiệm thu.

### 3. Hệ thống hoạt động như thế nào?

1. **Khi cấp nguồn**, ESP32 đọc tối đa 5 cấu hình Wi-Fi đã lưu trong bộ nhớ của mạch và thử theo thứ tự ưu tiên. Nếu mạng đầu không vào được, mạch thử các mạng còn lại rồi chờ trước khi thử tiếp. Khi dùng mạng dự phòng, mạch định kỳ tìm lại mạng ưu tiên.
2. **Khi ở gần**, Android tìm mạch bằng Bluetooth năng lượng thấp (BLE). Sau khi xác thực, chính ESP32 quét các mạng Wi-Fi 2,4 GHz quanh nó. Vì vậy danh sách có thể khác danh sách Wi-Fi trên điện thoại. Không cần kết nối điện thoại vào mạng SoraHome khi dùng luồng Bluetooth.
3. **Khi ghép lần đầu**, mạch và điện thoại xác nhận thông tin liên kết. App giữ thông tin này trong kho bảo mật của điện thoại, mạch giữ bản tương ứng trong bộ nhớ. Mã LCD hết hiệu lực sau khi ghép thành công. Lần sau app có thể xác thực lại bằng liên kết đã lưu.
4. **Khi đổi Wi-Fi**, mạch thử mạng trước khi thay cấu hình chính. Tại chỗ, mạch kiểm tra đã vào đúng mạng và nhận địa chỉ IP. Khi đổi từ xa, mạch còn phải kết nối lại máy chủ MQTT. Nếu thử thất bại, mạch giữ cấu hình trước và thử quay lại. Nếu router cũ đã biến mất, mạch vẫn có thể ngoại tuyến.
5. **Khi đã trực tuyến**, ESP32 gửi dữ liệu cảm biến qua MQTT. Backend lưu dữ liệu và cập nhật Web, app qua SignalR. Yêu cầu đổi Wi-Fi từ xa đi qua API và MQTT trên kênh riêng được mã hóa. Người dùng cần kiểm tra thời điểm dữ liệu mới nhất để biết mạch đã liên lạc lại.
6. **Khi mất mạng**, mạch tiếp tục chạy logic cục bộ. NET120 thử mở lại BLE sau khoảng 15 giây mất Wi-Fi. Mạng cấu hình tạm mở theo phiên 5 phút, có khoảng nghỉ tối thiểu 30 giây trước khi mở lại nếu vẫn mất Wi-Fi. Khi đã có mạng, BLE có thể tạm dừng để dành bộ nhớ cho kết nối bảo mật.

Các khoảng thời gian trên là điều kiện trong mã nguồn. Chưa có số đo thực tế cho NET120. Khi thiếu bộ nhớ, kết nối máy chủ có thể chậm khoảng 2 phút lúc chờ ghép lần đầu.

<a id="mach-cu"></a>
### 4. Thao tác với mạch hiện tại 1.1.5

1. Cài đè APK 1.1.9 nếu chữ ký tương thích. Giữ dữ liệu app để tránh mất liên kết cũ.
2. Cấp nguồn cho mạch, bật Bluetooth và đứng cách mạch khoảng 1–2 mét. Chọn **Thiết lập Wi-Fi cho bộ điều khiển** ở màn hình đăng nhập.
3. Nếu app đã nhớ thiết bị, để app kết nối lại hoặc chọn **Kết nối bằng khóa đã nhớ**.
4. Nếu cần xác thực, chọn đúng mạch, mở **Thiết bị đời cũ dùng thẻ mã riêng?**, nhập mã trên thẻ rồi chọn **Xác nhận thẻ thiết bị**. Có thể dùng QR của thẻ cũ. Khi không tìm thấy mạch, tùy chọn QR trực tiếp cần thẻ có địa chỉ BLE và mạch vẫn phải bật BLE.
5. Sau khi kết nối, chọn Wi-Fi và nhập mật khẩu mạng. Nếu không còn thẻ và điện thoại chưa lưu liên kết, không dùng mã của trang Wi-Fi cũ thay cho mã ghép. Cần khôi phục thông tin hợp lệ hoặc nâng cấp firmware.

[Xem bằng chứng trên mạch 1.1.5](progress/evidence/NET-001-v115.md) · [Chẩn đoán lỗi không thấy sóng](#chan-doan)

<a id="android"></a>
### 5. Ghép lần đầu bằng Android sau khi nạp NET120

1. Bật nguồn, đợi LCD hiện tên dạng **SoraHome-XXXX** và dòng **Ma ghep**. Màn hình có thể luân phiên hiển thị các mã. Nếu có cảnh báo cháy, xử lý cảnh báo trước.
2. Mở app, chọn **Thiết lập Wi-Fi cho bộ điều khiển**. Nếu đã đăng nhập, vào **Cài đặt → Kết nối Wi-Fi**. Cho phép quyền **Thiết bị ở gần** hoặc quyền vị trí nếu Android phiên bản cũ yêu cầu.
3. Đối chiếu bốn ký tự cuối của tên thiết bị. Nếu chỉ có một mạch, app có thể chọn sẵn. Nhập **Ma ghep** trong 2 phút rồi nhấn **Ghép thiết bị**. Chờ app lưu liên kết và tự kết nối lại.
4. Nhấn **Chọn Wi-Fi** nếu danh sách chưa mở. Chọn mạng 2,4 GHz mà mạch nhìn thấy hoặc **Nhập tên mạng Wi-Fi khác…** nếu mạng ẩn.
5. Nhập mật khẩu mạng, bật **Kết nối thử ngay bây giờ** và nhấn **Kết nối Wi-Fi**. Chờ kết quả. Khi cần quản lý từ xa, đăng nhập Admin và kiểm tra dữ liệu mới trên bảng điều khiển.

**Tự nhận diện** nghĩa là lần sau mở chức năng kết nối, app ưu tiên phiên từ xa hợp lệ nếu mạch online hoặc thử liên kết Bluetooth đã lưu khi ở gần. Người dùng không cần nhập lại mã LCD chỉ vì tắt app, mất điện hoặc đổi Wi-Fi. Điện thoại vẫn cần ở gần và bật Bluetooth nếu mạch mất Internet.

<a id="doi-mang"></a>
### 6. Đổi địa điểm, đổi mật khẩu và lưu mạng dự phòng

| Nhu cầu | Thao tác |
|---|---|
| Mang từ nhà đến trường | Cấp nguồn, chờ mạch thử các mạng đã lưu. Nếu chưa có mạng phù hợp, bật Bluetooth, mở app gần mạch, chọn **Đổi Wi-Fi** hoặc **Chọn Wi-Fi**, chọn mạng mới và nhập mật khẩu. |
| Mang về nhà | Nếu Wi-Fi nhà vẫn còn trong danh sách và mật khẩu đúng, để mạch tự thử lại. Kiểm tra tên mạng đang dùng. |
| Router giữ tên nhưng đổi mật khẩu | Vào **Quản lý mạng đã lưu → Đổi mật khẩu**. Nếu mạch đã ngoại tuyến, thực hiện tại chỗ. |
| Muốn lưu thêm điểm phát sóng điện thoại | Dùng kết nối gần, chọn **Thêm mạng dự phòng**, nhập thông tin, tắt thử ngay rồi nhấn **Lưu mạng dự phòng**. Mạng chưa thử sẽ ở trạng thái chờ xác minh. |
| Đã đủ 5 mạng | Xóa một mạng dự phòng không còn dùng rồi thêm mạng khác. Tránh xóa mạng đang kết nối trước khi có phương án thay thế. |

Ưu tiên mạng 2,4 GHz có mật khẩu thông thường. Mạng yêu cầu đăng nhập qua trình duyệt, tài khoản trường học hoặc chỉ phát 5 GHz chưa được xác nhận hỗ trợ.

<a id="tai-cho"></a>
### 7. Dùng trình duyệt điện thoại khi không có Internet

1. Chờ LCD hiện **MK AP**. Vào cài đặt Wi-Fi của điện thoại, chọn mạng **SoraHome-XXXX** đúng với tên mạch và nhập 10 số. Chọn giữ kết nối nếu điện thoại cảnh báo không có Internet.
2. Mở [http://192.168.4.1](http://192.168.4.1) trong trình duyệt. Địa chỉ này chỉ dùng khi điện thoại đang kết nối trực tiếp vào mạng của mạch.
3. Nhập 6 số **Ma web**, nhấn **Xác nhận**. Không nhập mật khẩu tài khoản Sora Home tại đây.
4. Nhấn **Tìm mạng gần đây**, chọn tên Wi-Fi, nhập mật khẩu và nhấn **Lưu mạng**. Bỏ chọn lưu dự phòng nếu muốn kết nối ngay.
5. Kết nối lại Internet trên điện thoại và kiểm tra trạng thái. Phiên đăng nhập cục bộ hết hạn sau 3 phút không thao tác. Nếu mạng tạm đã đóng, chờ phiên mới và đọc lại mã trên LCD.

<a id="tu-xa"></a>
### 8. Đổi Wi-Fi từ xa trên Web hoặc app

**Điều kiện** gồm tài khoản Admin hợp lệ, bộ điều khiển còn liên lạc được với máy chủ và thiết bị quản lý đã được liên kết. Nếu router cũ đã tắt và ESP32 không có mạng dự phòng, cần đến gần mạch để thực hiện mục 5 hoặc 7.

- **Android** dùng liên kết đã tạo khi có phiên Admin. Vào **Cài đặt → Kết nối Wi-Fi**. Khi hiện **Quản lý từ xa**, chọn mạng và thử kết nối. Nếu chưa liên kết được với máy chủ, mở lại chức năng khi đã đăng nhập và đang ở gần mạch.
- **Web** vào **Cài đặt → Quản lý Wi-Fi**. Khi trình duyệt đã được cấp quyền, chọn **Đổi Wi-Fi**, nhập thông tin và chờ xác nhận. Không gửi lại lệnh nhiều lần khi đang chờ kết quả.

#### Cấp quyền cho Web lần đầu

Thực hiện một lần trên trình duyệt cá nhân khi ở gần mạch. Có thể bỏ qua nếu chỉ dùng Android.

1. Trên Web Sora Home, nhấn **Tạo mã liên kết → Sao chép mã**. Giữ tab này mở.
2. Vào mạng tạm của mạch và đăng nhập trang nội bộ theo mục 7 trong tab khác. Mở **Cấp quyền đổi Wi-Fi từ xa**, dán mã yêu cầu vào ô khóa công khai, nhấn **Liên kết Web** và sao chép phản hồi.
3. Kết nối lại Internet, quay về tab Sora Home, dán phản hồi và chọn **Xác minh và liên kết**. Mạch phải lên mạng để hoàn thành xác minh.

Bản thử hỗ trợ một điện thoại chủ và một liên kết trình duyệt độc lập. Liên kết trình duyệt mới thay thế trình duyệt cũ. Muốn thu hồi quyền trên mạch, dùng **Thu hồi liên kết Web** tại trang nội bộ.

<a id="ghep-lai"></a>
### 9. Đổi điện thoại hoặc mất liên kết

Chỉ áp dụng với NET120 khi cần đổi chủ, mất dữ liệu ghép hoặc chuyển từ mạch đã có liên kết quản trị cũ. **Không cần thao tác này khi chỉ đổi Wi-Fi.**

1. Giữ nút đèn/PIR trên bo khi cấp nguồn. Tránh nút BOOT.
2. Thả khi LCD hiện **Tha nut de ghep**, trong khoảng giây 6–15 sau khi cấp nguồn.
3. Mở app trên điện thoại mới và ghép lại theo mục 5. Sau khi xác nhận thành công, quyền cũ bị thay thế, liên kết Web cũ bị thu hồi. Danh sách Wi-Fi vẫn được giữ.

### 10. Kiểm tra kết quả và xử lý sự cố

| Hiện tượng | Cách xử lý |
|---|---|
| App không thấy bộ điều khiển | Kiểm tra nguồn, Bluetooth và quyền. Đến gần mạch, đợi rồi nhấn **Tìm lại thiết bị**. Xem **Chi tiết hỗ trợ** để ghi mã lỗi. |
| Không thấy SoraHome trong danh sách Wi-Fi điện thoại | Kiểm tra LCD có hiện MK AP không. Nếu dùng app qua Bluetooth, có thể tiếp tục mà không cần mạng tạm. |
| Không có Ma ghep hoặc mã bị từ chối | Xác định phiên bản firmware, phân biệt Ma web với Ma ghep. Nếu đã có chủ, thử liên kết đã nhớ trước khi ghép lại. |
| Đã kết nối Wi-Fi nhưng chưa trực tuyến | Mạch đã vào router nhưng có thể chưa tới máy chủ. Kiểm tra Internet của router và thời điểm dữ liệu cảm biến cập nhật. |
| Đã lưu dự phòng hoặc chờ xác minh | Thông tin đã lưu, chưa chứng minh mật khẩu đúng. Chỉ thử khi có mạng đó trong vùng phủ. |
| Báo giữ mạng cũ | Kiểm tra tên mạng, mật khẩu và vùng phủ. Nếu mạng cũ không còn, tiếp tục bằng Bluetooth hoặc trang nội bộ. |

**Mốc nghiệm thu còn thiếu** là thử trên ESP32 và điện thoại thật, ghép lần đầu, tắt mở nguồn, đổi sang router khác, thử sai mật khẩu, quay về mạng đã lưu và xác nhận Web nhận dữ liệu mới. Chưa có kết quả thực tế cho toàn bộ chuỗi này trên NET120.

<a id="chan-doan"></a>

## Chẩn đoán khi điện thoại không thấy ESP32

### Trước đây chạy đến đâu?

Các mốc dưới đây là kết quả đã lưu ngày 25/12, không phải phép đo mới trên bo.

| Giờ địa phương | Bằng chứng | Điều có thể kết luận |
|---|---|---|
| 15:59 | [Serial, BLE và cơ sở dữ liệu](progress/evidence/BLE-20261225.md) | Windows thấy đúng UUID, đọc được ba endpoint GATT. Lúc 15:59:19 BLE tạm dừng cho TLS, 15:59:21 MQTT OK. Quét tiếp không còn thấy mạch, trong khi có 13 bản ghi trong phút gần nhất. Đây là một trường hợp mất quảng bá khi mạch vẫn hoạt động. |
| 18:01–18:02 | [Ba lần quét độc lập](progress/evidence/NET-001-discovery-20261225.md) | Cả ba đều thấy mạch từ −30 đến −35 dBm. COM6 có 33 mẫu OFFLINE. Mạch có thể phát BLE dù chưa vào được mạng. |
| Sau nạp 1.1.5 | [Biên bản nạp và thử](progress/evidence/NET-001-v115.md) và D:/sora115-flash.log | Ghi 1.916.992 byte, xác minh hash thành công. Hai phiên Windows qua Security 2 đọc được hai hồ sơ và quét ra 8 rồi 7 mạng. Bản trước từng trả SESSION_BUSY. Chưa chứng minh kết nối router mới. |
| 18:18–18:25 | [APK 9 và 10](progress/evidence/NET-001-v115.md) | 1.1.5 có báo cáo Bluetooth bận từ người dùng. Windows vẫn thấy BLE ở hai lượt kiểm tra sau đó. 1.1.6 mở được bước xin quyền camera trên máy ảo. Chưa có lần thử đồng thời với điện thoại thật. |

**Log Android Studio và ADB.** Không tìm thấy thư mục log Android Studio ở vị trí mặc định trong LocalAppData/Google. Đã đọc 6 tệp device-logcat.txt trong hai bộ Maestro tại D:/Android/tmp/NET001-evidence và net001-recheck-20261225-131150, tổng 16.161 dòng. Cả sáu có gói nettest, cũng có tham chiếu tên gói chính. Các tên SoraHome tìm được là ABCD và XXXX. Không có 9CA6, BluetoothLeScanner, BluetoothGatt, SoraWifi, SCAN_FAILED hay FATAL EXCEPTION trong các tệp này. Không có dòng khớp không đồng nghĩa radio chưa từng chạy.

[Biên bản AVD](progress/evidence/NET-001-AVD-20261225.md) xác nhận Android 15 API 35 dùng BLE, camera và API giả cho 77 + 26 bước. Lượt 277 dòng theo PID chỉ còn số đếm. D:/scr117.log cũng chỉ ra emulator-5584. Lúc rà soát, adb devices -l trả danh sách trống. **Chưa tìm được Logcat của điện thoại thật cho lần lỗi.** Chưa có phép đo điện thoại nhìn thấy SSID SoftAP của bo này.

**Cách đọc kết quả.** Điện thoại tìm mạch qua BLE, ESP32 phát mạng tạm để mở trang cục bộ, còn chính ESP32 quét router để vào mạng nhà. Một trong ba bước thành công chưa chứng minh hai bước kia hoạt động. Mã STA 201 cho biết mạch không tìm được điểm truy cập. Mã 36 ghi nhận mạch rời mạng. Không thể kết luận sai mật khẩu chỉ từ hai mã này.

Ghi phiên bản APK, mẫu điện thoại, thời điểm cấp nguồn, trạng thái LCD và mã trong **Chi tiết hỗ trợ**. Đối chiếu với [log trước đây](progress/evidence/NET-001-discovery-20261225.md) và [bản phát hành 1.1.9](progress/evidence/NET-001-v119.md). Không xóa dữ liệu ứng dụng trước khi kiểm tra liên kết đã lưu.

<a id="thu-mach"></a>

## Kiểm tra khi có mạch

| Bước | Phép thử và tiêu chí quyết định |
|---|---|
| 1. Giữ hiện trạng | Ghi phiên bản APK, thời gian từ khi cấp nguồn, LCD và trạng thái mạng. Chưa xóa NVS, dữ liệu app hay nạp firmware. Thu Logcat của gói com.khoa2026.smarthomeiot và Bluetooth hệ thống, đối chiếu Serial 115200 cùng giờ. |
| 2. Đo song song | Dùng Android và máy quan sát độc lập quét thụ động BLE, đồng thời xem danh sách Wi-Fi. Đo lúc đang lỗi, sau đó mới khởi động lại có kiểm soát. Ghi tại 0–15, 45–90 và sau 300 giây. Không để máy quan sát chiếm kết nối GATT hoặc suất AP duy nhất. |
| 3. Khoanh vùng | Cả hai mất BLE trùng log paused for TLS thì kiểm tra cửa sổ ghép. Máy khác thấy đúng UUID nhưng Android không thấy thì kiểm tra quyền, callback và bộ lọc. Có GATT nhưng không lưu được thì kiểm tra Security 2, device.info và kho bảo mật. AP không xuất hiện ngay lúc mở thì kiểm tra cấu hình build và kết quả softAP. |
| 4. So sánh phiên bản | Cùng bo, cùng điện thoại và điều kiện sóng, thử bản cũ rồi nâng tại chỗ lên bản mới đã xác minh. Mỗi bản thử ít nhất 3 lượt. Chỉ kết luận lỗi hồi quy nếu tái hiện được và xác định bước đầu tiên khác nhau. |
| 5. Nghiệm thu | Thêm bo mới trên Android và trình duyệt không dùng camera. Mở lại 10 lần, khởi động lại, đổi router, thử sai mật khẩu, mất Internet, thu hồi máy, thử mã hết hạn và tài khoản không có quyền. Xác minh hồ sơ cũ còn dùng được, MQTT có bản tin mới, cảnh báo và tự động hóa vẫn chạy. Theo dõi 24 giờ và đối chiếu 48 ca NET-001. |

Chỉ mở rộng phát hành sau khi thử trên một bo và điện thoại thật. Nếu ghép mới hoặc phục hồi mạng lỗi, tắt luồng mới, giữ cách kết nối đã xác thực và bản firmware tương thích NVS. Không đánh dấu nghiệm thu bằng kết quả AVD.

<a id="kien-truc"></a>

## Kiến trúc và yêu cầu chức năng

Các yêu cầu dưới đây dùng để nghiệm thu. Kết quả từng phiên bản nằm trong [bảng tiến độ](progress/index.html).

### 1. Kiến trúc và nơi lưu dữ liệu

- ESP32 xử lý cảm biến, nút bấm và cơ cấu chấp hành tại chỗ, duy trì tự động khi mất mạng.
- ESP32 ↔ MQTT broker ↔ backend C#; Web React và Mobile React Native/Expo ↔ backend qua REST/SignalR. Mobile là app native Expo, Web là ứng dụng trình duyệt.
- Broker mẫu hiện tại: `broker.emqx.io:1883`; telemetry `smarthome/khoa2026/telemetry`, command `smarthome/khoa2026/command`. Đây là cấu hình phát triển, chưa nghiệm thu bảo mật triển khai Internet.
- Backend bản nền dùng MQTT worker tự triển khai qua TCP, không mặc định đã dùng MQTTnet. Cổng backend5000, SignalR `/hubs/smarthome`. Hub broadcast dữ liệu; lệnh điều khiển đi qua REST `POST /api/device/command`.
- Master vẫn bản nền JSON/in-memory. Nhánh bàn giao `khoa-sky/team-integration-20261204` đã hợp nhất PostgreSQL, migration/storage/DI/tests và Compose local dùng5433/DB smarthome. Chưa merge master. PostgreSQL nhằm lưu readings, event logs, counters và trạng thái mới nhất; không giữ trạng thái ESP32 online từ lần chạy trước như bằng chứng mạch đang kết nối.
- Không yêu cầu ESP32 và backend cùng Wi-Fi nếu đều truy cập được broker. Client phải truy cập được URL backend; dùng khác mạng cần môi trường HTTPS/WebSocket, auth và bảo mật MQTT hoàn tất theo backlog.

```mermaid
flowchart LR
    ESP[ESP32: cảm biến và điều khiển] <-->|MQTT| MQ[Broker]
    MQ <-->|MQTT| BE[Backend C#]
    BE --> DB[(JSON bản nền / PostgreSQL nhánh)]
    WEB[Web React] -->|REST đọc và gửi lệnh| BE
    MOB[Mobile Expo] -->|REST đọc và gửi lệnh| BE
    BE -->|SignalR| WEB
    BE -->|SignalR| MOB
```

### 2. Các luồng chính

1. **Telemetry:** ESP32 gửi15trường theo hợp đồng mỗi1giây hoặc khi thay đổi trạng thái. Backend nhận/chuẩn hóa, cập nhật latest state, phát ReceiveTelemetry; khi trạng thái đổi thì ghi log/counters và phát NewEventLog/ReceiveSummary theo logic worker. Lưu mẫu đọc khác với tần suất broadcast: bản nền lưu khi giá trị đổi hoặc qua5giây.
2. **Điều khiển:** Web/Mobile POST cmd/value; backend kiểm tra5nhóm lệnh và publish MQTT. Phản hồi success/brokerDelivered/optimistic state không thay thế xác nhận mạch đã thực thi; cần telemetry và log tương ứng.
3. **Thao tác tại mạch:** nút/cảm biến xử lý local trước, telemetry đưa trạng thái lên backend rồi SignalR đồng bộ các client. Mất Wi-Fi vẫn phải giữ tự động tại ESP32.
4. **Báo cháy:** ESP32 xử lý còi/đèn và ngắt bơm theo firmware; fireAlert truyền lên backend và client hiển thị cảnh báo. Rung/âm thanh trên client phải được thử trên môi trường thật; có mã chưa phải đạt nghiệm thu.
5. **Lịch sử/thống kê:** client gọi summary/history/logs/export-csv; mỗi client dùng một base URL cho REST, SignalR và CSV. Reconnect/snapshot/live events không được nhân đôi nhật ký.
6. **Mất kết nối:** backend bản nền đánh dấu ESP32 offline khi quá6giây không có gói. Client cần phân biệt backend không truy cập được với ESP32 offline; reconnect không nhân listener/timer. Chưa đo latency/FPS trên mạch và điện thoại thật.

### 3. Yêu cầu chức năng và tiêu chí nghiệm thu

Các ID FR dưới đây được giữ từ tài liệu yêu cầu cũ để không mất phạm vi khi gom tài liệu. Đây là **mục tiêu cần kiểm chứng**, không kế thừa checkbox hoặc tỷ lệ hoàn thành cũ.

#### FR-01 — Nhóm FR-01: Yêu cầu Chức năng tại Bo mạch Phần cứng (`ESP32 Embedded Firmware`)

| Mã YC | Tên Chức năng | Mô tả Chi tiết Yêu cầu Kỹ thuật | Tiêu chí Nghiệm thu (Pass/Fail) |
| :-: | :--- | :--- | :--- |
| **FR-01.1** | **Giám sát môi trường & Hiển thị LCD tại chỗ** | Đọc nhiệt độ (`°C`), độ ẩm khí (`%`) từ `DHT20` mỗi `1.5s` và độ ẩm đất (`%`) mỗi `0.5s`. Hiển thị trực tiếp lên màn hình `LCD1602` dòng 1 (`T:..C Am:..%`) và dòng 2 (`Dat:..% TT`). | Màn hình LCD hiển thị rõ nét, không bị rác chữ hay treo khi máy bơm đóng/ngắt. |
| **FR-01.2** | **Báo cháy khẩn cấp đa kênh tại mạch** | Khi cảm biến lửa `IO34 < 15` liên tục trong `1.0s`: Kích hoạt Còi `IO19` kêu ngắt quãng nhanh, Cụm 2 Đèn Đỏ `IO14` chớp đồng bộ theo còi, LCD hiện `"!! CANH BAO !! / PHAT HIEN LUA!"`, ngắt máy bơm ngay nếu đang bơm. | Ban ngày không báo giả; khi dí bật lửa/đèn sát cảm biến 1 giây thì hú còi + chớp 2 đèn đỏ ngay lập tức. |
| **FR-01.3** | **Chiếu sáng thông minh & Nút bấm 2 chế độ** | - Khi `!khoaPIR`: Có người đi qua (`PIR:CO`) -> Đèn Trắng `IO32` tự bật sáng và giữ sáng luôn.<br>- **Bấm nhả ngắn nút `IO25` (`< 1.2s`):** Bật/Tắt Đèn Trắng (khi tắt sẽ khóa tạm PIR 5 giây).<br>- **Ấn đè giữ nút `IO25` (`>= 1.2s`):** Đảo chế độ `khoaPIR` (Khóa PIR: tắt đèn + kêu 1 tiếng Bíp dài `300ms`; Mở lại PIR: kêu 2 tiếng Bíp ngắn). | Quơ tay đèn tự sáng giữ nguyên; bấm nhả tắt đèn; đè giữ 1.2s nghe tiếng Bíp rõ ràng và LCD đổi sang `PIR:OFF`. |
| **FR-01.4** | **Giàn phơi tự động theo mưa chống giật** | - Khi cảm biến mưa `IO23 == LOW` liên tục `3 lần đọc (0.6s)` -> Xác nhận mưa, quay Servo `IO33` về `165°` (Thu đồ).<br>- Khi khô ráo liên tục `2.0s` -> Quay Servo ra `15°` (Phơi đồ).<br>- Sau khi quay `0.6s` phải ngắt xung giữ PWM (`ledcWrite(0)`). | Đụng nhẹ vào dây Servo không quay nhầm; nhỏ nước lên tấm kẽm 0.6s Servo thu đồ êm, không kêu rè rè. |
| **FR-01.5** | **Tưới cây tự động theo đợt & Bảo vệ bơm** | - Khi đất khô `< 30%` trong 3 lần đo liên tiếp -> Bật Relay Bơm `IO26` trong `2.5s` + Chớp 2 Đèn Đỏ `IO14` mỗi `0.25s`, sau đó nghỉ `12s` chờ nước ngấm.<br>- Nếu tưới đủ `5 đợt` mà đất chưa lên `>= 40%` -> Tự động khóa bơm (`khoaBom = true`, LCD hiện `LOI:DAT`). | Máy bơm chạy đúng 2.5s rồi nghỉ 12s; chớp 2 đèn đỏ khi bơm; tự khóa sau 5 lần nếu rút cảm biến đất ra ngoài. |
| **FR-01.6** | **Kết nối Wi-Fi / MQTT Không chặn (`Offline-First`)** | Kết nối Wi-Fi và MQTT Broker ở chế độ chạy ngầm. Gửi gói tin JSON `telemetry` mỗi `1s` (hoặc ngay khi có sự kiện đổi trạng thái) và nhận lệnh tại `command`. | Khi tắt Wi-Fi hoặc mất mạng, nút bấm vật lý và mọi cảm biến trên mạch vẫn phản hồi tức thì 100%, không bị đơ. |

---

#### FR-02 — Nhóm FR-02: Yêu cầu Chức năng Giao diện Điều khiển Từ xa (`Web & Mobile Remote Control`)

| Mã YC | Tên Chức năng | Mô tả Chi tiết Yêu cầu Kỹ thuật | Tiêu chí Nghiệm thu (Pass/Fail) |
| :-: | :--- | :--- | :--- |
| **FR-02.1** | **Hiển thị Trạng thái Kết nối Mạch (`Online/Offline`)** | Hiển thị huy hiệu `ESP32 ONLINE` (Xanh) khi nhận được gói tin MQTT đều đặn, và tự chuyển sang `CHỜ DỮ LIỆU / OFFLINE` (Cam/Đỏ) nếu quá 6 giây mạch không phản hồi. | Rút nguồn ESP32 sau 6s Web báo Offline; cắm nguồn lại Web tự báo Online màu xanh. |
| **FR-02.2** | **Giám sát 4 Thẻ Cảm biến Thời gian thực** | Hiển thị trực tiếp Nhiệt độ (`°C`), Độ ẩm không khí (`%`), Độ ẩm đất (`%` kèm thanh tiến trình màu) và Trạng thái Lửa / Thời tiết mưa qua `SignalR`. | Nhiệt độ, độ ẩm, đất, mưa trên Web khớp 100% với màn hình LCD1602 và Serial Monitor. |
| **FR-02.3** | **Điều khiển Đèn Trắng & Khóa/Mở PIR 2 Chiều** | - Có nút `Bật Đèn Trắng` / `Tắt Đèn Trắng` từ xa.<br>- Có nút `Khóa PIR (Chế độ Đi ngủ)` / `Mở Lại PIR` từ xa.<br>- Đồng bộ 2 chiều: Bấm nút vật lý `IO25` trên mạch thì trạng thái trên Web/Mobile tự nhảy theo ngay lập tức. | Bấm Khóa PIR trên Web/Điện thoại -> Còi trên mạch kêu Bíp dài và LCD hiện `PIR:OFF`. Bấm nút trên mạch -> Web tự đổi màu nút. |
| **FR-02.4** | **Điều khiển Giàn phơi Servo 3 Chế độ** | Cung cấp 3 nút chế độ: `Tự Động Theo Mưa (AUTO)`, `Cưỡng Bức Đưa Đồ Ra (15°)`, `Cưỡng Bức Thu Đồ Vào (165°)`. Hiển thị góc hiện tại của Servo trên giao diện. | Bấm `Thu Đồ Vào (165°)` trên Web -> Servo trên mạch quay ngay về 165°; bấm `Tự Động` -> Servo quay lại theo cảm biến mưa. |
| **FR-02.5** | **Điều khiển Máy bơm & Mở khóa Lỗi từ xa** | Cung cấp 3 nút: `Tưới Ngay (2.5s)`, `Dừng Bơm`, và `Mở Khóa Bơm` (để reset trạng thái `khoaBom` từ xa sau khi châm thêm nước). Hiển thị số đợt tưới hiện tại (`0/5`). | Bấm `Tưới Ngay` trên Web -> Máy bơm trên mạch chạy 2.5s và 2 Đèn Đỏ chớp nháy. |
| **FR-02.6** | **Cảnh báo Cháy Khẩn cấp & Test Báo động từ xa** | - Khi `fireAlert == true`: Tự động bung hộp thoại Đỏ chớp nháy toàn màn hình trên Web & Điện thoại.<br>- Có nút `Test Còi & 2 Đèn Đỏ (2s)` để kiểm tra hệ thống báo động từ xa. | Khi đốt lửa gần cảm biến -> Màn hình Web đỏ rực cảnh báo ngay. Khi bấm nút `Test Còi & 2 Đèn Đỏ` -> Mạch kêu bíp và chớp đèn đỏ 2 giây. |

---

#### FR-03 — Nhóm FR-03: Yêu cầu Chức năng Dashboard Quản lý & Thống kê (`Analytics Dashboard`)

| Mã YC | Tên Chức năng | Mô tả Chi tiết Yêu cầu Kỹ thuật | Tiêu chí Nghiệm thu (Pass/Fail) |
| :-: | :--- | :--- | :--- |
| **FR-03.1** | **Thẻ Thống kê Tổng hợp (`KPI Summary Cards`)** | Tính toán và hiển thị: Nhiệt độ `Cao nhất (Max) / Thấp nhất (Min) / Trung bình (Avg)`, Độ ẩm khí & đất trung bình, Tổng số đợt máy bơm đã tưới, Lượng nước ước tính (`ml`), Số lần phát hiện người (`PIR`), Số lần mưa, Số lần báo cháy. | Các con số thống kê tự động tăng lên chính xác mỗi khi có sự kiện phát sinh. |
| **FR-03.2** | **Biểu đồ Biến thiên Môi trường Thời gian thực** | Vẽ biểu đồ trực quan so sánh sự biến thiên của Nhiệt độ (`°C`), Độ ẩm không khí (`%`) và Độ ẩm đất (`%`) qua các mốc thời gian gần nhất. | Biểu đồ tự động cập nhật thêm cột/điểm mới khi dữ liệu từ mạch gửi về mà không cần tải lại trang. |
| **FR-03.3** | **Bảng Nhật ký Hoạt động (`System Audit Logs`) & Bộ lọc** | Tự động ghi lại thời gian, phân loại (`[BAO_CHAY]`, `[TUOI_CAY]`, `[GIAN_PHOI]`, `[PIR]`, `[DIEU_KHIEN]`), nguồn kích hoạt và nội dung chi tiết. Có thanh nút lọc nhanh theo từng loại sự kiện. | Mọi thao tác bấm nút trên Web hoặc cảm biến kích hoạt trên mạch đều xuất hiện thành dòng lịch sử mới trên đầu bảng. |
| **FR-03.4** | **Xuất Báo cáo Thống kê ra File Excel (`.CSV`)** | Cung cấp nút `Xuất Báo Cáo Excel (.CSV)` tải về file tổng hợp toàn bộ Nhật ký sự kiện và Lịch sử đo đạc cảm biến (định dạng `UTF-8 with BOM`). | Tải file `.csv` về mở bằng Microsoft Excel hiển thị rõ ràng, không bị lỗi font chữ tiếng Việt có dấu. |

---


### 4. Yêu cầu vận hành và kiểm chứng

- Mục tiêu độ trễ điều khiển dưới200ms khi môi trường mạng/broker ổn định được giữ từ yêu cầu cũ; chưa đo, cần ghi điều kiện và số liệu thực. Không tuyên bố0ms hay realtime tuyệt đối.
- ESP32 tiếp tục tự động khi mất Wi-Fi/MQTT; không chặn vòng xử lý khi chờ reconnect.
- Web hiển thị được trên màn hình laptop/điện thoại; Mobile cần đo trên thiết bị. Unit test/bundle không chứng minh UX hoặc FPS.
- Cài đặt theo README, phiên bản project và lockfile. Bản PostgreSQL cần DB, migration và biến môi trường; dotnet không tự đọc .env. Tài liệu zero-config JSON cũ không áp dụng cho PostgreSQL.
- Chỉ nghiệm thu dữ liệu bền vững khi đã kiểm tra restart, sao lưu/khôi phục và nhất quán ID/counters.
- HTTPS/WebSocket, bảo vệ API/MQTT, cấu hình URL, bản cài và hướng dẫn bàn giao nằm trong backlog tracker; chưa mở thêm UI/OTA/push notification ngoài phạm vi đã giao.

Checklist phần cứng thực thi theo [bản chụp kiểm thử](progress/evidence/firmware-checklist-snapshot.md); chi tiết chân dây theo [sơ đồ chân](#pinout). Khi đặc tả và hành vi đang có khác nhau, ghi issue/tiêu chí còn thiếu, không tự coi cả hai đã đạt.

<a id="pinout"></a>

## Sơ đồ chân và đấu nối ESP32

Bảng dưới đây thống kê chính xác từng lỗ cắm trên **Breadboard 830 lỗ (60 hàng)** và **Bo mạch chủ Vietduino ESP32 N16**. Nếu có bất kỳ dây nào bị tuột trong quá trình vận chuyển hoặc demo, chỉ cần tra đúng bảng này để cắm lại:

| STT | Thiết bị / Khối | Chân / Màu dây trên thiết bị | Cắm vào lỗ trên Breadboard | Cắm vào chân trên Bo chủ ESP32 |
| :-: | :--- | :--- | :--- | :--- |
| **1** | **Màn hình LCD1602**<br>*(MKE-M07)* | ⚫ Đen (GND)<br>🔴 Đỏ (5V)<br>🟡 Vàng (SDA)<br>🟢 Xanh lá (SCL) | **`b1`**<br>**`b5`**<br>**`b9`**<br>**`b13`** | *(Nhận từ `a1`)*<br>*(Nhận từ `a5`)*<br>*(Nhận từ `a9` – `IO21`)*<br>*(Nhận từ `a13` – `IO22`)* |
| **2** | **Cảm biến Nhiệt/Ẩm**<br>*(MKE-S11 DHT20)* | ⚫ Đen (GND)<br>🔴 Đỏ (5V)<br>🟡 Vàng (SDA)<br>🟢 Xanh lá (SCL) | **`c1`**<br>**`c5`**<br>**`c9`**<br>**`c13`** | *(Chung đường `a1`)*<br>*(Chung đường `a5`)*<br>*(Chung đường `a9` – `IO21`)*<br>*(Chung đường `a13` – `IO22`)* |
| **3** | **Còi báo động**<br>*(MKE-M03 Buzzer)* | ⚫ Đen (GND)<br>🔴 Đỏ (5V)<br>🟡 Vàng (SIG) | **`d1`**<br>**`d5`**<br>— | *(Chung đường `a1`)*<br>*(Chung đường `a5`)*<br>**`IO19`** *(Hàng rào Phải)* |
| **4** | **Cảm biến Lửa**<br>*(MKE-S04)* | ⚫ Đen (GND)<br>🔴 Đỏ (5V)<br>🟡 Vàng (SIG) | **`b15`**<br>**`b20`**<br>— | *(Chung đường `a15`)*<br>*(Chung đường `a20`)*<br>**`IO34`** *(Lỗ 2 Trái–Dưới)* |
| **5** | **Cảm biến Độ ẩm đất**<br>*(LM393)* | Chân GND<br>Chân VCC<br>Chân AO (Analog)<br>Chân DO | **`c15`**<br>**`c20`**<br>—<br>*Để trống* | *(Chung đường `a15`)*<br>*(Chung đường `a20`)*<br>**`IO35`** *(Lỗ 1 Trái–Dưới)*<br>— |
| **6** | **Cảm biến Chuyển động**<br>*(PIR HC-SR501)* | Chân GND *(sát góc)*<br>Chân VCC *(gần Diode đen)*<br>Chân OUT *(chân giữa)* | **`d15`**<br>**`d20`**<br>— | *(Chung đường `a15`)*<br>*(Chung đường `a20`)*<br>**`IO27`** *(Lỗ 5 Trái–Dưới)* |
| **7** | **Mạch Relay 1 Kênh**<br>*(MKE-M05)* | ⚫ Đen (GND)<br>🔴 Đỏ (5V)<br>🟡 Vàng (SIG)<br>Ốc COM *(giữa)*<br>Ốc NO *(phải)*<br>Ốc NC *(trái)* | **`e15`**<br>**`e20`**<br>—<br>—<br>—<br>*Để trống* | *(Chung đường `a15`)*<br>*(Chung đường `a20`)*<br>**`IO26`** *(Lỗ 6 Trái–Dưới)*<br>**`3V3`** *(Lỗ 2 Trái–Trên)*<br>*(Nối dây Đỏ `+` Máy bơm)*<br>— |
| **8** | **Máy bơm nước mini**<br>*(3–6VDC)* | 🔴 Dây Đỏ (+)<br>⚫ Dây Đen (-) | —<br>**`Cột dọc vạch Xanh (-)`** | *(Vặn vào ốc `NO` của Relay)*<br>*(Thoát qua `e1 -> a1`)* |
| **9** | **Mạch Đèn LED trắng**<br>*(MKE-M01 10mm)* | ⚫ Đen (GND)<br>🔴 Đỏ (5V)<br>🟡 Vàng (SIG) | **`Cột dọc vạch Xanh (-)`**<br>**`c25`**<br>— | *(Thoát qua `e1 -> a1`)*<br>*(Nhận từ `a25`)*<br>**`IO32`** *(Lỗ 4 Trái–Dưới)* |
| **10** | **Động cơ Servo**<br>*(SG90 0–180°)* | 🟤 Nâu (GND)<br>🔴 Đỏ (5V)<br>🟠 Cam (Tín hiệu) | **`Cột dọc vạch Xanh (-)`**<br>**`d25`**<br>— | *(Thoát qua `e1 -> a1`)*<br>*(Nhận từ `a25`)*<br>**`IO33`** *(Lỗ 3 Trái–Dưới)* |
| **11** | **Cảm biến Nước mưa**<br>*(HS0217V)* | Chân GND<br>Chân VCC<br>Chân DO (Digital)<br>Chân AO | **`Cột dọc vạch Xanh (-)`**<br>**`e25`**<br>—<br>*Để trống* | *(Thoát qua `e1 -> a1`)*<br>*(Nhận từ `a25`)*<br>**`IO23`** *(Hàng rào Phải)*<br>— |
| **12** | **Nút bấm 4 chân**<br>*(Bật/Tắt & Khóa PIR)* | 4 chân bắc rãnh giữa<br>Chân Trái–Trên (`a31`)<br>Chân Phải–Dưới (`j33`) | **`e31, h31, e33, h33`**<br>**`a31` -> `Cột dọc (-)`**<br>**`j33`** | —<br>*(Thoát qua `e1 -> a1`)*<br>**`IO25`** *(Lỗ 7 Trái–Dưới)* |
| **13** | **Cụm 2 Đèn LED Đỏ 2 chân**<br>*(Cảnh báo Cháy & Bơm)* | Chân DÀI (+) Đèn 1 & Đèn 2<br>Chân NGẮN (-) Đèn 1 & Đèn 2<br>Dây tín hiệu dương (`a40`)<br>Dây thoát âm (`a41`) | **`c40`** *(Đèn 1)* & **`e40`** *(Đèn 2)*<br>**`c41`** *(Đèn 1)* & **`e41`** *(Đèn 2)*<br>**`a40`**<br>**`a41` -> `Cột dọc (-)`** | *(Nhận tín hiệu từ `a40`)*<br>*(Thoát âm qua `a41`)*<br>**`IO14`** *(Hàng rào Trái–Dưới)*<br>*(Thoát qua `Cột dọc (-) -> e1`)* |
| **14** | **Dây Nguồn & Cầu nối**<br>*(Xương sống mạch)* | Nguồn GND Khu 1<br>Nguồn GND Khu 2<br>Nguồn 5V chính<br>Bus I2C (`SDA` / `SCL`)<br>Cầu nối trên Breadboard<br>Cầu nối dọc Cột âm `(-)` | **`a1`**<br>**`a15`**<br>**`a25`**<br>**`a9`** / **`a13`**<br>**`e1->Cột(-)`**, **`b25->a5`**, **`e5->a20`**<br>**`Cột(-) Hàng 25 -> Cột(-) Hàng 55`** | **`GND`** *(Lỗ 10 Trái–Trên)*<br>**`GND`** *(Lỗ 9 Trái–Trên)*<br>**`5V`** *(Lỗ 8 Trái–Trên)*<br>**`IO21`** *(Lỗ 2 Phải)* / **`IO22`** *(Lỗ 1 Phải)*<br>—<br>*(Nối thông âm nửa trên & nửa dưới)* |

<a id="kiem-thu-esp32"></a>

## Kiểm thử ESP32

Đối chiếu theo đúng phiên bản đang nạp và ghi lại cả hiện tượng vật lý lẫn dữ liệu phản hồi. Các dấu kiểm lịch sử ở [bản đối chiếu gốc](progress/evidence/firmware-checklist-snapshot.md). Xem [hướng dẫn bàn giao bo](../1-firmware-esp32/HANDOFF_CHECKLIST.md).

### 1. Checklist 15 trường Telemetry

**Topic:** `smarthome/khoa2026/telemetry` (`SmartHome_ESP32_WiFi_MQTT.ino:19`)
**Chu kỳ dự kiến:** mỗi `1s`, hoặc gửi ngay khi có thay đổi trạng thái (`canGuiCapNhatNgay`) (`SmartHome_ESP32_WiFi_MQTT.ino:666-670`).

#### 1.1. Đối chiếu tĩnh 15 trường

| STT | Trường JSON | Kiểu | Giá trị/ý nghĩa dự kiến | Nguồn firmware | Đối chiếu hợp đồng | Kết quả tĩnh |
| :-: | :--- | :---: | :--- | :--- | :---: | :---: |
| 1 | `temp` | float | Nhiệt độ °C từ DHT20 | `nhietDo` (`:362-365`, `:598`) | Có | ✅ TĨNH |
| 2 | `hum` | float | Độ ẩm không khí % | `doAmKhi` (`:363-365`, `:598`) | Có | ✅ TĨNH |
| 3 | `soil` | int | Độ ẩm đất 0–100% | `phanTramDat` (`:304`, `:598`) | Có | ✅ TĨNH |
| 4 | `flame` | int | ADC cảm biến lửa, `< 15` là có lửa | `giaTriLua` (`:189`, `:598`) | Có | ✅ TĨNH |
| 5 | `fireAlert` | bool | `true` khi đang báo cháy | `coLua` (`:601`) | Có | ✅ TĨNH |
| 6 | `pir` | bool | `true` khi PIR phát hiện người | `coNguoi` (`:755`, `:602`) | Có | ✅ TĨNH |
| 7 | `pirLocked` | bool | `true` khi PIR bị khóa (chế độ đi ngủ) | `khoaPIR` (`:602`) | Có | ✅ TĨNH |
| 8 | `rain` | bool | `true` khi xác nhận có mưa | `coMua` (`:602`) | Có | ✅ TĨNH |
| 9 | `servoAngle` | int | `15` (phơi) hoặc `165` (thu) | `gocServoHienTai` (`:603`) | Có | ✅ TĨNH |
| 10 | `servoMode` | string | `"AUTO"` / `"OUT"` / `"IN"` | `svMode` (`:594-595`, `:603`) | Có | ✅ TĨNH |
| 11 | `lightOn` | bool | Đèn trắng đang bật | `denBat` (`:604`) | Có | ✅ TĨNH |
| 12 | `redLedOn` | bool | Cụm 2 đèn đỏ đang chớp/bật | `denDoBat` (`:604`) | Có | ✅ TĨNH |
| 13 | `pumpOn` | bool | Máy bơm đang chạy | `bomState == BOM_CHAY` (`:605`) | Có | ✅ TĨNH |
| 14 | `pumpLocked` | bool | Bơm bị khóa an toàn sau 5 đợt | `khoaBom` (`:605`) | Có | ✅ TĨNH |
| 15 | `pumpCount` | int | Số đợt tưới liên tiếp `0–5` | `soLanTuoi` (`:605`) | Có | ✅ TĨNH |

#### 1.2. Kiểm thử runtime Telemetry (dự kiến)

| STT | Kịch bản | Cách thực hiện | Kết quả mong đợi (Pass) | Trạng thái |
| :-: | :--- | :--- | :--- | :---: |
| T1 | Gói tin đủ 15 trường | Mở MQTTX subscribe `smarthome/khoa2026/telemetry` | Mỗi gói JSON có **đúng 15 khóa**, đúng tên/kiểu như bảng 1.1 | ⬜ CHƯA CHẠY |
| T2 | Chu kỳ publish | Quan sát 10 gói liên tiếp trên MQTTX/Serial | Khoảng `1s`/gói khi không có sự kiện; gửi ngay khi đổi trạng thái | ⬜ CHƯA CHẠY |
| T3 | Giá trị khớp thực tế | So sánh MQTTX với LCD1602 và Serial Monitor | `temp`, `hum`, `soil`, `flame`, `pir`, `rain` khớp 100% | ⬜ CHƯA CHẠY |
| T4 | Trạng thái thiết bị khớp | Bật/tắt đèn, khóa PIR, quay servo, chạy bơm | `lightOn`, `pirLocked`, `servoAngle`, `servoMode`, `pumpOn`, `pumpCount` cập nhật đúng | ⬜ CHƯA CHẠY |
| T5 | Online detection phía Backend | Chạy `SmartHome.Api`, quan sát SignalR | Backend nhận telemetry và báo `ONLINE`; rút nguồn quá 6s báo `OFFLINE` | ⬜ CHƯA CHẠY |

> **Ghi chú tĩnh:** Thứ tự/khóa JSON trong firmware khớp hợp đồng; `hum` được format `%.0f` (không có phần thập phân) dù hợp đồng ghi `float` — cần xác nhận đây là chủ đích hiển thị, không phải lỗi hợp đồng.

---

### 2. Checklist 5 lệnh điều khiển

**Topic:** `smarthome/khoa2026/command` (`SmartHome_ESP32_WiFi_MQTT.ino:20`)
**Hàm xử lý:** `xuLyLenhMqtt()` (`:470-536`) — so khớp chuỗi không phân biệt hoa/thường.

#### 2.1. `LIGHT` — Đèn trắng `IO32`

| Giá trị `value` | Hành vi dự kiến | Nguồn | Runtime |
| :---: | :--- | :--- | :---: |
| `ON` | Bật đèn trắng | `:476-477` | ⬜ CHƯA CHẠY |
| `OFF` | Tắt đèn + khóa tạm PIR 5s | `:478`, `:106`, `:270-271` | ⬜ CHƯA CHẠY |
| `TOGGLE` | Đảo trạng thái đèn | `:479` | ⬜ CHƯA CHẠY |

- [ ] Publish `{"cmd":"LIGHT","value":"ON"}` → đèn sáng, telemetry `lightOn=true`.
- [ ] Publish `{"cmd":"LIGHT","value":"OFF"}` → đèn tắt, PIR không tự bật đèn trong 5s, telemetry `lightOn=false`.
- [ ] Publish `{"cmd":"LIGHT","value":"TOGGLE"}` → trạng thái đảo đúng.

#### 2.2. `PIR_LOCK` — Khóa/mở PIR `IO27`

| Giá trị `value` | Hành vi dự kiến | Nguồn | Runtime |
| :---: | :--- | :--- | :---: |
| `LOCK` | Khóa PIR, tắt đèn, bíp dài `300ms` | `:481-483`, `:110-116` | ⬜ CHƯA CHẠY |
| `UNLOCK` | Mở PIR, bíp 2 tiếng ngắn | `:482`, `:117-125` | ⬜ CHƯA CHẠY |
| `TOGGLE` | Đảo trạng thái khóa PIR | `:484` | ⬜ CHƯA CHẠY |

- [ ] `LOCK` → nghe 1 bíp dài, LCD hiện `PIR:OFF`, telemetry `pirLocked=true`.
- [ ] `UNLOCK` → nghe 2 bíp ngắn, telemetry `pirLocked=false`.
- [ ] PIR bị khóa thì quơ tay không tự bật đèn.

#### 2.3. `SERVO` — Giàn phơi `IO33`

| Giá trị `value` | Hành vi dự kiến | Nguồn | Runtime |
| :---: | :--- | :--- | :---: |
| `AUTO` | Tự động theo mưa (mưa → `165°`, khô → `15°`) | `:497-500`, `:260-266` | ⬜ CHƯA CHẠY |
| `OUT` | Cưỡng bức quay ra `15°` | `:487-491` | ⬜ CHƯA CHẠY |
| `IN` | Cưỡng bức thu vào `165°` | `:492-496` | ⬜ CHƯA CHẠY |

- [ ] `OUT` → servo về `15°`, `servoMode="OUT"`, `servoAngle=15`.
- [ ] `IN` → servo về `165°`, `servoMode="IN"`, `servoAngle=165`.
- [ ] `AUTO` → servo chạy theo cảm biến mưa, `servoMode="AUTO"`.
- [ ] Sau `0.6s` ngắt xung PWM (`ledcWrite(0)`), servo không rung rè (`:239-242`).

#### 2.4. `PUMP` — Máy bơm `IO26`

| Giá trị `value` | Hành vi dự kiến | Nguồn | Runtime |
| :---: | :--- | :--- | :---: |
| `START` | Tưới ngay 1 đợt `2.5s` (không chạy nếu đang báo cháy) | `:508-513`, `:316-329` | ⬜ CHƯA CHẠY |
| `STOP` | Ngắt bơm ngay | `:514-515`, `:331-337` | ⬜ CHƯA CHẠY |
| `UNLOCK` | Mở khóa `[KHOA BOM]`, reset `pumpCount=0` | `:504-507` | ⬜ CHƯA CHẠY |

- [ ] `START` → bơm chạy đúng `2.5s`, 2 đèn đỏ chớp mỗi `0.25s`, telemetry `pumpOn=true`.
- [ ] `STOP` → bơm dừng ngay, telemetry `pumpOn=false`.
- [ ] Khi `pumpLocked=true`, `UNLOCK` → `pumpLocked=false`, `pumpCount=0`.
- [ ] Khi đang báo cháy, `START` không khởi động bơm.

> **Quan sát tĩnh cần xác nhận:** `PUMP START` hiện đặt `khoaBom=false` và reset `soLanTuoi` nếu đã `>= 5` (`:509-512`), tức có thể mở khóa bơm song song với lệnh `UNLOCK`. Cần nhóm xác nhận đây là chủ đích; checklist này **không sửa hành vi**.

#### 2.5. `ALARM_TEST` — Còi `IO19` + 2 đèn đỏ `IO14`

| Giá trị `value` | Hành vi dự kiến | Nguồn | Runtime |
| :---: | :--- | :--- | :---: |
| `ON` | Hú còi + chớp 2 đèn đỏ trong `2s` rồi tự tắt | `:518-534`, `:285-290` | ⬜ CHƯA CHẠY |
| `OFF` | Tắt test, tắt còi + đèn đỏ ngay | `:519-524` | ⬜ CHƯA CHẠY |

- [ ] `ON` → còi + đèn đỏ hoạt động `2s`, sau đó tự tắt, telemetry `redLedOn` cập nhật.
- [ ] `OFF` → tắt ngay lập tức.
- [ ] Không ảnh hưởng trạng thái báo cháy thật.

---

### 3. Checklist kịch bản an toàn & tự động

#### 3.1. Báo cháy → ngắt bơm ngay

**Nguồn:** ngưỡng `flame < 15`, xác nhận `1s`, giữ báo động `3s` (`:40-42`, `:188-205`); ngắt bơm khi `coLua` (`:346`); chặn khởi động bơm khi `coLua` (`:343`, `:509`).

- [ ] Đưa lửa/đèn sát cảm biến `IO34` liên tục `~1s` → còi hú, 2 đèn đỏ chớp, LCD hiện `!! CANH BAO !! / PHAT HIEN LUA!`.
- [ ] Nếu bơm đang chạy, ngắt bơm **ngay lập tức** khi xác nhận cháy.
- [ ] Trong thời gian `fireAlert=true`, lệnh `PUMP START` không khởi động bơm.
- [ ] Telemetry `fireAlert=true`, `pumpOn=false`; sau khi hết lửa `3s`, báo động tự kết thúc.
- **Trạng thái:** ⬜ CHƯA CHẠY (đã đối chiếu tĩnh ✅).

#### 3.2. Tưới tự động 2.5s / nghỉ 12s / khóa sau 5 đợt

**Nguồn:** `TG_BOM_CHAY=2500`, `TG_BOM_NGHI=12000`, `SO_LAN_TUOI_TOI_DA=5` (`:47-49`); khô `<30%` xác nhận 3 lần (`:44-46`, `:301-314`); khóa khi đủ 5 đợt (`:316-321`); đất `>=40%` reset (`:310-313`).

- [ ] Đất khô `<30%` liên tục 3 lần đo → bơm chạy đúng `2.5s`.
- [ ] Sau khi bơm tắt → nghỉ đúng `12s` chờ ngấm (`BOM_CHO`).
- [ ] Trong lúc bơm, 2 đèn đỏ chớp mỗi `0.25s`.
- [ ] Đất vẫn `<40%` sau 5 đợt → `pumpLocked=true`, `pumpCount=5`, LCD `LOI:DAT`, không tự bơm nữa.
- [ ] Đất lên `>=40%` → reset `pumpCount=0`, `pumpLocked=false`.
- [ ] `PUMP UNLOCK` sau khi châm thêm nước → bơm có thể tưới lại.
- **Trạng thái:** ⬜ CHƯA CHẠY (đã đối chiếu tĩnh ✅).

#### 3.3. PIR, nút bấm vật lý `IO25`, mưa và servo

**Nguồn:** PIR tự bật đèn (`:269-283`); nút nhấn ngắn `<1.2s` bật/tắt đèn + khóa PIR 5s (`:207-236`, `:54`); giữ `>=1.2s` đảo khóa PIR (`:226-229`); mưa xác nhận 3 lần ~`0.6s` → `165°`, khô `2s` → `15°` (`:238-267`, `:51-53`).

- [ ] Quơ tay trước PIR → đèn trắng tự bật và giữ sáng (khi `pirLocked=false`).
- [ ] Nhấn nhả nhanh nút `IO25` → bật/tắt đèn; khi tắt, PIR bị khóa tạm 5s.
- [ ] Giữ nút `IO25 >= 1.2s` → đảo `pirLocked`, có bíp dài/2 bíp ngắn tương ứng.
- [ ] Nhỏ nước lên tấm cảm biến mưa `IO23` ~`0.6s` → servo thu vào `165°`.
- [ ] Lau khô ~`2s` → servo đưa ra `15°`.
- [ ] Khi ở chế độ `OUT`/`IN`, servo giữ cưỡng bức, không tự đổi theo mưa.
- [ ] Servo ngắt xung sau `0.6s`, không rung rè.
- **Trạng thái:** ⬜ CHƯA CHẠY (đã đối chiếu tĩnh ✅).

---

### 4. Checklist Offline-First & tái kết nối

**Nguồn:** Wi-Fi non-blocking, `WiFi.setAutoReconnect(true)` (`:730-733`); không dùng `while()` chờ Wi-Fi/MQTT; thử TCP lại mỗi `5s` (`:624`); timeout CONNACK `4s` (`:656-663`); PINGREQ mỗi `15s` (`:672-676`); khi mất Wi-Fi dừng socket, đánh dấu offline (`:611-615`).

- [ ] Tắt router/ngắt Wi-Fi → nút bấm, PIR, mưa, lửa, đất, LCD, bơm, servo vẫn hoạt động tức thì, mạch không đơ.
- [ ] Serial hiện `OFFLINE`, không có vòng lặp chặn.
- [ ] Bật lại Wi-Fi → tự kết nối lại, Serial hiện `[MQTT OK]`, telemetry tiếp tục.
- [ ] Ngắt broker/tắt mạng đột ngột → firmware tự thử lại mỗi `~5s`, không treo.
- [ ] Broker không trả CONNACK → sau `4s` đóng socket và thử lại.
- [ ] Kết nối ổn định >15s → PINGREQ giữ keep-alive, không bị broker ngắt.
- [ ] Trong lúc bơm/servo đang chạy, firmware ưu tiên ổn định nguồn, không mở TCP mới (`:622-623`).
- **Trạng thái:** ⬜ CHƯA CHẠY (đã đối chiếu tĩnh ✅).

---

### 5. TLS và xác minh kết nối trên bo

**Hiện trạng:** Firmware dùng `WiFiClientSecure` khi `SMARTHOME_MQTT_USE_TLS=true`, nạp CA qua `setCACert`, và chỉ kết nối TLS khi đã có NTP hợp lệ, CA khác rỗng và đủ user/password. Cấu hình mặc định khi **không có** `secrets.h` vẫn là plaintext `broker.emqx.io:1883` cho kiểm thử cục bộ; triển khai VPS công khai **phải** dùng `secrets.h` với TLS `8883`.

Đã kiểm chứng trong Stage 6 (chưa nạp mạch):
- [x] TĨNH: có `#include <WiFiClientSecure.h>`, `secureClient.setCACert`, `secureClient.connect`, cổng mẫu `8883`, `configTime` cùng `time(nullptr)`.
- [x] COMPILE: `1-firmware-esp32/compile_firmware.ps1 -TlsProbe` PASS (fallback + TLS probe) với `arduino-cli 1.6.0`, `esp32:esp32 3.3.12`.
- [x] VỆ SINH: `secrets.h` bị Git ignore, `secrets.example.h` chỉ chứa placeholder, không hardcode IPv4/credential.
- [ ] CHƯA CHẠY: bắt tay TLS thật tới broker VPS, đo thời gian, reconnect khi mất mạng.
- [ ] CHƯA CHẠY: xác nhận ACL hai tài khoản (ESP32/backend) trên broker thật.

Quy trình cấp phát CA/tài khoản và checklist COM/phần cứng: `1-firmware-esp32/HANDOFF_CHECKLIST.md`. Kiểm tra tĩnh tái lập: `1-firmware-esp32/verify_firmware_contract.ps1`.

**Trạng thái:** đã triển khai và compile-verified; **runtime TLS vẫn phải thử trên hạ tầng thật**, không tính là PASS nghiệm thu thiết bị.

---

<a id="tc-wifi"></a>

## 48 ca nghiệm thu Wi-Fi

Giữ mã ca từ kế hoạch 1.1.0 để đối chiếu [kết quả mô phỏng](progress/evidence/NET-001-AVD-20261225.md). Với NET120, TC-02 dùng mã LCD, còn QR chỉ dùng cho thiết bị cũ. Ở TC-26, kiểm tra đóng phiên 5 phút và khả năng mở lại khi ngoại tuyến. Ghi riêng thời gian BLE tạm dừng cho TLS.

| Mã | Tình huống | Tiêu chí gốc |
|---|---|---|
| TC-01 | Quét BLE | Tìm đúng thiết bị, mục tiêu dưới 15 giây |
| TC-02 | QR và nhập mã thủ công | Cả hai cách đều xác minh đúng |
| TC-03 | Mã sai | Không được thay đổi mạng, giới hạn lần thử hoạt động |
| TC-04 | Tắt Bluetooth | Có hướng dẫn bật và dùng trình duyệt |
| TC-05 | Từ chối quyền | App vẫn chạy, có cách thử lại |
| TC-06 | Hai điện thoại cấu hình | Chỉ một phiên được ghi |
| TC-07 | Điện thoại không có Internet | Vẫn cấu hình BLE được |
| TC-08 | Ngắt BLE khi lưu | Không mất mạng cũ, nối lại đọc được trạng thái |
| TC-09 | ESP32 chưa có mạng | Cài đặt được từ đầu |
| TC-10 | Wi-Fi hợp lệ | Nhận IP, mục tiêu dưới 20 giây, kiểm tra riêng MQTT |
| TC-11 | Sai mật khẩu | Báo lỗi phù hợp, giữ mạng cũ |
| TC-12 | SSID có dấu và khoảng trắng | Tên trong giới hạn 32 byte được giữ nguyên |
| TC-13 | Chỉ có Wi-Fi 5 GHz | Có hướng dẫn 2,4 GHz |
| TC-14 | Lưu và sắp xếp 5 mạng | Đúng thứ tự sau khởi động lại |
| TC-15 | Thêm mạng thứ 6 | Yêu cầu xóa bớt, không ghi đè |
| TC-16 | Tắt router | Chuyển sang hotspot đã bật |
| TC-17 | Router mất Internet nhưng còn sóng | Thử đường dự phòng |
| TC-18 | Bật lại router | Tự quay về mạng nhà sau khi ổn định |
| TC-19 | Mất cả hai mạng | Điều khiển tự động vẫn hoạt động |
| TC-20 | Ngắt và cấp lại nguồn | Nhớ Wi-Fi, không cần nhập lại |
| TC-21 | Cùng điện thoại cài và phát 4G | Lưu thủ công rồi kết nối được khi bật hotspot |
| TC-22 | Mô phỏng VPS không khả dụng | Không chuyển mạng liên tục |
| TC-23 | Khởi động với Wi-Fi nhà đang tốt | Vẫn có mạng tạm trong cửa sổ thiết lập |
| TC-24 | Chưa xác minh phiên trình duyệt | Không đọc hoặc sửa cấu hình |
| TC-25 | Tắt BLE và dùng trình duyệt | Lưu, kết nối và kiểm tra được |
| TC-26 | Sau 5 phút | SoftAP đóng, BLE tiếp tục khả dụng |
| TC-27 | Truy cập từ LAN nhà | Trang cấu hình từ chối |
| TC-28 | Mất mạng khi servo hoạt động | Không phát sinh lệnh quay ngoài ý muốn |
| TC-29 | Mưa khi offline ở chế độ tự động | Quan sát giàn phơi thu vào thật |
| TC-30 | Mất mạng khi bơm chạy | Bơm dừng đúng giới hạn an toàn |
| TC-31 | Mô phỏng tín hiệu cháy lúc cấu hình | Cảnh báo tại chỗ và LCD được ưu tiên |
| TC-32 | Cảm biến chuyển động khi mất mạng | Đèn giữ logic tự động cũ |
| TC-33 | Khôi phục Internet | Web và Android nhận dữ liệu mới, không phát lệnh cũ |
| TC-34 | Gián đoạn lúc ghi cấu hình | Khởi động bằng bản hợp lệ gần nhất |
| TC-35 | Khởi động lại liên tiếp | Không lặp khởi động, không mất cấu hình |
| TC-36 | Chạy liên tục 24 giờ | Không reset bất thường hoặc giảm RAM kéo dài |
| TC-37 | Admin đổi mạng trên Web từ mạng khác | ESP32 xác nhận qua mạng mới, App hiển thị cùng kết quả |
| TC-38 | Admin dùng App từ xa khi tắt Bluetooth | Xem, thêm, sửa, xóa mạng phụ và đổi ưu tiên được, Web cập nhật lại |
| TC-39 | User, phiên hết hạn hoặc Admin không được quản lý thiết bị | API từ chối cả đọc và ghi, không phát lệnh |
| TC-40 | ESP32 mất Internet | Web và App từ xa khóa thao tác, BLE và trang nội bộ vẫn dùng được tại chỗ |
| TC-41 | Mạng mới sai mật khẩu hoặc không tới được VPS | Mạch tự quay lui, báo lý do sau khi liên lạc lại |
| TC-42 | Mất điện giữa lúc đổi mạng từ xa | Khởi động bằng cấu hình hợp lệ trước đó |
| TC-43 | Lệnh trùng, quá hạn, sai thiết bị hoặc thay khóa | Không thực hiện lại, không gửi bí mật tới khóa chưa xác minh |
| TC-44 | Web, App và trang nội bộ cùng sửa | Chỉ một yêu cầu ghi được chấp nhận, bên còn lại nhận thông báo bận |
| TC-45 | Kiểm tra bản tin, nhật ký và danh sách mạng với mật khẩu mẫu | Không lộ mật khẩu dạng rõ trên VPS, broker, log hay phản hồi |
| TC-46 | Yêu cầu xóa mạng đang dùng, mạng cuối hoặc đặt lại từ xa | Giao diện và firmware từ chối, hướng dẫn xử lý tại chỗ |
| TC-47 | Mất phản hồi cuối sau khi chuyển mạng | Hiển thị chưa xác nhận, truy vấn lại theo ID, không tự gửi lại |
| TC-48 | Firmware cũ hoặc thiết bị chưa liên kết | Không gửi lệnh từ xa, hướng dẫn cập nhật hoặc liên kết tại chỗ |

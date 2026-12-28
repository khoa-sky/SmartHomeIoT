# Sora Home · Thiết lập và đổi Wi-Fi cho ESP32

**NET-001 · 26/12/2026 · Web responsive cho Android và iPhone**

## Tiêu chí 1.3.0 đang áp dụng

[Kế hoạch và bàn giao USB](PLAN_SORA_HOME_1.3.0.md) là hướng triển khai hiện tại. Người dùng vào mạng tạm theo LCD, mở `http://192.168.4.1` trong trình duyệt, nhập mã và chọn Wi-Fi. Dùng Chrome Android hoặc Safari iPhone. Khi bo lên mạng, mở Web gia đình để kiểm tra dữ liệu mới. Đổi từ xa cần tài khoản Admin và trình duyệt đã liên kết riêng. Quyền nhận thông báo không cấp quyền đổi Wi-Fi. Không bắt buộc APK hoặc BLE.

### Đối chiếu 48 ca gốc với Web

Giữ nguyên [mã TC-01 đến TC-48](SYSTEM_SPECIFICATION.md#tc-wifi). Ghi kết quả riêng cho Android, iPhone và bo vật lý. Mọi ca phần cứng còn chờ. Các thay thế bên dưới chỉ áp dụng cho nghiệm thu Web 1.3.0.

| TC gốc | Áp dụng cho Web 1.3.0 |
|---|---|
| 01–05 | Giữ lịch sử BLE/QR. Thay bằng tìm mạng tạm, mã LCD đúng/sai, không cần Bluetooth và xử lý quyền trình duyệt bị từ chối (H1–H2) |
| 06–09 | Hai phiên tranh quyền ghi, cài khi điện thoại không Internet, mất kết nối trang lúc lưu, cài bo mới |
| 10–15 | IP và MQTT riêng, mật khẩu sai, tên có dấu, hướng dẫn 2,4 GHz, 5 hồ sơ và xác nhận thay thế (W1, W3, W6) |
| 16–20 | W2, W4–W5, H6. Khi chỉ mất Internet giữ Wi-Fi và thử lại dịch vụ. Khi đang dùng mạng đã chọn ổn định, không ép chuyển ngược. Kiểm tra ưu tiên ở lần kết nối tiếp theo |
| 21–27 | Hotspot, VPS gián đoạn, AP tạm, xác thực và giới hạn truy cập tại chỗ. Thử cả hai trình duyệt, kiểm tra đóng AP sau 5 phút |
| 28–36 | Giữ thử thiết bị vật lý, an toàn, cảnh báo, mất nguồn và chạy bền. TC-33 dùng hai trình duyệt thay cho APK |
| 37–41 | H3–H6, W7. Đổi từ xa qua Web đã liên kết, từ chối phiên thiếu quyền, phục hồi tại chỗ và quay lui khi đổi thất bại |
| 42–48 | Giữ kiểm tra mất điện, lệnh lặp, tranh chấp giữa hai trình duyệt và portal, bảo mật, xóa mạng, mất phản hồi và tương thích firmware cũ |

## Tài liệu gốc trước khi chuyển sang Web

Phần dưới giữ nguyên cho mục đích đối chiếu các bản Android cũ. Nếu khác với tiêu chí 1.3.0, dùng phần trên.

Người dùng có thể dùng riêng điện thoại Android hoặc trình duyệt để đưa ESP32 lên mạng. Sau đó, họ đăng nhập Sora Home để xem trạng thái và điều khiển trên cả hai nền tảng. Không cần laptop, quét QR hoặc cài app nếu chọn dùng trình duyệt.

**Giới hạn hiện tại.** Bản cuối ghi nhận trên mạch COM6 là 1.1.5. [NET120 đã biên dịch, Web và APK 14 đã phát hành thử](progress/evidence/NET-001-v120.md). Mạch này cần nạp firmware mới một lần trước khi thử luồng mã LCD. Các yêu cầu dưới đây chưa được nghiệm thu trên thiết bị thật.

## 1. Người dùng cần làm gì?

| Tình huống | App Android | Trình duyệt trên điện thoại hoặc máy tính |
|---|---|---|
| Cài lần đầu | Chọn thiết bị → nhập mã LCD → chọn Wi-Fi và nhập mật khẩu | Vào mạng tạm của ESP32 → mở trang cài đặt và xác nhận → chọn Wi-Fi và nhập mật khẩu |
| Đang dùng mạng cũ, muốn đổi mạng | Mở **Kết nối Wi-Fi → Đổi Wi-Fi** | Mở **Cài đặt → Đổi Wi-Fi** trên Web Sora Home nếu trình duyệt đã được cấp quyền |
| Đã mang đến nơi mới, mạng cũ không còn | Đứng gần thiết bị, mở **Đổi Wi-Fi** và bật Bluetooth khi app yêu cầu | Dùng lại trang cài đặt tại chỗ của ESP32 |
| Cắm lại nguồn ở nhà | Chờ thiết bị tự nối mạng đã lưu | Không cần mở trang cài đặt |
| Muốn bật đèn hoặc xem cảm biến | Đăng nhập và mở bảng điều khiển | Đăng nhập và mở bảng điều khiển |

**Cách ít thao tác nhất khi thay router:** nếu có thể, giữ router cũ hoạt động đến khi ESP32 xác nhận mạng mới. Nếu đã tắt router cũ, người dùng vẫn đổi mạng được khi ở gần ESP32.

## 2. Ba luồng cần triển khai

### A. App Android tại chỗ

1. **Chọn thiết bị.** Cho phép mở **Thiết lập Wi-Fi** ngay từ màn hình đăng nhập hoặc trong Cài đặt. App tự tìm thiết bị ở gần. Nếu có nhiều mạch, hiển thị bốn ký tự cuối để đối chiếu với LCD. Chỉ xin quyền Bluetooth khi cần.
2. **Xác nhận lần đầu.** Nhập 6 số bên cạnh **Ma ghep** trong vòng 2 phút. Cho phép nhập số 0 ở đầu. Khi ghép thành công, lưu liên kết an toàn và mở ngay danh sách mạng. Điện thoại còn liên kết hợp lệ phải bỏ qua bước này, kể cả sau khi mất điện, thay router hoặc chuyển nhà.
3. **Chọn mạng.** Hiển thị Wi-Fi 2,4 GHz do ESP32 tìm thấy. Chọn tên mạng, nhập mật khẩu và nhấn **Kết nối**. Có **Hiện mật khẩu**, **Quét lại** và **Nhập tên mạng khác**. Nếu chỉ thay mật khẩu, cho chọn lại đúng tên mạng đang dùng.

Khi người dùng đổi điện thoại, xóa dữ liệu app hoặc bị thu hồi liên kết, hướng dẫn [ghép lại](SYSTEM_SPECIFICATION.md#ghep-lai). Báo trước nếu thao tác làm mất quyền thiết bị cũ. Khi chỉ sai mật khẩu Wi-Fi, giữ nguyên liên kết.

### B. Trình duyệt tại chỗ, kể cả khi chưa có Internet

1. Khi LCD hiện **MK AP**, vào cài đặt Wi-Fi, chọn **SoraHome-XXXX** đúng với mạch và nhập 10 số bên cạnh **MK AP**. Nếu điện thoại báo mạng không có Internet, chọn giữ kết nối.
2. Mở [192.168.4.1](http://192.168.4.1) trên chính máy vừa kết nối. Nhập 6 số bên cạnh **Ma web**. Trang này không yêu cầu tài khoản Sora Home. Nếu phiên đã đóng, hướng dẫn chờ mạng tạm xuất hiện lại và đọc mã hiện tại trên LCD.
3. Chọn Wi-Fi nhà, nhập mật khẩu và nhấn **Kết nối**. Trước khi mạng tạm ngắt, hiển thị **Hãy kết nối điện thoại lại Internet rồi mở Sora Home để kiểm tra**. Nếu trang bị ngắt trước khi có kết quả, giữ trạng thái **Chưa xác nhận**.

Hai mã này chỉ xuất hiện trong hướng dẫn tại chỗ. Không yêu cầu nhập mã ghép Android. Sau khi ESP32 lên mạng, người dùng có thể điều khiển ngay bằng tài khoản có quyền mà không cần cấp quyền đổi Wi-Fi từ xa.

### C. Đổi mạng từ xa trên Web Sora Home hoặc Android

1. Mở **Cài đặt → Kết nối Wi-Fi**. Kiểm tra quyền quản trị, liên kết của app hoặc trình duyệt và kết nối hiện tại của ESP32.
2. Nếu đủ điều kiện, nhấn **Đổi Wi-Fi**, chọn mạng ESP32 nhìn thấy, nhập mật khẩu và nhấn **Kết nối**. Không yêu cầu mã LCD trong phiên đã được cấp quyền.
3. Hiện **Đang thử mạng mới** rồi **Đang kết nối lại Sora Home**. Chỉ xác nhận hoàn tất khi có kết quả đúng yêu cầu và thiết bị kết nối lại máy chủ qua mạng mới.

**Trình duyệt chưa liên kết:** hiển thị **Cần cấp quyền để đổi Wi-Fi từ xa** và nút **Hướng dẫn cấp quyền**. Giữ [quy trình liên kết một lần hiện có](SYSTEM_SPECIFICATION.md#tu-xa) trong phần nâng cao. Đăng nhập tài khoản không tự cấp quyền đổi mạng. Nếu ESP32 đã ngoại tuyến, hướng dẫn thao tác tại chỗ thay vì nhận lệnh chờ.

## 3. Một màn hình chính, một hành động nổi bật

| Trạng thái có bằng chứng | Nội dung chính | Nút chính |
|---|---|---|
| Chưa cấu hình | Tên bộ điều khiển và hướng dẫn đặt gần thiết bị | Thiết lập Wi-Fi |
| Đang trực tuyến | Tên mạng hiện tại và trạng thái trực tuyến | Đổi Wi-Fi |
| Đã vào Wi-Fi, chưa tới máy chủ | Đã kết nối Wi-Fi. Đang chờ Sora Home | Kiểm tra lại |
| Mất liên lạc từ xa | Lần liên lạc cuối và tên mạng gần nhất nếu có | Kết nối ở gần trên app hoặc Hướng dẫn tại chỗ trên Web |
| Đã đổi mạng và nhận dữ liệu mới | Đã kết nối với tên mạng mới | Mở bảng điều khiển |

Chỉ hiển thị trạng thái Wi-Fi khi có dữ liệu xác nhận từ mạch. Không kết luận mất Wi-Fi chỉ vì máy chủ mất liên lạc. Ẩn thông số kỹ thuật, quản lý mạng dự phòng và cấp quyền trình duyệt trong **Tùy chọn khác**. Người dùng không phải chọn giao thức kết nối.

## 4. Quy tắc xử lý và phục hồi

- **Chọn đường kết nối tự động.** Ưu tiên phiên từ xa hợp lệ khi thiết bị trực tuyến. Khi không dùng được, app tìm thiết bị ở gần. Web hướng dẫn vào mạng tạm khi mạng này khả dụng. Nếu mạch vẫn online và chưa mở mạng tạm, hướng dẫn cấp quyền hoặc dùng thiết bị đã liên kết. Không yêu cầu khôi phục cài đặt gốc để đổi Wi-Fi.
- **Bảo toàn mạng cũ.** Thử cấu hình mới trước khi lưu. Tại chỗ cần vào đúng mạng và nhận địa chỉ IP. Từ xa cần thêm xác nhận kết nối lại MQTT. Dùng mốc hiện có khoảng 15 giây cho thử Wi-Fi và 30 giây cho bước xác nhận dịch vụ từ xa, đối chiếu lại trên mạch.
- **Không gửi trùng.** Khóa nút trong lúc thử. Khi mở lại màn hình, kiểm tra kết quả yêu cầu đang xử lý. Không tự gửi lại mật khẩu hoặc dùng phản hồi cũ để báo thành công.
- **Giữ liên kết và mạng đã lưu.** Tự nối lại khi cấp nguồn. Giữ giới hạn 5 mạng. Khi đầy, cho chọn mạng cũ để xóa có xác nhận. Không tự xóa mạng đang dùng.
- **Bảo mật.** Giữ cơ chế xác thực hiện có. Không ghi mã, khóa hoặc mật khẩu vào log, lịch sử, phản hồi API hay ảnh minh chứng. Không gửi mật khẩu dưới dạng văn bản rõ qua MQTT. Giữ nguyên [hợp đồng dữ liệu và quyền điều khiển](MQTT_API_CONTRACT.md).

| Sự cố | Phản hồi cho người dùng | Hành động |
|---|---|---|
| Bluetooth bị tắt hoặc bị từ chối quyền | Bật Bluetooth và cho phép tìm thiết bị ở gần | Mở cài đặt |
| Mã ghép hết hạn | Nhập mã mới đang hiện trên LCD | Nhập lại |
| Không thấy mạng | Kiểm tra Wi-Fi 2,4 GHz hoặc nhập tên mạng | Quét lại |
| Mạng từ chối xác thực | Kiểm tra mật khẩu Wi-Fi | Nhập lại |
| Mạng mới thất bại, đã xác nhận nối lại mạng cũ | Đã trở về mạng trước | Chọn mạng khác |
| Không có mạng cũ hoặc chưa xác nhận phục hồi | Chưa xác nhận được kết nối. Hãy đến gần thiết bị | Kết nối tại chỗ |
| Đã nhận IP tại chỗ nhưng máy chủ chưa phản hồi | Đã vào Wi-Fi. Chưa thể điều khiển từ xa | Kiểm tra lại |

## 5. Khi nào được coi là hoàn tất?

Sau khi cài bằng **một trong hai** nền tảng, mở bảng điều khiển bằng cùng tài khoản có quyền trên cả Web và Android. Phải thấy dữ liệu mới từ đúng mạch. Bật đèn trên app, kiểm tra đèn thật và trạng thái trên Web. Tắt đèn từ Web, kiểm tra đèn thật và trạng thái trên app. Không tính thao tác đổi màu nút trên giao diện là xác nhận từ thiết bị.

### Có thể kiểm tra trước khi có ESP32

| Mã | Kiểm tra bằng dữ liệu giả lập | Kết quả bắt buộc |
|---|---|---|
| M1 | Thiết bị mới, đã ghép, mất liên kết | Chỉ hỏi mã khi cần ghép. Không có bước QR |
| M2 | Web chưa liên kết, đã liên kết, thiếu quyền, ngoại tuyến | Hiện đúng hướng dẫn. Chỉ gửi yêu cầu khi đủ điều kiện |
| M3 | Sai mật khẩu, thiếu IP, mất máy chủ, mất mạng cũ | Phân biệt lỗi và kết quả phục hồi, không báo thành công giả |
| M4 | Bấm hai lần, tải lại trang, phản hồi đến muộn | Một yêu cầu duy nhất, bỏ qua kết quả sai mã yêu cầu |
| M5 | Mô phỏng dữ liệu và lệnh hai chiều | Web và app cùng hiển thị trạng thái đã xác nhận, không lộ bí mật trong log |

### Bắt buộc kiểm tra trên mạch thật sau khi nạp firmware

| Mã | Thao tác | Kết quả bắt buộc |
|---|---|---|
| H1 | Ghép Android lần đầu, ngắt và cấp lại nguồn | Tự nối mạng đã lưu, không hỏi lại mã |
| H2 | Cấu hình lần đầu chỉ bằng trình duyệt, không dùng app | Vào mạng tạm, cấu hình thành công và điều khiển được trên Web |
| H3 | Tắt router cũ, đổi sang mạng mới bằng app, lặp lại bằng trang tại chỗ | Cả hai cách đều hoạt động độc lập, app còn liên kết không hỏi mã ghép |
| H4 | Khi đang online, đổi mạng từ Web rồi từ app | Mỗi lần đều có xác nhận từ mạch và dữ liệu mới trên cả hai nền tảng |
| H5 | Nhập sai mật khẩu khi router cũ còn, rồi khi router cũ đã tắt | Giữ cấu hình cũ, chỉ báo đã phục hồi khi thực sự nối lại |
| H6 | Ngắt Internet nhưng giữ router, sau đó khôi phục Internet | Phân biệt Wi-Fi và máy chủ, điều khiển lại được khi trực tuyến |
| H7 | Sau mỗi lần đổi thành công, bật và tắt đèn theo hai hướng | Đèn thật, Web và Android cùng trạng thái |

Ghi phiên bản firmware, app, Web, điều kiện mạng và kết quả từng ca. Dùng cùng [48 ca Wi-Fi hiện có](SYSTEM_SPECIFICATION.md#tc-wifi) khi nghiệm thu đầy đủ. Kết quả giả lập không thay cho H1–H7.

**Ngoài phạm vi đợt này** gồm chia sẻ quyền gia đình, chuyển chủ, OTA, thay cơ chế liên kết trình duyệt và tự tối ưu thứ tự mạng. Giữ các chức năng đang có nhưng không bắt người dùng đi qua chúng khi cài Wi-Fi.

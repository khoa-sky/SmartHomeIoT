# Sora Home 1.1.10 · Dùng trong gia đình

26/12/2026 · V111-008 · [Xem 139 ảnh](index.html) · [Thử 5 tình huống trước và sau](compare.html)

**Đề xuất đầu tiên là đưa việc cần làm lên đầu màn hình.** Khi đang phơi đồ và thấy trời chuyển mưa, người dùng cần biết giàn ở đâu, nó có tự thu không và bấm nút nào để thu ngay. Góc quay và tên cảm biến có thể nằm trong phần chi tiết.

## Thứ tự thực hiện

1. **Cảnh báo và trạng thái.** Sửa nội dung về lửa, mất liên lạc, phản hồi sau khi gửi lệnh và tác dụng của nút khóa cảm biến. Kiểm tra cả lúc có dữ liệu cũ.
2. **Thao tác hằng ngày.** Rút gọn Tổng quan, bỏ thông số mạch khỏi sáu tab, đưa nút chính lên trước, sửa cuộn và thống nhất tên giữa Web với Android.
3. **Lần đầu sử dụng.** Thử luồng Wi-Fi, khôi phục tài khoản, quyền trên máy mới và cách xem lịch sử. Chỉ hướng dẫn nhận mã qua email khi tính năng đó đang bật.

## Giữ lại

- Nền ấm, ảnh phòng khách và cây xanh giúp nhận ra đúng khu vực. Giữ cả giao diện sáng và tối. Chỉ dùng ảnh lớn một lần trong mỗi khu vực để dành chỗ cho điều khiển.
- Giữ đường vào thiết lập Wi-Fi ngay từ màn hình đăng nhập. Người vừa đổi mạng vẫn cần vào được đây.
- Giữ cách chọn mạng từ danh sách và xem mật khẩu khi nhập. Giữ bước xác nhận cho việc xóa dữ liệu, khóa tài khoản và thay đổi bảo vệ của bơm.

## Sửa trước vì dễ hiểu sai

| Tình huống | Cách hiển thị đề xuất | Cách kiểm tra |
|---|---|---|
| [Kết nối](android/10-overview.png) | Nếu vẫn lấy được dữ liệu nhưng cập nhật trực tiếp bị gián đoạn, ghi “Đang cập nhật chậm · Lần cuối 10:42”. Nếu dữ liệu đã cũ, ghi “Chưa có dữ liệu mới từ 10:42” và cho **Kiểm tra lại**. | Không suy ra mất Wi-Fi từ việc không liên lạc được. Mọi thẻ cũ đều ghi “Lần cuối”, không báo “Sẵn sàng tưới” hay “An toàn” bằng dữ liệu cũ. |
| [Báo cháy](web/390-light-90-fire.png) | “Cảm biến phát hiện dấu hiệu cháy” kèm thời điểm. **Tắt âm trên máy này** và **Đóng thông báo**. Khi còn tín hiệu, giữ dòng cảnh báo trên đầu màn hình. | Không dùng “Đã xử lý”. Không khẳng định bơm đã ngắt hoặc còi đang kêu nếu chưa nhận xác nhận. Nếu mất liên lạc sau cảnh báo, vẫn hiện thời điểm cảnh báo cuối và tình trạng chưa rõ. |
| [Đèn tự bật](web/1440-light-20-devices.png) | Công tắc **Tự bật đèn khi có người**. Khi chuyển sang tắt, giải thích “Đèn sẽ tắt ngay và không tự bật khi có người”. Nút **Tắt đèn và chế độ tự bật**. | Lệnh khóa cảm biến hiện cũng tắt đèn. Tách khỏi nút chỉ tắt đèn. |
| [Giàn phơi](android/20-devices_3.png) | “Giàn đang ở ngoài · Tự thu khi mưa”. Nút **Thu vào**. Sau thao tác tay, hiện “Đang điều khiển bằng tay” và **Bật lại tự động** khi nhận đúng trạng thái. | Không nói “Đang phơi ngoài nắng” chỉ vì không có mưa. Không hứa tự thu trong chế độ tay. |
| [Tưới cây](web/1440-light-30-garden.png) | “Đất còn đủ ẩm · 56%”. Khi bơm chạy, ưu tiên **Dừng tưới**. Khi nghỉ bảo vệ, giải thích lý do. Đưa **Đặt lại số lần tưới** vào chi tiết. | Nếu bơm khóa, nêu lý do và tác dụng của mở khóa trước khi xác nhận. Chỉ hiện đếm ngược nếu có dữ liệu thời gian tin cậy. |
| [Thử còi](web/1440-light-40-security.png) | **Thử còi 2 giây** và **Dừng thử còi** chỉ khi đang thử. | Phân biệt thử còi tại nhà với âm báo của trình duyệt. Khi có cảnh báo thật, ưu tiên cảnh báo và ẩn thao tác thử. |

## Sắp xếp lại từng màn hình

| Khu vực | Thay đổi để dùng hằng ngày |
|---|---|
| [Đăng nhập](android/01-login.png) | Dùng **Ghi nhớ đăng nhập**, **Quên mật khẩu?** và **Cài Wi-Fi cho thiết bị**. Chỉ giải thích việc duyệt máy mới khi phát sinh. Khi cần, ghi “Máy này cần người quản lý nhà cho phép đăng nhập”. |
| [Tổng quan](web/1440-light-10-overview.png) | Hàng đầu là tình trạng cập nhật và cảnh báo. Tiếp theo là đèn, giàn phơi và tưới cây. Sau đó mới đến nhiệt độ, độ ẩm và hoạt động gần đây. Chỉ giữ một cách điều khiển mỗi thiết bị trên trang. Chuyển biểu đồ dài sang Thống kê. |
| [Thiết bị](android/20-devices.png) | Mỗi dòng có tên quen thuộc, tình trạng, một việc chính. Ví dụ “Đèn phòng khách · Đang bật” cùng nút **Tắt đèn**. Chạm tên để chỉnh tự động. Bỏ danh sách chân mạch ở đầu trang. |
| [Vườn](android/30-garden.png) | Mở thẳng vào đất, máy bơm, lần tưới gần nhất. Không lặp các thẻ nhiệt độ và an ninh trước mục tưới cây. Giữ ngưỡng tự tưới trong phần giải thích. |
| [An ninh](android/40-security.png) | Hiện riêng cảnh báo lửa và chuyển động. Khi có số liệu mới, dùng “Chưa phát hiện lửa” thay cho “Ngôi nhà an toàn”. Không gom tình trạng thời tiết và an ninh thành một kết luận. |
| [Thống kê](web/1440-light-50-analytics.png) | Đưa tóm tắt lên trước. Ví dụ “Đã tưới 3 lần · khoảng 750 ml” kèm khoảng thời gian thực sự có dữ liệu. Dùng mốc giờ thay “10 mẫu, 20 mẫu” khi có thể truy vấn đúng khoảng đó. Nếu chỉ có 50 số đo, ghi “50 lần đo gần nhất”. Gộp các danh sách trống thành một nhật ký có bộ lọc. |
| [Cài đặt](android/60-settings_2.png) | Gom thành Wi-Fi, Cảnh báo, Giao diện, Tài khoản và Trợ giúp. Đưa địa chỉ máy chủ, cổng và dữ liệu hỗ trợ vào **Chi tiết kỹ thuật**. Tách **Xóa lịch sử** khỏi **Tải báo cáo**. |
| [Quản lý tài khoản](android/63-admin.png) | Dùng **Tên hiển thị**, **Đổi mật khẩu**, **Đăng xuất ở các máy khác**. Để nút khóa tài khoản trên dòng riêng, đủ chỗ hiển thị. Không hiển thị dấu @ rỗng khi chưa có tên. Giữ phân quyền và xác nhận. |
| [Wi-Fi trên Android](android/73-pair.png) | Chỉ dẫn theo bước “Đứng gần thiết bị” → “Nhập 6 số trên màn hình thiết bị” → “Chọn Wi-Fi nhà”. Máy đã ghép bỏ qua bước mã. Đưa thẻ và QR đời cũ vào **Dùng thiết bị cũ**. Khi lỗi, hiện một hướng dẫn và **Tìm lại**. |
| [Wi-Fi trên Web](web/390-light-62-link.png) và [trang tại chỗ](web/390-light-77-portal.png) | Phân biệt **Cài Wi-Fi khi ở gần** và **Cho phép trình duyệt đổi Wi-Fi từ xa**. Nêu đúng mã đang được hỏi, không liệt kê ba mã cùng lúc. Nếu trang cài đặt bị ngắt, hiện “Chưa xác nhận được. Hãy kết nối lại Internet rồi mở Sora Home để kiểm tra”. |

## Điều hướng và cách viết

- Android có sáu mục hẹp, có nhãn xuống hai dòng. Thử thanh dưới gồm **Nhà · Thiết bị · Vườn · An ninh · Thêm**. Trong Thêm có Thống kê, Cài đặt và Tài khoản. Nếu gia đình xem biểu đồ thường xuyên, thử đưa Thống kê ra ngoài và đặt Cài đặt trong ảnh tài khoản. Web rộng giữ sáu mục và hiện chữ cạnh biểu tượng.
- Khi đổi tab lần đầu, mở ở đầu trang. Khi quay lại, chỉ khôi phục vị trí của chính tab đó. Trong phiên chụp, vị trí cuộn đi theo người dùng sang tab khác.
- Giữ nút chính dễ chạm, ưu tiên cao ít nhất 44 px trên Web và 48 dp trên Android. Kiểm tra nhãn dài ở màn hình nhỏ và cỡ chữ lớn. Dùng chữ và biểu tượng cùng màu trạng thái. Kiểm tra riêng chế độ tối.
- Một thao tác có ba thời điểm rõ ràng. **Đang bật đèn…** sau khi bấm. **Đèn đã bật** khi thiết bị báo lại. **Chưa biết đèn đã bật chưa · Kiểm tra lại** nếu quá hạn. Không tự gửi lặp lệnh.
- Dùng số kiểu Việt như 28,4°C, 2,5 giây. Bỏ “so với đầu phiên” nếu người dùng không biết mốc bắt đầu. Giữ mã lỗi, góc quay, MQTT, ADC và số chân trong phần hỗ trợ.

## Thử với người dùng trước khi đổi toàn bộ

Đề xuất thử trên bản mẫu với 5 người chưa dùng Sora Home. Không gợi ý vị trí nút. Ghi lần chạm đầu tiên, thời gian và câu họ hiểu sai. Không kích hoạt còi hay điều khiển thiết bị thật.

1. Trời sắp mưa, hãy thu giàn phơi rồi bật lại tự động.
2. Tắt chế độ tự bật đèn và nói điều gì sẽ xảy ra với đèn đang sáng.
3. Xem cây có cần tưới không, tìm lần tưới gần nhất.
4. Khi mất liên lạc, nói lần cuối ứng dụng biết trạng thái nhà là lúc nào.
5. Tắt âm trên điện thoại rồi cho biết còi tại nhà có bị tắt theo không.
6. Đổi Wi-Fi khi đã ghép, sau đó thử tình huống sai mật khẩu.

Điều kiện đề xuất để tiếp tục là ít nhất 4/5 người tự làm được từng việc thông thường. Nếu có bất kỳ ai hiểu nhầm là đã hết nguy hiểm hoặc lệnh đã thành công khi chưa xác nhận, sửa và thử lại.

## Căn cứ và giới hạn

Anti đánh giá độc lập phần chữ trích từ Web và Android. Codex xem các ảnh theo nhóm, đối chiếu những điểm dễ hiểu sai với hành vi của thiết bị. Hai bên cùng ưu tiên cảnh báo, kết nối và cách gọi thao tác. Đối chiếu bộ 139 ảnh ngày 26/12/2026, gồm 38 ảnh máy tính, 39 ảnh Web điện thoại và 62 ảnh Android, cùng chữ hiển thị trong bản Web 1.1.10 và giao diện Android. Đã kiểm tra tác dụng lệnh với [hợp đồng](../../../MQTT_API_CONTRACT.md) và mã ở các checkout rw120, rm120, rf120. Ảnh mô phỏng không kết nối SignalR thật, có dữ liệu tài khoản trống. Đây là nhận xét giao diện và đề xuất thử, chưa đo với người dùng, chưa thử bo, chưa sửa ứng dụng.

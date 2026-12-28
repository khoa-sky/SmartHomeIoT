# Sora Home · Bàn giao ngày 28/12/2026

28/12/2026 · [HAND-001](../../TINH_HINH_DU_AN.md) · Nhóm lấy integration/sora-1.4.3. Xử lý khóa bơm và kiểm thử trên thiết bị thật trước khi chốt.

28/12/2026 · [DOC-003 · Word](../progress/evidence/DOC-003-word.md) · Đã bàn giao bản Word 49 trang kèm đối chiếu. Còn kiểm tra mẫu của khoa, phần cứng và video.

28/12/2026 · V111-009 · [Rà soát 1.4.3](../progress/evidence/SORA-143-review.md). VPS nhận dữ liệu. Chưa demo bơm do START có thể tự bỏ khóa. Chưa thử phần cứng, không thay đổi bản chạy.

- 28/12 12h02 · V111-009 · VPS family143. Chỉ Admin xuất Excel/PDF, gỡ CSV. [Minh chứng và mẫu](../progress/evidence/SORA-140-family.md).

- 28/12 11h51 · V111-009 · VPS family142. Chỉ Admin đặt lại số lần tưới và xuất Excel/CSV. Thành viên xem báo cáo và thử còi. [Minh chứng](../progress/evidence/SORA-140-family.md).

- 28/12 11h39 · V111-009 · VPS family141. Mỗi thiết bị trình duyệt một phiên, hộp xác nhận cho thao tác cần kiểm tra, giữ quyền điều khiển của thành viên. [Minh chứng](../progress/evidence/SORA-140-family.md).

- 28/12 11h14 · V111-009 · Thay thế quyết định giữ tài khoản chung. Đã thu hồi hai máy và xóa tài khoản chung trên VPS. Dùng API members140, không hạ về API yêu cầu user. [Minh chứng](../progress/evidence/SORA-140-family.md).

- 28/12 · V111-008, V111-009 · Đã phát hành Web/API 1.4.0. Chờ cài trên Android, iPhone và thử điều khiển có giám sát. [Minh chứng](../progress/evidence/SORA-140-family.md).

- 28/12 · NET-001 · [COM7 Fixed4G](../progress/evidence/SORA-130-COM5.md) ngưỡng 230, phân vùng thực tế 4M/default trên chip 16 MB. Chờ người dùng reset, chưa thử còi.

- 28/12 · NET-001 · [COM7 Fixed4G b16ca22b](../progress/evidence/SORA-130-COM5.md) đã nạp ngưỡng lửa 170. Chờ xác nhận reset và kiểm tra thực tế.

- 27/12 · NET-001 · Bản cố định 6f2c28f9 chỉ kết nối điểm phát 4G đã cấp. Không dùng portal, BLE, danh sách Wi-Fi hay mạng dự phòng trên bo này. Bật điểm phát 2,4 GHz trước khi cấp nguồn. Không tự nạp lại bản cũ. [Biên bản COM5](../progress/evidence/SORA-130-COM5.md).

- 27/12 · NET-001 · [COM5 setup-v2](../progress/evidence/SORA-130-COM5.md) đã nạp hiển thị theo bước. Đã thoát BOOT, Serial có dữ liệu, người dùng xác nhận MK AP. Tiếp tục kiểm tra bằng điện thoại theo trình tự MK AP → Ma web → Chon Wi-Fi → màn hình cảm biến. Không tự nạp lại.

- 27/12 · NET-001 · [COM5](../progress/evidence/SORA-130-COM5.md) đã sao lưu và nạp riêng app 1.3.0, giữ hai mạng, ưu tiên Kinn một lần. Tiếp tục M2 từ trạng thái hiện tại. Không tự nạp lại, xóa NVS hoặc phát lệnh cơ cấu.

- 26/12 · V111-008 · [Web gia đình 1.3.0](../progress/evidence/SORA-130-family.md) đã lên VPS, D:/sora130 integration/sora-1.3.0 ecdce00. Không triển khai lại Preview. Đèn tự bật và giữ sáng đến khi tắt thủ công. Chưa kiểm chứng bo, điện thoại thật hoặc Push. Khi cắm USB tiếp tục M1 trong [kế hoạch](../PLAN_SORA_HOME_1.3.0.md).

- 26/12 · NET-001 · Khi người dùng báo đã cắm USB, đọc phần đầu [kế hoạch 1.3.0](../PLAN_SORA_HOME_1.3.0.md) để tiếp quản. Tự tìm cổng và xác minh bo trước khi ghi. Chưa nạp hoặc nghiệm thu trong lần cập nhật tài liệu này.

- 26/12 · V111-011 · Chọn một giao diện Web responsive cho máy tính, Android và iPhone. Dừng phát triển React Native, giữ mã và APK 1.2.0 mã 15 để đối chiếu. Không yêu cầu TestFlight hay APK mới trong hướng Web.

- 26/12 · V111-008 · [Web 1.2.1](../progress/evidence/V111-008-web121.md) đã bỏ ghim, nội dung co giãn theo menu khi rê chuột. VPS autorail121, bản trước web121. Giữ menu bấm trên màn hình cảm ứng.

- 26/12 · V111-008 · [Web 1.2.1](../progress/evidence/V111-008-web121.md) đã lên VPS, tag web121. D:/w12 chưa hợp nhất. Android vẫn ở 1.2.0 mã 15. Chờ nhận xét và thử bo thật.

- 26/12 · V111-008 · [Đánh giá Web 1.2.0](../progress/evidence/V111-008-web-review.md). Còn lỗi thông báo, menu ẩn và căn lề. Đã dựng mẫu trong chat, chưa thay Web hoặc Mobile.

- 26/12 · V111-008 · [Web thử nghiệm với nút tròn](../progress/evidence/V111-008-v15.md) đã lên VPS, tag round120. Chờ nhận xét trước khi thay đổi Android.

- 26/12 · V111-008 · [Web 1.2.0](../progress/evidence/V111-008-v15.md) giữ ảnh và khóa nút khi mất kết nối. Đã cập nhật riêng Web trên VPS, APK mã 15 giữ nguyên.

- 26/12/2026 · V111-008 · [Web và Android 1.2.0 mã 15](../progress/evidence/V111-008-v15.md) đã phát hành thử, D:/w12 và D:/m12 chưa hợp nhất. Chờ thử người dùng và bo thật.

- 26/12/2026 · V111-008 · [Thư viện 139 ảnh 1.1.10](../progress/evidence/ui-120/index.html) đã kiểm tra hiển thị. [Đã có đánh giá và mẫu câu đề xuất](../progress/evidence/ui-120/REVIEW.md). Chưa sửa ứng dụng, chưa thử với người dùng hay bo thật.

- 26/12/2026 · NET-001 · [Web và APK 1.1.10 mã 14](../progress/evidence/NET-001-v120.md) đã phát hành thử, NET120 chỉ build cục bộ. Chưa có COM6, chưa nghiệm thu H1–H7.

[Điểm lưu mới nhất trên máy](local/CHECKPOINT.md) · [Cách tiếp quản](README.md) · [Tiến độ và lịch sử](../progress/index.html)

## Việc còn chờ

**NET-001 · Chờ ESP32 thật.** Web và Android đã lên 1.2.0 mã 15. Bản cuối có minh chứng nạp trên COM6 là 1.1.5, chưa có OTA. NET120 đã biên dịch, chưa nạp hoặc nghiệm thu. Các thay đổi thử nghiệm chưa hợp nhất vào master.

Khi có mạch và được giao tiếp tục, đo trạng thái ban đầu, kiểm tra phân vùng và sao lưu trước khi nạp. Giữ NVS. Thử ghép LCD, đổi mạng, tự kết nối lại sau mất nguồn và kiểm tra dữ liệu MQTT mới. Không nạp chỉ vì mở phiên mới.

## Quyết định cần giữ

- ESP32 gửi dữ liệu qua MQTT. API C# lưu PostgreSQL và cập nhật Web React, Android React Native qua SignalR. Giữ [hợp đồng dữ liệu](../MQTT_API_CONTRACT.md) và [phân công](../TEAM_WORKFLOW_AND_GIT_RULES.md).
- Android ghép NET120 bằng mã LCD 6 số lần đầu, giữ liên kết khi đổi Wi-Fi. Mạch cũ dùng liên kết đã lưu hoặc thẻ. Không đưa cấu hình riêng vào Git hoặc VPS.
- **MEM-001 đã triển khai trên máy PC.** Agent ghi ý định và kết quả. Windows quét trạng thái Git và build mỗi 5 phút khi tài khoản đăng nhập. Nếu dữ liệu khác nhau, kiểm tra lại thực tế. Bộ quét không tự commit, gửi dữ liệu đi hay chạy lại thao tác dở dang.

## Checkout cần đối chiếu

| Checkout | Công việc gần nhất |
|---|---|
| C:/Users/PC/orca/SmartHomeIoT | Điều phối, tài liệu, tracker và script |
| D:/m12 | Android 1.2.0, có thay đổi cục bộ |
| D:/w12 | Web 1.2.1, có thay đổi cục bộ |
| D:/rf120 | Firmware NET120 với trang cấu hình mới |
| D:/orca-worktrees/sora-mqtt-api | API quản lý mạng |

Không suy phiên bản từ tên thư mục. Xem git status, nhánh, HEAD và tệp chưa theo dõi. Không sửa checkout đang do người khác dùng. Các checkout cũ không tự nhận AGENTS.md mới khi chưa đồng bộ.

## Mốc đối chiếu

- 25/12 · [Phát hành Web và Android, build NET120](../progress/evidence/NET-001-v119.md).
- 26/12 · [Hiện trạng và hướng dẫn Wi-Fi](../SYSTEM_SPECIFICATION.md#wifi) · [Kiểm chứng cơ chế bàn giao](../progress/evidence/MEM-001-20261226.md).

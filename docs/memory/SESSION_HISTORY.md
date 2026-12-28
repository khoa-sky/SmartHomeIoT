# Lịch sử bàn giao

28/12/2026 · [HAND-001](../../TINH_HINH_DU_AN.md) · Đã xác minh mã 2c2d521 trên GitHub. Đã kiểm tra Web 64/64, API 58/58, biên dịch Fixed4G và bàn giao Word với 16 bảng màu.

28/12/2026 · [DOC-003 · Word](../progress/evidence/DOC-003-word.md) · Đã xuất và kiểm tra ba bản Word, PDF và bảng Excel. Giữ file gốc.

28/12/2026 · V111-009 · [Rà soát 1.4.3](../progress/evidence/SORA-143-review.md). VPS nhận dữ liệu. Chưa demo bơm do START có thể tự bỏ khóa. Chưa thử phần cứng, không thay đổi bản chạy.

- 28/12 12h02 · V111-009 · VPS family143. Chỉ Admin xuất Excel/PDF, gỡ CSV. [Minh chứng và mẫu](../progress/evidence/SORA-140-family.md).

- 28/12 11h51 · V111-009 · VPS family142. Chỉ Admin đặt lại số lần tưới và xuất Excel/CSV. Thành viên xem báo cáo và thử còi. [Minh chứng](../progress/evidence/SORA-140-family.md).

- 28/12 11h39 · V111-009 · VPS family141. Mỗi thiết bị trình duyệt một phiên, hộp xác nhận cho thao tác cần kiểm tra, giữ quyền điều khiển của thành viên. [Minh chứng](../progress/evidence/SORA-140-family.md).

- 28/12 11h14 · V111-009 · Thay thế quyết định giữ tài khoản chung. Đã thu hồi hai máy và xóa tài khoản chung trên VPS. Dùng API members140, không hạ về API yêu cầu user. [Minh chứng](../progress/evidence/SORA-140-family.md).

- 28/12 · V111-008, V111-009 · VPS 4/4 healthy, dữ liệu ESP32 mới, Web 64/64 và API 57/57. Không gửi lệnh vật lý. [Minh chứng](../progress/evidence/SORA-140-family.md).

- 28/12 · NET-001 · [COM7 Fixed4G](../progress/evidence/SORA-130-COM5.md) ngưỡng 230, phân vùng thực tế 4M/default trên chip 16 MB. Chờ người dùng reset, chưa thử còi.

- 28/12 · NET-001 · [COM7 Fixed4G b16ca22b](../progress/evidence/SORA-130-COM5.md) đã nạp ngưỡng lửa 170. Chờ xác nhận reset và kiểm tra thực tế.

- 27/12 · NET-001 · Bản cố định 6f2c28f9 chỉ kết nối điểm phát 4G đã cấp. Không dùng portal, BLE, danh sách Wi-Fi hay mạng dự phòng trên bo này. Bật điểm phát 2,4 GHz trước khi cấp nguồn. Không tự nạp lại bản cũ. [Biên bản COM5](../progress/evidence/SORA-130-COM5.md).

- 27/12 · NET-001 · [COM5 setup-v2](../progress/evidence/SORA-130-COM5.md) đã nạp hiển thị theo bước. Đã thoát BOOT, Serial có dữ liệu, người dùng xác nhận MK AP. Tiếp tục kiểm tra bằng điện thoại theo trình tự MK AP → Ma web → Chon Wi-Fi → màn hình cảm biến. Không tự nạp lại.

- 27/12 · NET-001 · [COM5](../progress/evidence/SORA-130-COM5.md) đã sao lưu và nạp riêng app 1.3.0, giữ hai mạng, ưu tiên Kinn một lần. Tiếp tục M2 từ trạng thái hiện tại. Không tự nạp lại, xóa NVS hoặc phát lệnh cơ cấu.

- 26/12 · V111-008 · [Web gia đình 1.3.0](../progress/evidence/SORA-130-family.md) đã lên VPS, D:/sora130 integration/sora-1.3.0 ecdce00. Không triển khai lại Preview. Đèn tự bật và giữ sáng đến khi tắt thủ công. Chưa kiểm chứng bo, điện thoại thật hoặc Push. Khi cắm USB tiếp tục M1 trong [kế hoạch](../PLAN_SORA_HOME_1.3.0.md).

- 26/12 · NET-001, V111-011 · [Bàn giao 1.3.0](../PLAN_SORA_HOME_1.3.0.md) · [Minh chứng](../progress/evidence/SORA-130-preview.md). D:/sora130 integration/sora-1.3.0 1b004fc. Preview chỉ có mô phỏng, không điều khiển bo. Web chính 1.2.1 giữ nguyên. Khi cắm USB tiếp tục M1, đọc checklist firmware tích hợp, không nạp probe. Chờ điện thoại thật và chạy bền.

- 26/12 · V111-011 · Chọn một giao diện Web responsive cho máy tính, Android và iPhone. Dừng phát triển React Native, giữ mã và APK 1.2.0 mã 15 để đối chiếu. Không yêu cầu TestFlight hay APK mới trong hướng Web.

- 26/12 · V111-008 · [Web 1.2.1](../progress/evidence/V111-008-web121.md) đã bỏ ghim, nội dung co giãn theo menu khi rê chuột. VPS autorail121, bản trước web121. Giữ menu bấm trên màn hình cảm ứng.

- 26/12 · V111-008 · [Web 1.2.1](../progress/evidence/V111-008-web121.md) đã lên VPS, tag web121. D:/w12 chưa hợp nhất. Android vẫn ở 1.2.0 mã 15. Chờ nhận xét và thử bo thật.

- 26/12 · V111-008 · [Đánh giá Web 1.2.0](../progress/evidence/V111-008-web-review.md). Còn lỗi thông báo, menu ẩn và căn lề. Đã dựng mẫu trong chat, chưa thay Web hoặc Mobile.

- 26/12 · V111-008 · [Web thử nghiệm với nút tròn](../progress/evidence/V111-008-v15.md) đã lên VPS, tag round120. Chờ nhận xét trước khi thay đổi Android.

- 26/12 · V111-008 · [Web 1.2.0](../progress/evidence/V111-008-v15.md) giữ ảnh và khóa nút khi mất kết nối. Đã cập nhật riêng Web trên VPS, APK mã 15 giữ nguyên.

- 26/12/2026 · V111-008 · [Web và Android 1.2.0 mã 15](../progress/evidence/V111-008-v15.md) đã phát hành thử, D:/w12 và D:/m12 chưa hợp nhất. Chờ thử người dùng và bo thật.

- 26/12/2026 · V111-008 · [Rà UI 1.1.10 với Anti](../progress/evidence/ui-120/REVIEW.md), ưu tiên cách đọc cảnh báo và trạng thái. Chưa triển khai.

- 26/12/2026 · V111-008 · [Thư viện 139 ảnh 1.1.10](../progress/evidence/ui-120/index.html) đã kiểm tra hiển thị. Chờ đánh giá, chưa nghiệm thu UX hoặc ghép bo thật.

- 26/12/2026 · NET-001 · [Web và APK 1.1.10 mã 14](../progress/evidence/NET-001-v120.md) đã phát hành thử, NET120 chỉ build cục bộ. Chưa có COM6, chưa nghiệm thu H1–H7.

- 26/12/2026 · NET-001 · [Đặc tả Wi-Fi](../WIFI_SPEC.md) cho Android và Web độc lập, giữ cấp quyền từ xa. Đề xuất, chưa triển khai hoặc chạy M1–M5, H1–H7.

- 25/12/2026 · NET-001 · [Phát hành Web và Android, build NET119](../progress/evidence/NET-001-v119.md). Còn thử bo thật.
- 26/12/2026 · NET-001 · [Đối chiếu dịch vụ và hướng dẫn sử dụng](../SYSTEM_SPECIFICATION.md#wifi).
- 26/12/2026 · MEM-001 · Thêm cách phục hồi phiên và lịch quét Windows. Xem [kiểm chứng](../progress/evidence/MEM-001-20261226.md). Ghi chú từng agent ở local/notes, biểu diễn thời điểm ghi, không thay thế bảng chính thức.

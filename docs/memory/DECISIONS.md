# Quyết định đã thống nhất

28/12/2026 · [HAND-001](../../TINH_HINH_DU_AN.md) · Giữ riêng hai biến thể firmware. Chỉ đóng gói mã Fixed4G và cấu hình mẫu. Word có thông tin sinh viên ở máy riêng.

28/12/2026 · [DOC-003 · Word](../progress/evidence/DOC-003-word.md) · Giữ tệp cá nhân ngoài Git, phân biệt mã nguồn ảnh với số tài liệu và ghi rõ giới hạn kiểm thử.

- 28/12 12h02 · V111-009 · VPS family143. Chỉ Admin xuất Excel/PDF, gỡ CSV. [Minh chứng và mẫu](../progress/evidence/SORA-140-family.md).

- 28/12 11h51 · V111-009 · VPS family142. Chỉ Admin đặt lại số lần tưới và xuất Excel/CSV. Thành viên xem báo cáo và thử còi. [Minh chứng](../progress/evidence/SORA-140-family.md).

- 28/12 11h39 · V111-009 · VPS family141. Mỗi thiết bị trình duyệt một phiên, hộp xác nhận cho thao tác cần kiểm tra, giữ quyền điều khiển của thành viên. [Minh chứng](../progress/evidence/SORA-140-family.md).

- 28/12 11h14 · V111-009 · Thay thế quyết định giữ tài khoản chung. Đã thu hồi hai máy và xóa tài khoản chung trên VPS. Dùng API members140, không hạ về API yêu cầu user. [Minh chứng](../progress/evidence/SORA-140-family.md).

- 28/12 · V111-008, V111-009 · Mỗi thành viên đăng ký riêng, duyệt một lần, được điều khiển đầy đủ. Giữ MFA Admin, tài khoản cũ và Wi-Fi cố định. [Minh chứng](../progress/evidence/SORA-140-family.md).

- 27/12 · NET-001 · Bản cố định 6f2c28f9 chỉ kết nối điểm phát 4G đã cấp. Không dùng portal, BLE, danh sách Wi-Fi hay mạng dự phòng trên bo này. Bật điểm phát 2,4 GHz trước khi cấp nguồn. Không tự nạp lại bản cũ. [Biên bản COM5](../progress/evidence/SORA-130-COM5.md).

- 27/12 · NET-001 · [COM5](../progress/evidence/SORA-130-COM5.md) đã sao lưu và nạp riêng app 1.3.0, giữ hai mạng, ưu tiên Kinn một lần. Tiếp tục M2 từ trạng thái hiện tại. Không tự nạp lại, xóa NVS hoặc phát lệnh cơ cấu.

- 26/12 · V111-008 · [Web gia đình 1.3.0](../progress/evidence/SORA-130-family.md) đã lên VPS, D:/sora130 integration/sora-1.3.0 ecdce00. Không triển khai lại Preview. Đèn tự bật và giữ sáng đến khi tắt thủ công. Chưa kiểm chứng bo, điện thoại thật hoặc Push. Khi cắm USB tiếp tục M1 trong [kế hoạch](../PLAN_SORA_HOME_1.3.0.md).

- 26/12 · NET-001, V111-011 · [Bàn giao 1.3.0](../PLAN_SORA_HOME_1.3.0.md) · [Minh chứng](../progress/evidence/SORA-130-preview.md). D:/sora130 integration/sora-1.3.0 1b004fc. Preview chỉ có mô phỏng, không điều khiển bo. Web chính 1.2.1 giữ nguyên. Khi cắm USB tiếp tục M1, đọc checklist firmware tích hợp, không nạp probe. Chờ điện thoại thật và chạy bền.

- 26/12 · V111-011 · Chọn một giao diện Web responsive cho máy tính, Android và iPhone. Dừng phát triển React Native, giữ mã và APK 1.2.0 mã 15 để đối chiếu. Không yêu cầu TestFlight hay APK mới trong hướng Web.

### Phạm vi Web trên điện thoại

Web 1.2.1 đã thử kích thước màn hình bằng Edge. Chưa nghiệm thu điện thoại thật. Đề xuất bổ sung PWA và Web Push. Kiểm tra cài Wi-Fi bằng trang tại chỗ, thử mất điện và đổi router trên ESP32 thật, thử LAN và 4G. [Đặc tả Wi-Fi hiện hành](../WIFI_SPEC.md) vẫn có các ca dành cho APK. Cần cập nhật tiêu chí trước nghiệm thu. Bản thử chỉ cho một trình duyệt có quyền đổi mạng từ xa. Không suy quyền này từ đăng nhập.

Đây là quyết định phạm vi và đề xuất kiểm tra, chưa triển khai PWA, chưa thay VPS hoặc xóa ứng dụng.

- 26/12 · V111-008 · [Web 1.2.1](../progress/evidence/V111-008-web121.md) đã bỏ ghim, nội dung co giãn theo menu khi rê chuột. VPS autorail121, bản trước web121. Giữ menu bấm trên màn hình cảm ứng.

- 26/12 · V111-008 · Web 1.2.1 lưu ảnh đại diện và trạng thái đã đọc trên trình duyệt theo tài khoản. Không đồng bộ với API hoặc Mobile.

- 26/12 · V111-008 · [Web 1.2.0](../progress/evidence/V111-008-v15.md) giữ ảnh và khóa nút khi mất kết nối. Đã cập nhật riêng Web trên VPS, APK mã 15 giữ nguyên.

- V111-008 · Chỉ xác nhận trạng thái khi có dữ liệu mới hơn mốc gửi và ảnh trạng thái của phản hồi 202. Thử còi chỉ báo đã gửi yêu cầu.

- 26/12/2026 · NET-001 · [Web và APK 1.1.10 mã 14](../progress/evidence/NET-001-v120.md) đã phát hành thử, NET120 chỉ build cục bộ. Chưa có COM6, chưa nghiệm thu H1–H7.

- NET-001 · Android dùng mã LCD 6 số khi ghép lần đầu với NET119. Liên kết được giữ qua đổi Wi-Fi. Mạch cũ cần thông tin đã lưu hoặc thẻ. Không đưa cấu hình riêng vào Git hay lên VPS. [Chi tiết](../SYSTEM_SPECIFICATION.md#thu-mach).
- MEM-001 · Lưu ý định và kết quả theo mốc bằng ghi chú của agent. Bộ quét Windows chỉ ghi dấu vết kỹ thuật. Khi hai nguồn khác nhau, kiểm tra lại thực tế rồi ghi mốc mới. Tách dữ liệu riêng trên máy khỏi tài liệu chia sẻ. Không tự động commit, sửa nguồn, trả phí API, gửi dữ liệu đi hoặc thử lại thao tác đang dở.

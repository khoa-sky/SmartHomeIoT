# Phụ lục quản trị v2 · Bản thử nội bộ

[Ví dụ](fixtures.json) chứa dữ liệu giả. Chạy `node --test docs/v111/contract.test.cjs` để kiểm tra cấu trúc. Chưa bật ghi từ xa. Kết quả thử cấu trúc chưa chứng minh các dịch vụ tương thích.

| Thiết bị | Cách truy cập | Điều kiện ghi |
|---|---|---|
| Chưa có chủ | BLE Security 2 qua mã riêng | Chỉ thiết lập ban đầu sau bằng chứng sở hữu, chưa cấp quyền từ xa |
| Có chủ và trực tuyến | HTTPS với phiên chủ nhà, MQTT TLS đến đúng thiết bị | Kiểm tra quyền nhà, khả năng, hạn, phiên bản và khóa ghi |
| Ngoại tuyến | BLE sau xác thực hoặc LAN với quyền còn hạn | Không xếp hàng lệnh đám mây. Không cấp quyền mới qua LAN |
| v1.1.0 | Giữ relay cũ và định danh hiện có | Không suy diễn v2. Cấm ghi theo SSID trùng hoặc thiếu ánh xạ |

## Đề xuất giao thức thử

- Giữ nguyên telemetry và lệnh theo [hợp đồng](../MQTT_API_CONTRACT.md). HTTPS mới dùng POST /api/v2/devices/{deviceId}/management/requests và GET cùng đường dẫn nối thêm /{requestId}. Trả 202 khi tiếp nhận. Xác thực và kiểm tra quyền cả khi đọc kết quả. Không trả trạng thái nhà khác.
- MQTT TLS dùng sora/v2/devices/{deviceId}/management/request và response. Broker chỉ cho thiết bị đọc request và ghi response của chính nó. Máy chủ có quyền ngược lại. Cấm retain và hàng đợi ngoại tuyến. BLE dùng sora-net sau Security 2, chỉ chọn v2 nếu thiết bị công bố hỗ trợ.
- deviceId, networkId và requestId là 16 byte ngẫu nhiên biểu diễn bằng 32 ký tự hex thường. Không dùng tên Bluetooth làm định danh sở hữu. networkId ổn định qua đổi thứ tự. issuedAt và expiresAt là giây UTC, hiệu lực tối đa 60 giây. Khi đồng hồ chưa đồng bộ, từ chối thay đổi từ xa.
- Một giao dịch ghi tại một thời điểm. Yêu cầu lặp cùng chủ, thiết bị, ID và nội dung chỉ được đọc lại kết quả. Từ chối ID trùng khác nội dung. So configVersion trước khi ghi và tăng sau khi lưu bền. Khi đổi khóa, vô hiệu hóa phiên cũ.
- Ví dụ requests là ca thử có đáp án result, không truyền trường đáp án. OK chỉ sau xác nhận. FORBIDDEN khi thiếu quyền, EXPIRED khi quá hạn, BUSY khi có giao dịch, KEY_CHANGED yêu cầu xác thực lại. TIMEOUT do bên gọi ghi nhận, tra lại cùng ID trước khi thử lại. Không lưu mật khẩu, mã QR, token hoặc nội dung khóa trong nhật ký.
- pair.open chỉ dành cho chủ nhà. network.list trả hồ sơ đã che bí mật. ota.prepare chỉ dành cho vận hành được ủy quyền và phải kiểm tra bản ký cùng trạng thái an toàn trước khi cập nhật. Khách không có quyền quản trị.

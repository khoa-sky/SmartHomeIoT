# Sora Home 1.3.0 · Tiếp quản bản tích hợp

**Mở [kế hoạch chính của dự án](file:///C:/Users/PC/orca/SmartHomeIoT/docs/PLAN_SORA_HOME_1.3.0.md) trước.** Bản chính chứa hướng dẫn USB-1 đến USB-5, H1–H7, W1–W7 và bảng bàn giao M0–M8. Nếu liên kết cục bộ bị chặn, chạy lệnh sau từ checkout này để tìm và đọc tệp trong checkout điều phối.

```powershell
$main = (git worktree list --porcelain | Select-Object -First 1) -replace '^worktree ', ''
Get-Content -LiteralPath (Join-Path $main 'docs/PLAN_SORA_HOME_1.3.0.md') -Encoding UTF8
```

## Bắt đầu ở M1

Mã tích hợp cục bộ nằm trên nhánh integration/sora-1.3.0, bản ứng dụng 1b004fc. Không chép lại mã nền cũ. Đọc [checklist nạp firmware](../1-firmware-esp32/HANDOFF_CHECKLIST.md) và [hướng dẫn vận hành bản mô phỏng](../deploy/preview/README.md).

1. Chỉ mở COM sau khi người dùng giao việc. Tự tìm cổng, xác minh bo, đọc Serial 115200 tối thiểu 180 giây trước khi reset và sao lưu flash, NVS, ứng dụng, phân vùng trước khi ghi.
2. Không nạp ảnh probe. Build riêng với cấu hình của đúng bo. Chỉ ghi vùng ứng dụng sau khi kiểm tra phân vùng và quyền nạp. Đối chiếu NVS 504/512 byte khi chuyển đổi hoặc phục hồi.
3. Kiểm chứng ESP32 quét được mạng, tự nối, có Telemetry mới trên VPS thật, đèn đổi trạng thái hai chiều từ 4G/5G có giám sát và hoạt động độc lập sau khi tháo USB. Không dùng trang preview để kết luận về bo thật.
4. Hoàn thành các ca trên Android và iPhone, nhận Push thật và kiểm tra chạy bền 24 giờ. Cập nhật minh chứng và tracker ở checkout điều phối. Không đánh dấu hoàn tất khi thiếu phần cứng.

/**
 * Việc "đã xác nhận cảnh báo cháy" chỉ có hiệu lực cho MỘT đợt cháy.
 * Khi cảm biến trở lại an toàn (fireAlert = false) thì phải mở lại quyền hiển thị
 * cho đợt cháy tiếp theo — bất kể cập nhật đến từ SignalR hay REST polling dự phòng.
 */

/** Trạng thái xác nhận sau khi telemetry thay đổi. */
export function nextFireDismissed(fireAlert, dismissed) {
  return fireAlert ? Boolean(dismissed) : false;
}

/** Có nên hiển thị modal/còi báo cho telemetry hiện tại hay không. */
export function shouldShowFireAlert(fireAlert, dismissed) {
  return Boolean(fireAlert) && !Boolean(dismissed);
}

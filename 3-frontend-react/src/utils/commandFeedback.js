export function connectionLabel(online, hubStatus) {
  if (!online) return 'Chưa có dữ liệu mới';
  return hubStatus === 'connected' ? 'Đã kết nối' : 'Cập nhật chậm';
}

// A 202 response only acknowledges a broker write. Its snapshot is a lower
// bound for subsequent packets, never evidence that the action succeeded.
export function confirmed({ cmd, value, after }, status) {
  if (!status.online || !(Date.parse(status.lastUpdated) > after)) return false;
  switch (cmd) {
    case 'LIGHT': return status.lightOn === (value === 'ON');
    case 'PIR_LOCK':
      return value === 'LOCK'
        ? status.pirLocked === true && status.lightOn === false
        : status.pirLocked === false;
    case 'SERVO':
      return status.servoMode === value &&
        (value === 'AUTO' || status.servoAngle === (value === 'IN' ? 165 : 15));
    case 'PUMP':
      return value === 'UNLOCK'
        ? status.pumpLocked === false && status.pumpCount === 0
        : status.pumpOn === (value === 'START');
    default: return false; // Alarm tests have no unambiguous acknowledgement.
  }
}

export const feedback = {
  'LIGHT:ON': ['Đang bật đèn…', 'Đèn đã bật'],
  'LIGHT:OFF': ['Đang tắt đèn…', 'Đèn đã tắt'],
  'PIR_LOCK:LOCK': ['Đang tắt đèn và chế độ tự bật…', 'Đã tắt đèn và chế độ tự bật'],
  'PIR_LOCK:UNLOCK': ['Đang bật chế độ tự động…', 'Đèn sẽ tự bật khi có người'],
  'SERVO:IN': ['Đang thu giàn phơi…', 'Thiết bị báo giàn đã thu vào'],
  'SERVO:OUT': ['Đang đưa giàn phơi ra…', 'Thiết bị báo giàn đã ở ngoài'],
  'SERVO:AUTO': ['Đang bật lại tự động…', 'Giàn sẽ tự thu khi mưa'],
  'PUMP:START': ['Đang bật máy bơm…', 'Máy bơm đang tưới'],
  'PUMP:STOP': ['Đang dừng tưới…', 'Máy bơm đã dừng'],
  'PUMP:UNLOCK': ['Đang đặt lại số lần tưới…', 'Đã đặt lại số lần tưới'],
  'ALARM_TEST:ON': ['Đang gửi yêu cầu thử còi…'],
  'ALARM_TEST:OFF': ['Đang gửi yêu cầu dừng thử còi…']
};

const requests = {
  'LIGHT:ON':'bật đèn', 'LIGHT:OFF':'tắt đèn',
  'SERVO:IN':'thu giàn phơi', 'SERVO:OUT':'đưa giàn phơi ra', 'SERVO:AUTO':'bật chế độ giàn phơi tự động',
  'PIR_LOCK:LOCK':'tắt đèn và chế độ tự bật', 'PIR_LOCK:UNLOCK':'tự bật đèn khi có người',
  'PUMP:START':'tưới cây', 'PUMP:STOP':'dừng tưới', 'PUMP:UNLOCK':'đặt lại số lần tưới',
  'ALARM_TEST:ON':'thử còi', 'ALARM_TEST:OFF':'dừng thử còi'
};

export function friendlyMessage(message) {
  if (message?.startsWith('Phát hiện chuyển động')) return 'Phát hiện chuyển động.';
  if (message?.startsWith('Đèn Trắng phòng khách')) return message.includes('BẬT SÁNG') ? 'Đèn phòng khách đã bật.' : 'Đèn phòng khách đã tắt.';
  if (message?.startsWith('Đã KHÓA cảm biến')) return 'Đã tắt chế độ tự bật đèn.';
  if (message?.startsWith('Đã MỞ LẠI cảm biến')) return 'Đã bật chế độ tự bật đèn.';
  if (message?.startsWith('Phát hiện TRỜI MƯA')) return 'Phát hiện mưa.';
  if (message?.startsWith('Trời đã TẠNH')) return 'Không còn phát hiện mưa.';
  if (message?.startsWith('Giàn phơi chuyển')) return message.includes('THU ĐỒ') ? 'Giàn phơi ở vị trí thu vào.' : 'Giàn phơi ở vị trí đưa ra.';
  if (message?.startsWith('Đất khô (')) return 'Máy bơm bắt đầu tưới.';
  if (message?.startsWith('Đám cháy đã được dập tắt ->')) return 'Cảm biến không còn báo cháy. Chưa xác nhận tình trạng tại nhà.';
  if (message?.startsWith('KHẨN CẤP: Phát hiện LỬA')) return 'Cảm biến phát hiện dấu hiệu cháy.';
  if (message?.startsWith('CẢNH BÁO: Đã tưới 5 lần')) return 'Bơm đã khóa sau 5 lần tưới. Hãy kiểm tra nguồn nước và máy bơm.';
  const match = /^Đã gửi lệnh tới broker\s*:\s*\[([A-Z_]+)\s*=\s*([A-Z]+)\]/i.exec(message);
  const action = match && requests[match[1] + ':' + match[2]];
  return action ? 'Đã gửi yêu cầu ' + action + '.' + (message.match(/ · @[^\n]+$/)?.[0] ?? '') : message;
}

export function connection(online, hub, fire) {
  if (fire) return ['Cảnh báo cháy','danger'];
  if (!online) return ['Mất kết nối','warning'];
  return hub === 'connected' ? ['Đã kết nối','success'] : ['Cập nhật chậm','warning'];
}

export function category(log) {
  if (log.category === 'BAO_CHAY' || log.source === 'BAO_VE_BOM') return 'Cảnh báo';
  if (/^(KET_NOI|NETWORK|MQTT|HE_THONG)$/.test(log.category)) return 'Kết nối';
  return 'Hoạt động';
}

export function relativeTime(timestamp, now) {
  const diff = Math.floor((now - Date.parse(timestamp)) / 1000);
  if (!Number.isFinite(diff)) return '—';
  if (diff < -60 || diff >= 86400) return new Date(timestamp).toLocaleString('vi-VN',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
  if (diff < 60) return 'Vừa xong';
  return diff < 3600 ? Math.floor(diff/60) + ' phút trước' : Math.floor(diff/3600) + ' giờ trước';
}

export function readPreference(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
export function savePreference(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch { return false; }
}

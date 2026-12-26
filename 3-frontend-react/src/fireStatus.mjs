// Match the broker worker's six-second freshness window. Keep the raw event for history.
export const liveWindow = 6000;

export function acceptPacket(previous, next) {
  if (!previous) return true;
  const before = Date.parse(previous.lastUpdated);
  const after = Date.parse(next.lastUpdated);
  if (!Number.isFinite(before)) return true;
  if (!Number.isFinite(after)) return !next.online || Boolean(next.fireAlert);
  return after > before || (after === before && !(previous.online === false && next.online));
}

export function fireStatus(packet, now = Date.now()) {
  const at = Date.parse(packet.lastUpdated);
  const age = now - at;
  const online = packet.online === true && age >= -liveWindow && age < liveWindow;
  const staleFire = !online && packet.fireAlert === true;
  const when = staleFire && Number.isFinite(at) && age >= 0
    ? ' lúc ' + new Date(at).toLocaleString('vi-VN', {
        hour: '2-digit', minute: '2-digit', second: '2-digit', day: '2-digit', month: '2-digit'
      }) : '';
  return {
    ...packet, online, fireAlert: online && packet.fireAlert === true,
    lastFireNotice: staleFire
      ? 'Thiết bị đã báo cháy' + when + '. Chưa xác nhận tình trạng hiện tại.'
      : ''
  };
}

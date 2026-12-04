export const DEFAULT_MAX_EVENT_LOGS = 150;

/**
 * Trích xuất khóa định danh chuẩn hóa của một bản ghi EventLog.
 * Hỗ trợ cả số nguyên (kể cả 0), chuỗi, camelCase (id) và PascalCase (Id).
 */
export function getEventLogId(log) {
  if (!log || typeof log !== 'object') return null;
  const rawId = log.id ?? log.Id;
  if (rawId === undefined || rawId === null) return null;
  const normalized = String(rawId).trim();
  return normalized.length > 0 ? normalized : null;
}

function parseTimestampMs(log) {
  const raw = log?.timestamp ?? log?.Timestamp;
  if (!raw) return null;
  const ms = new Date(raw).getTime();
  return Number.isNaN(ms) ? null : ms;
}

function parseNumericId(idStr) {
  if (idStr === null || !/^-?\d+$/.test(idStr)) return null;
  const num = Number(idStr);
  return Number.isSafeInteger(num) ? num : null;
}

function isSameLogContent(a, b) {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    getEventLogId(a) === getEventLogId(b) &&
    (a.timestamp ?? a.Timestamp) === (b.timestamp ?? b.Timestamp) &&
    (a.category ?? a.Category) === (b.category ?? b.Category) &&
    (a.source ?? a.Source) === (b.source ?? b.Source) &&
    (a.message ?? a.Message) === (b.message ?? b.Message)
  );
}

/**
 * So sánh thứ tự ưu tiên mới nhất lên đầu (Newest-First):
 * 1. Timestamp mới hơn xếp trước.
 * 2. Nếu cùng mili-giây (hoặc thiếu timestamp) và cùng có ID số nguyên tăng dần từ Backend C#, ID lớn hơn xếp trước.
 * 3. Nếu không phân biệt được (ví dụ chuỗi ID tự do không kèm timestamp), giữ nguyên thứ tự tương đối (stable sort).
 */
export function compareEventLogsNewestFirst(a, b) {
  const timeA = parseTimestampMs(a);
  const timeB = parseTimestampMs(b);
  if (timeA !== null && timeB !== null && timeA !== timeB) {
    return timeB - timeA;
  }

  const numA = parseNumericId(getEventLogId(a));
  const numB = parseNumericId(getEventLogId(b));
  if (numA !== null && numB !== null && numA !== numB) {
    return numB - numA;
  }

  return 0;
}

/**
 * Khử trùng lặp danh sách nhật ký theo ID, sắp xếp mới nhất lên đầu và giới hạn số lượng tối đa.
 */
export function dedupeEventLogs(logs, maxItems = DEFAULT_MAX_EVENT_LOGS) {
  if (!Array.isArray(logs) || logs.length === 0) return [];
  const limit = Math.max(0, Number(maxItems) || 0);
  if (limit === 0) return [];

  const seenIds = new Map();
  const ordered = [];

  for (const item of logs) {
    if (!item || typeof item !== 'object') continue;
    const id = getEventLogId(item);
    if (id !== null) {
      if (seenIds.has(id)) {
        const idx = seenIds.get(id);
        ordered[idx] = { ...ordered[idx], ...item };
      } else {
        seenIds.set(id, ordered.length);
        ordered.push(item);
      }
    } else {
      ordered.push(item);
    }
  }

  ordered.sort(compareEventLogsNewestFirst);
  return ordered.length > limit ? ordered.slice(0, limit) : ordered;
}

/**
 * Chèn hoặc cập nhật một sự kiện thời gian thực (SignalR NewEventLog) vào danh sách hiện có theo ID.
 * Trả về chính tham chiếu mảng cũ nếu bản ghi trùng hệt đã tồn tại để tránh re-render dư thừa.
 */
export function upsertEventLog(existingLogs, incomingLog, maxItems = DEFAULT_MAX_EVENT_LOGS) {
  const current = Array.isArray(existingLogs) ? existingLogs : [];
  if (!incomingLog || typeof incomingLog !== 'object') return current;

  const limit = Math.max(0, Number(maxItems) || 0);
  if (limit === 0) return [];

  const incomingId = getEventLogId(incomingLog);
  if (incomingId !== null) {
    const existingIndex = current.findIndex((item) => getEventLogId(item) === incomingId);
    if (existingIndex !== -1) {
      const existingItem = current[existingIndex];
      const mergedItem = { ...existingItem, ...incomingLog };
      if (isSameLogContent(existingItem, mergedItem) && current.length <= limit) {
        return current;
      }
      const updated = current.slice();
      updated[existingIndex] = mergedItem;
      updated.sort(compareEventLogsNewestFirst);
      return updated.length > limit ? updated.slice(0, limit) : updated;
    }
  }

  return dedupeEventLogs([incomingLog, ...current], limit);
}

/**
 * Hợp nhất snapshot nhật ký từ REST API (GET /api/analytics/logs) với danh sách hiện tại (chứa sự kiện SignalR realtime).
 * - Khử trùng lặp theo ID (ưu tiên dữ liệu chuẩn từ snapshot khi trùng ID).
 * - Giữ lại các sự kiện realtime vừa tới trong lúc request snapshot đang bay ở đầu danh sách,
 *   đồng thời giữ thứ tự chuẩn mới nhất lên đầu để bản ghi cũ không bao giờ nhảy lên trên bản ghi mới.
 */
export function mergeEventLogs(snapshotLogs, existingLogs = [], maxItems = DEFAULT_MAX_EVENT_LOGS) {
  const snapshot = Array.isArray(snapshotLogs) ? snapshotLogs : [];
  const existing = Array.isArray(existingLogs) ? existingLogs : [];
  const limit = Math.max(0, Number(maxItems) || 0);
  if (limit === 0) return [];

  const snapshotIds = new Set();
  for (const item of snapshot) {
    const id = getEventLogId(item);
    if (id !== null) snapshotIds.add(id);
  }

  // Đưa các bản ghi chưa có trong snapshot (ví dụ realtime vừa đẩy về) đứng trước,
  // sau đó dedupeEventLogs sẽ gộp theo ID (snapshot ghi đè nếu trùng ID) và sort theo thời gian/ID giảm dần.
  const existingOnly = [];
  const existingMap = new Map();
  for (const item of existing) {
    if (!item || typeof item !== 'object') continue;
    const id = getEventLogId(item);
    if (id !== null) {
      existingMap.set(id, item);
      if (!snapshotIds.has(id)) {
        existingOnly.push(item);
      }
    } else {
      existingOnly.push(item);
    }
  }

  const mergedSnapshot = snapshot
    .filter((item) => item && typeof item === 'object')
    .map((item) => {
      const id = getEventLogId(item);
      return id !== null && existingMap.has(id) ? { ...existingMap.get(id), ...item } : item;
    });

  return dedupeEventLogs([...existingOnly, ...mergedSnapshot], limit);
}

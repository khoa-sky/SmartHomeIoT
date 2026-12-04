function toTimestamp(value) {
  const time = new Date(value).getTime();
  return Number.isFinite(time) ? time : 0;
}

function toText(value) {
  if (value === null || value === undefined) return '';
  return String(value);
}

function readField(item, ...names) {
  for (const name of names) {
    const value = item?.[name];
    if (value !== null && value !== undefined && value !== '') return value;
  }
  return null;
}

function getId(item) {
  return readField(item, 'id', 'Id', 'eventId', 'EventId');
}

function hasId(item) {
  const id = getId(item);
  return id !== null && toText(id).trim() !== '';
}

export function buildEventLogKey(item) {
  if (!item || typeof item !== 'object') return '';
  if (hasId(item)) return `id:${toText(getId(item))}`;
  const parts = [
    toText(readField(item, 'category', 'Category')),
    toText(readField(item, 'timestamp', 'Timestamp')),
    toText(readField(item, 'source', 'Source')),
    toText(readField(item, 'message', 'Message'))
  ];
  if (!parts.some(Boolean)) return '';
  return ['log', ...parts].join('|');
}

export function mergeEventLogs(existing = [], incoming = [], limit = 100) {
  const merged = new Map();

  const addItem = (item) => {
    if (!item || typeof item !== 'object') return;
    const key = buildEventLogKey(item);
    if (!key) return;
    if (!merged.has(key)) {
      merged.set(key, item);
      return;
    }
    merged.set(key, { ...merged.get(key), ...item });
  };

  if (Array.isArray(existing)) existing.forEach(addItem);
  if (Array.isArray(incoming)) incoming.forEach(addItem);

  return Array.from(merged.values())
    .sort((a, b) => toTimestamp(b.timestamp ?? b.Timestamp) - toTimestamp(a.timestamp ?? a.Timestamp))
    .slice(0, Math.max(0, limit));
}

export function buildHistoryKey(sample) {
  if (!sample || typeof sample !== 'object') return '';
  const time = toTimestamp(readField(sample, 'timestamp', 'Timestamp'));
  if (time) return `t:${Math.floor(time / 1000)}`;
  if (hasId(sample)) return `id:${toText(getId(sample))}`;
  const values = [
    toText(readField(sample, 'temp', 'Temp')),
    toText(readField(sample, 'hum', 'Hum')),
    toText(readField(sample, 'soil', 'Soil'))
  ];
  if (!values.some(Boolean)) return '';
  return ['history', '', ...values].join('|');
}

export function mergeHistorySamples(existing = [], incoming = [], limit = 50) {
  const merged = new Map();

  const addItem = (item) => {
    if (!item || typeof item !== 'object') return;
    const key = buildHistoryKey(item);
    if (!key) return;
    if (!merged.has(key)) {
      merged.set(key, item);
      return;
    }
    merged.set(key, { ...merged.get(key), ...item });
  };

  if (Array.isArray(existing)) existing.forEach(addItem);
  if (Array.isArray(incoming)) incoming.forEach(addItem);

  const safeLimit = Math.max(0, limit);
  const sorted = Array.from(merged.values()).sort(
    (a, b) =>
      toTimestamp(a.timestamp ?? a.Timestamp) -
      toTimestamp(b.timestamp ?? b.Timestamp)
  );
  return safeLimit === 0 ? [] : sorted.slice(-safeLimit);
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  dedupeEventLogs,
  getEventLogId,
  mergeEventLogs,
  upsertEventLog
} from '../src/utils/eventLogs.js';

test('getEventLogId normalizes numeric, zero, string, and PascalCase IDs', () => {
  assert.equal(getEventLogId({ id: 42 }), '42');
  assert.equal(getEventLogId({ id: ' 42 ' }), '42');
  assert.equal(getEventLogId({ Id: 99 }), '99');
  assert.equal(getEventLogId({ id: 0 }), '0');
  assert.equal(getEventLogId({ id: '' }), null);
  assert.equal(getEventLogId({ id: null }), null);
  assert.equal(getEventLogId({ message: 'no id' }), null);
  assert.equal(getEventLogId(null), null);
});

test('upsertEventLog ignores duplicate realtime event when snapshot already contains same ID', () => {
  const snapshot = [
    {
      id: 12,
      timestamp: '2026-12-02T10:05:00.000Z',
      category: 'DEN',
      source: 'HE_THONG',
      message: 'Đèn Trắng phòng khách (IO32) đã BẬT SÁNG.'
    },
    {
      id: 11,
      timestamp: '2026-12-02T10:04:00.000Z',
      category: 'PIR',
      source: 'CAM_BIEN_PIR',
      message: 'Phát hiện chuyển động của người'
    }
  ];

  // Exact duplicate arrives via SignalR after snapshot
  const afterDuplicate = upsertEventLog(snapshot, { ...snapshot[0] });
  assert.equal(afterDuplicate.length, 2);
  assert.equal(afterDuplicate, snapshot, 'returns exact same array reference to prevent re-render');

  // Same ID as string ('12' vs 12) also deduplicates
  const afterStringIdDup = upsertEventLog(snapshot, {
    ...snapshot[0],
    id: '12'
  });
  assert.equal(afterStringIdDup.length, 2);
  assert.deepEqual(
    afterStringIdDup.map((x) => getEventLogId(x)),
    ['12', '11']
  );
});

test('mergeEventLogs deduplicates when realtime event arrives BEFORE snapshot resolves', () => {
  // SignalR delivered id=21 (newer) and id=20 while GET /api/analytics/logs was in flight
  const realtimeState = [
    {
      id: 21,
      timestamp: '2026-12-02T11:00:05.000Z',
      category: 'BAO_CHAY',
      source: 'CAM_BIEN_LUA',
      message: 'KHẨN CẤP: Phát hiện LỬA'
    },
    {
      id: 20,
      timestamp: '2026-12-02T11:00:01.000Z',
      category: 'TUOI_CAY',
      source: 'MAY_BOM',
      message: 'Bật Máy bơm tưới cây'
    }
  ];

  // Snapshot captured slightly earlier on server contains id=20 and id=19
  const snapshotFromApi = [
    {
      id: 20,
      timestamp: '2026-12-02T11:00:01.000Z',
      category: 'TUOI_CAY',
      source: 'MAY_BOM',
      message: 'Bật Máy bơm tưới cây'
    },
    {
      id: 19,
      timestamp: '2026-12-02T10:59:50.000Z',
      category: 'GIAN_PHOI',
      source: 'CAM_BIEN_MUA',
      message: 'Phát hiện TRỜI MƯA'
    }
  ];

  const merged = mergeEventLogs(snapshotFromApi, realtimeState);
  assert.deepEqual(
    merged.map((x) => x.id),
    [21, 20, 19]
  );
});

test('mergeEventLogs places newer missed events from reconnect snapshot ahead of older existing logs', () => {
  const existingBeforeReconnect = [
    { id: 10, timestamp: '2026-12-02T12:00:10.000Z', message: 'evt 10' },
    { id: 9, timestamp: '2026-12-02T12:00:09.000Z', message: 'evt 9' }
  ];

  // While disconnected, events 11 and 12 occurred on Backend
  const reconnectSnapshot = [
    { id: 12, timestamp: '2026-12-02T12:00:12.000Z', message: 'evt 12' },
    { id: 11, timestamp: '2026-12-02T12:00:11.000Z', message: 'evt 11' },
    { id: 10, timestamp: '2026-12-02T12:00:10.000Z', message: 'evt 10' }
  ];

  const merged = mergeEventLogs(reconnectSnapshot, existingBeforeReconnect);
  assert.deepEqual(
    merged.map((x) => x.id),
    [12, 11, 10, 9]
  );
});

test('mergeEventLogs keeps older tail logs below snapshot and respects maxItems limit', () => {
  // Existing state holds 5 items (id 5..1), snapshot refreshes top 3 (id 5..3)
  const existing = [
    { id: 5, timestamp: '2026-12-02T12:00:05.000Z', message: '5' },
    { id: 4, timestamp: '2026-12-02T12:00:04.000Z', message: '4' },
    { id: 3, timestamp: '2026-12-02T12:00:03.000Z', message: '3' },
    { id: 2, timestamp: '2026-12-02T12:00:02.000Z', message: '2' },
    { id: 1, timestamp: '2026-12-02T12:00:01.000Z', message: '1' }
  ];
  const snapshot = [
    { id: 5, timestamp: '2026-12-02T12:00:05.000Z', message: '5' },
    { id: 4, timestamp: '2026-12-02T12:00:04.000Z', message: '4' },
    { id: 3, timestamp: '2026-12-02T12:00:03.000Z', message: '3' }
  ];

  const merged = mergeEventLogs(snapshot, existing, 4);
  assert.deepEqual(
    merged.map((x) => x.id),
    [5, 4, 3, 2]
  );
});

test('dedupeEventLogs orders same-millisecond Backend C# events by descending numeric ID and preserves ID-less items', () => {
  const sameTick = '2026-12-02T12:30:00.123Z';
  const raw = [
    { id: 30, timestamp: sameTick, category: 'PIR', message: 'PIR detected' },
    { id: 31, timestamp: sameTick, category: 'DEN', message: 'Light auto ON' },
    { Id: 30, timestamp: sameTick, category: 'PIR', message: 'PIR detected' },
    { timestamp: '2026-12-02T12:29:59.000Z', category: 'SYSTEM', message: 'Legacy without ID' }
  ];

  const cleaned = dedupeEventLogs(raw);
  assert.equal(cleaned.length, 3);
  assert.equal(cleaned[0].id, 31);
  assert.equal(cleaned[1].id ?? cleaned[1].Id, 30);
  assert.equal(cleaned[2].message, 'Legacy without ID');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEventDedup } from './loadModules.mjs';

const {
  buildEventLogKey,
  mergeEventLogs,
  buildHistoryKey,
  mergeHistorySamples
} = await loadEventDedup();

test('event log keys use ids from both casing styles', () => {
  assert.equal(buildEventLogKey({ id: 7 }), 'id:7');
  assert.equal(buildEventLogKey({ Id: 7 }), 'id:7');
  assert.equal(
    buildEventLogKey({
      category: 'PIR',
      timestamp: '2026-12-02T01:02:03Z',
      source: 'ESP32',
      message: 'motion'
    }),
    'log|PIR|2026-12-02T01:02:03Z|ESP32|motion'
  );
  assert.equal(
    buildEventLogKey({
      Category: 'PIR',
      Timestamp: '2026-12-02T01:02:03Z',
      Source: 'ESP32',
      Message: 'motion'
    }),
    'log|PIR|2026-12-02T01:02:03Z|ESP32|motion'
  );
});

test('mergeEventLogs dedups repeats and keeps newest first within limit', () => {
  const existing = [
    { id: 1, timestamp: '2026-12-02T01:00:00Z', message: 'old' },
    { id: 3, timestamp: '2026-12-02T01:02:00Z', message: 'latest' }
  ];
  const incoming = [
    { id: 3, timestamp: '2026-12-02T01:02:00Z', message: 'latest updated' },
    { id: 2, timestamp: '2026-12-02T01:01:00Z', message: 'middle' }
  ];

  const merged = mergeEventLogs(existing, incoming, 2);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].id, 3);
  assert.equal(merged[0].message, 'latest updated');
  assert.equal(merged[1].id, 2);
  assert.deepEqual(
    mergeEventLogs(existing, incoming, 0),
    []
  );
});

test('mergeEventLogs dedups id-less logs with identical content', () => {
  const item = {
    category: 'BAO_CHAY',
    timestamp: '2026-12-02T01:00:00Z',
    source: 'CAM_BIEN_LUA',
    message: 'fire'
  };
  const merged = mergeEventLogs([item], [{ ...item }], 100);
  assert.equal(merged.length, 1);
  assert.equal(mergeEventLogs([null, undefined, {}], [], 100).length, 0);
});

test('history keys collapse REST and SignalR samples from the same second', () => {
  const rest = {
    id: 11,
    timestamp: '2026-12-02T01:00:00.100Z',
    temp: 30,
    hum: 60,
    soil: 40
  };
  const realtime = {
    id: 1701488400100,
    timestamp: '2026-12-02T01:00:00.900Z',
    temp: 30,
    hum: 60,
    soil: 40
  };
  assert.equal(buildHistoryKey(rest), buildHistoryKey(realtime));
  assert.notEqual(
    buildHistoryKey(rest),
    buildHistoryKey({ ...rest, timestamp: '2026-12-02T01:00:01.100Z' })
  );
});

test('mergeHistorySamples sorts ascending and keeps 50 samples', () => {
  const incoming = Array.from({ length: 60 }, (_, i) => ({
    id: i + 1,
    timestamp: new Date(Date.UTC(2026, 11, 2, 0, 0, i)).toISOString(),
    temp: i,
    hum: 60,
    soil: 40
  }));
  const merged = mergeHistorySamples([], incoming, 50);
  assert.equal(merged.length, 50);
  assert.equal(merged[0].id, 11);
  assert.equal(merged[49].id, 60);
});

test('chart switches between 30 and 50 last samples', () => {
  const history = mergeHistorySamples(
    [],
    Array.from({ length: 50 }, (_, i) => ({
      id: i + 1,
      timestamp: new Date(Date.UTC(2026, 11, 2, 0, 0, i)).toISOString(),
      temp: i
    })),
    50
  );
  assert.equal(history.length, 50);
  assert.equal(history.slice(-30)[0].id, 21);
  assert.equal(history.slice(-50)[0].id, 1);
  assert.equal(history.slice(-30).length, 30);
});

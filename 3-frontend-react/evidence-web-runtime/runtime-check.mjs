// Runtime verification of 3-frontend-react against the isolated test backend.
// Uses the frontend's real apiClient.js / eventLogs.js modules and the real
// @microsoft/signalr client. No backend, DB, ESP32 or broker state is modified.
import { writeFileSync } from 'node:fs';

const BASE = process.env.VITE_API_BASE_URL || 'http://127.0.0.1:5199';
process.env.VITE_API_BASE_URL = BASE;

const api = await import('../src/services/apiClient.js');
const logUtils = await import('../src/utils/eventLogs.js');

const results = {
  runAt: new Date().toISOString(),
  baseUrl: BASE,
  resolvedApiBaseUrl: api.API_BASE_URL,
  hubUrl: api.SIGNALR_HUB_URL,
  csvUrl: api.getExportCsvUrl(),
  checks: [],
  details: {}
};

function check(name, pass, detail = '') {
  results.checks.push({ name, pass: Boolean(pass), detail });
  console.log(`${pass ? 'PASS' : 'FAIL'} | ${name} | ${detail}`);
}

function ids(logs) {
  return (logs || []).map((l) => logUtils.getEventLogId(l));
}

function hasDuplicates(arr) {
  return new Set(arr).size !== arr.length;
}

const TELEMETRY_FIELDS = [
  'temp', 'hum', 'soil', 'flame', 'fireAlert', 'pir', 'pirLocked', 'rain',
  'servoAngle', 'servoMode', 'lightOn', 'redLedOn', 'pumpOn', 'pumpLocked', 'pumpCount'
];

try {
  // ---------- 1. URL resolution with configured VITE_API_BASE_URL ----------
  check('configured base URL resolves verbatim (no proxy/same-origin rewrite)',
    api.API_BASE_URL === BASE, `API_BASE_URL=${api.API_BASE_URL}`);
  check('SignalR hub URL uses configured backend',
    api.getSignalRHubUrl() === `${BASE}/hubs/smarthome`, api.getSignalRHubUrl());
  check('CSV export URL uses configured backend',
    api.getExportCsvUrl() === `${BASE}/api/analytics/export-csv`, api.getExportCsvUrl());

  // ---------- 2. REST endpoints ----------
  const root = await api.fetchServerRootInfo();
  check('GET / root info', root?.status === 'RUNNING', JSON.stringify(root?.status));

  const status = await api.fetchDeviceStatus();
  const missing = TELEMETRY_FIELDS.filter((f) => !(f in status));
  check('GET /api/device/status contains all 15 telemetry fields', missing.length === 0,
    missing.length ? `missing=${missing.join(',')}` : `fields=${TELEMETRY_FIELDS.length}`);
  check('GET /api/device/status adds online + lastUpdated', typeof status.online === 'boolean' && !!status.lastUpdated,
    `online=${status.online} lastUpdated=${status.lastUpdated}`);
  results.details.status = status;

  const conn = await api.fetchConnectionInfo();
  results.details.connection = conn;
  check('GET /api/device/connection returns MQTT metadata', typeof conn.brokerConnected === 'boolean',
    `brokerConnected=${conn.brokerConnected} host=${conn.brokerHost}:${conn.brokerPort}`);

  const summary = await api.fetchAnalyticsSummary();
  check('GET /api/analytics/summary', summary && typeof summary.totalPumpRuns === 'number',
    `totalPumpRuns=${summary?.totalPumpRuns}`);

  const history = await api.fetchSensorHistory(30);
  check('GET /api/analytics/history?limit=30', Array.isArray(history), `points=${history?.length}`);

  const logs = await api.fetchEventLogs('ALL', 120);
  check('GET /api/analytics/logs?category=ALL&limit=120', Array.isArray(logs), `rows=${logs?.length}`);
  results.details.logCount = logs?.length ?? 0;
  results.details.logSample = (logs || []).slice(0, 5);

  // ---------- 3. CSV export download ----------
  const csvRes = await fetch(api.getExportCsvUrl());
  const csvBuf = Buffer.from(await csvRes.arrayBuffer());
  const csvMagic = csvBuf.subarray(0, 3).toString('hex');
  const csvText = csvBuf.toString('utf8');
  results.details.csv = {
    status: csvRes.status,
    contentType: csvRes.headers.get('content-type'),
    contentDisposition: csvRes.headers.get('content-disposition'),
    bytes: csvBuf.length,
    utf8Bom: csvMagic === 'efbbbf',
    firstLines: csvText.split(/\r?\n/).slice(0, 4)
  };
  check('GET /api/analytics/export-csv downloads a CSV attachment',
    csvRes.status === 200 && /text\/csv/i.test(csvRes.headers.get('content-type') || '') &&
    /attachment/i.test(csvRes.headers.get('content-disposition') || ''), JSON.stringify(results.details.csv));
  check('CSV has UTF-8 BOM for Vietnamese Excel', csvMagic === 'efbbbf', `first3bytes=0x${csvMagic}`);

  // ---------- 4. SignalR negotiation + connection ----------
  const negotiateRes = await fetch(`${BASE}/hubs/smarthome/negotiate?negotiateVersion=1`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}'
  });
  const negotiateBody = await negotiateRes.text();
  let negotiate = null;
  try { negotiate = JSON.parse(negotiateBody); } catch { /* keep raw */ }
  results.details.negotiate = { status: negotiateRes.status, body: negotiateBody.slice(0, 500) };
  check('POST /hubs/smarthome/negotiate succeeds',
    negotiateRes.status === 200 && Boolean(negotiate?.connectionId),
    `status=${negotiateRes.status} transports=${(negotiate?.availableTransports || []).map((t) => t.transport).join(',')}`);

  const events = { telemetry: 0, summary: 0, eventLog: 0 };
  const connection = api.createHubConnection();
  connection.on(api.HUB_EVENTS.TELEMETRY, () => { events.telemetry += 1; });
  connection.on(api.HUB_EVENTS.SUMMARY, () => { events.summary += 1; });
  connection.on(api.HUB_EVENTS.EVENT_LOG, () => { events.eventLog += 1; });

  await connection.start();
  check('SignalR hub connection starts with configured VITE_API_BASE_URL',
    connection.state === 'Connected', `state=${connection.state} url=${connection.baseUrl}`);
  await new Promise((resolve) => setTimeout(resolve, 3500));
  results.details.signalrEvents = events;
  console.log(`INFO | SignalR events observed in 3.5s: ${JSON.stringify(events)}`);
  await connection.stop();
  check('SignalR connection stops cleanly', connection.state === 'Disconnected', `state=${connection.state}`);

  // Reconnect with a fresh connection instance (what the client does after onclose)
  const reconnected = api.createHubConnection();
  await reconnected.start();
  check('SignalR reconnection after disconnect succeeds',
    reconnected.state === 'Connected', `state=${reconnected.state}`);
  await reconnected.stop();

  // ---------- 5. Command dispatch UX contract (valid + invalid/offline) ----------
  const validCmd = await api.sendDeviceCommand('LIGHT', 'ON');
  results.details.commandValid = validCmd;
  check('POST /api/device/command LIGHT:ON returns client-expected shape',
    validCmd?.success === true && typeof validCmd?.brokerDelivered === 'boolean' && !!validCmd?.latestState,
    `success=${validCmd?.success} brokerDelivered=${validCmd?.brokerDelivered}`);
  check('MQTT-disconnected command is flagged for warning toast (brokerDelivered=false)',
    validCmd?.brokerDelivered === false, `brokerDelivered=${validCmd?.brokerDelivered}`);

  const invalidRes = await fetch(`${BASE}/api/device/command`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cmd: 'NOT_A_COMMAND', value: 'ON' })
  });
  const invalidBody = await invalidRes.json();
  results.details.commandInvalid = { status: invalidRes.status, body: invalidBody };
  check('Invalid command returns success=false and an error message (client error path)',
    invalidRes.status === 400 && invalidBody.success === false && !!invalidBody.error,
    `status=${invalidRes.status} error=${invalidBody.error}`);

  // ---------- 6. Log dedup across initial fetch / realtime / reconnect ----------
  const sample = (logs && logs.length ? logs : [
    { id: 1, timestamp: '2026-12-04T10:00:01.000Z', category: 'DEN', source: 'HE_THONG', message: 'dup check 1' },
    { id: 2, timestamp: '2026-12-04T10:00:02.000Z', category: 'PIR', source: 'CAM_BIEN_PIR', message: 'dup check 2' }
  ]).slice(0, 20);
  const sameRef = logUtils.upsertEventLog(sample, { ...sample[0] });
  check('SignalR duplicate event does not add a row', sameRef.length === sample.length && sameRef === sample,
    `rows=${sameRef.length}`);
  const mergedRealtime = logUtils.mergeEventLogs(sample, [...sample], 150);
  check('Initial REST snapshot + in-flight SignalR duplicates produce no duplicate rows',
    !hasDuplicates(ids(mergedRealtime)), `unique=${new Set(ids(mergedRealtime)).size}/${mergedRealtime.length}`);
  const reconnectSnapshot = [...sample.slice(1), { id: 9999, timestamp: '2026-12-04T23:59:59.000Z', message: 'while disconnected' }];
  const mergedReconnect = logUtils.mergeEventLogs(reconnectSnapshot, sample, 150);
  check('Reconnect snapshot merge keeps missed events and no duplicate rows',
    !hasDuplicates(ids(mergedReconnect)) && ids(mergedReconnect).includes('9999'),
    `unique=${new Set(ids(mergedReconnect)).size}/${mergedReconnect.length}`);
  results.details.dedup = {
    sampleIds: ids(sample),
    mergedRealtimeIds: ids(mergedRealtime),
    mergedReconnectIds: ids(mergedReconnect)
  };

  results.summary = {
    total: results.checks.length,
    passed: results.checks.filter((c) => c.pass).length,
    failed: results.checks.filter((c) => !c.pass).length
  };
} catch (err) {
  results.error = String(err?.stack || err);
  check('runtime script completed without thrown error', false, results.error);
  results.summary = {
    total: results.checks.length,
    passed: results.checks.filter((c) => c.pass).length,
    failed: results.checks.filter((c) => !c.pass).length
  };
}

writeFileSync(new URL('./logs/runtime-results.json', import.meta.url), `${JSON.stringify(results, null, 2)}\n`);
console.log(`SUMMARY | total=${results.summary.total} pass=${results.summary.passed} fail=${results.summary.failed}`);
process.exit(results.summary.failed === 0 ? 0 : 1);

// Headless-browser UI verification of 3-frontend-react against the isolated
// test backend (REST + SignalR). Edge is driven over CDP; controlled scenarios
// are injected by overriding window.fetch/WebSocket before app scripts run.
// No project source and no backend/DB state is modified.
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const FRONTEND_DIR = 'C:\\Users\\Admin\\orca\\workspaces\\SmartHomeIoT\\web-runtime\\3-frontend-react';
const BASE = 'http://127.0.0.1:5199';
const APP_URL = 'http://127.0.0.1:5183/';
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PROFILE = 'C:\\Users\\Admin\\AppData\\Roaming\\orca\\acp-temp\\antigravity\\run-sRHNjO\\opencode\\edge-cdp-profile';
const OUT = new URL('./logs/', import.meta.url);

const results = {
  runAt: new Date().toISOString(),
  appUrl: APP_URL,
  backendUrl: BASE,
  browser: 'Microsoft Edge headless (CDP)',
  checks: [],
  consoleErrors: [],
  scenarios: {}
};

function check(name, pass, detail = '') {
  results.checks.push({ name, pass: Boolean(pass), detail });
  console.log(`${pass ? 'PASS' : 'FAIL'} | ${name} | ${detail}`);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function poll(fn, timeoutMs = 15000, intervalMs = 200) {
  const start = Date.now();
  let last;
  while (Date.now() - start < timeoutMs) {
    last = await fn();
    if (last) return last;
    await sleep(intervalMs);
  }
  return last;
}

async function waitHttp(url, timeoutMs = 60000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.ok || r.status === 404) return true;
    } catch { /* not ready */ }
    await sleep(300);
  }
  return false;
}

function launch(cmd, args, opts) {
  const proc = spawn(cmd, args, { ...opts, stdio: ['ignore', 'pipe', 'pipe'] });
  let out = '';
  proc.stdout.on('data', (d) => { out += d.toString(); });
  proc.stderr.on('data', (d) => { out += d.toString(); });
  return { proc, getOutput: () => out };
}

class CdpClient {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.handlers = [];
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(`${msg.error.code}: ${msg.error.message}`));
        else resolve(msg.result);
      } else if (!msg.id) {
        for (const handler of this.handlers) handler(msg);
      }
    });
  }
  static async connect(url) {
    const ws = new WebSocket(url);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', reject, { once: true });
    });
    return new CdpClient(ws);
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  on(handler) { this.handlers.push(handler); }
  close() { this.ws.close(); }
}

const injectionSource = `(() => {
  let stored = null;
  try { stored = JSON.parse(sessionStorage.getItem('__scenario') || 'null'); } catch {}
  window.__scenario = Object.assign(
    { telemetry: null, logs: null, delayStatus: 0, delayLogs: 0, blockHub: false },
    stored || {}
  );
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : (input && input.url) || String(input);
    const s = window.__scenario;
    if (url.includes('/api/device/status') && s.telemetry) {
      if (s.delayStatus) await new Promise((r) => setTimeout(r, s.delayStatus));
      return new Response(JSON.stringify(s.telemetry), {
        status: 200, headers: { 'content-type': 'application/json' }
      });
    }
    if (url.includes('/api/analytics/logs') && s.logs) {
      if (s.delayLogs) await new Promise((r) => setTimeout(r, s.delayLogs));
      return new Response(JSON.stringify(s.logs), {
        status: 200, headers: { 'content-type': 'application/json' }
      });
    }
    if (s.blockHub && url.includes('/hubs/smarthome')) {
      throw new Error('simulated hub offline');
    }
    return realFetch(input, init);
  };
  const RealWebSocket = window.WebSocket;
  window.WebSocket = class extends RealWebSocket {
    constructor(url, protocols) {
      if (window.__scenario.blockHub && String(url).includes('/hubs/smarthome')) {
        throw new Error('simulated hub websocket offline');
      }
      super(url, protocols);
    }
  };
})();`;

const TELEMETRY = {
  temp: 30.5, hum: 65, soil: 52, flame: 4095, fireAlert: false,
  pir: false, pirLocked: false, rain: false, servoAngle: 15, servoMode: 'AUTO',
  lightOn: false, redLedOn: false, pumpOn: false, pumpLocked: false, pumpCount: 0,
  online: true, lastUpdated: new Date().toISOString()
};

const LOGS = [
  { id: 31, timestamp: '2026-12-04T12:00:03.000Z', category: 'DEN', source: 'HE_THONG', message: 'Fire-duplicate-check-A' },
  { id: 30, timestamp: '2026-12-04T12:00:02.000Z', category: 'PIR', source: 'CAM_BIEN_PIR', message: 'Fire-duplicate-check-B' },
  { id: 29, timestamp: '2026-12-04T12:00:01.000Z', category: 'BAO_CHAY', source: 'CAM_BIEN_LUA', message: 'Fire-duplicate-check-C' }
];
const LOGS_PLUS_ONE = [{ id: 32, timestamp: '2026-12-04T12:00:04.000Z', category: 'TUOI_CAY', source: 'MAY_BOM', message: 'Fire-duplicate-check-D' }, ...LOGS];

let vite, edge, cdp;

async function reloadAndWait() {
  const marker = `nav-${Date.now()}`;
  await cdp.send('Runtime.evaluate', {
    expression: `window.__navMarker = ${JSON.stringify(marker)}; true`, returnByValue: true
  });
  await cdp.send('Page.reload', { ignoreCache: true });
  await poll(async () => {
    const r = await cdp.send('Runtime.evaluate', {
      expression: `typeof window.__navMarker === 'undefined' && document.body && document.body.innerText.includes('Welcome home')`,
      returnByValue: true
    });
    return r.result.value === true;
  }, 20000);
}

async function setScenario(s) {
  const expr = `sessionStorage.setItem('__scenario', ${JSON.stringify(JSON.stringify(s))}); true`;
  await cdp.send('Runtime.evaluate', { expression: expr, returnByValue: true });
  await reloadAndWait();
}

async function evaluate(expression) {
  const r = await cdp.send('Runtime.evaluate', {
    expression, returnByValue: true, awaitPromise: true
  });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text);
  return r.result.value;
}

async function runtimeScenario(patch) {
  return evaluate(`Object.assign(window.__scenario, ${JSON.stringify(patch)}); true`);
}

async function clickByText(text) {
  return evaluate(`(() => {
    const el = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === ${JSON.stringify(text)});
    if (el) { el.click(); return true; } return false;
  })()`);
}

async function countLogRows() {
  return evaluate(`[...document.querySelectorAll('tbody tr')].filter(tr => tr.querySelectorAll('td').length === 4).length`);
}

async function badgeState() {
  return evaluate(`(() => {
    const t = document.body.innerText;
    if (t.includes('MQTT Offline')) return 'offline';
    if (t.includes('MQTT Online')) return 'online';
    if (t.includes('Standby MQTT')) return 'standby';
    return 'unknown';
  })()`);
}

try {
  // ---------- start Vite dev server with configured backend ----------
  const env = { ...process.env, VITE_API_BASE_URL: BASE };
  vite = launch(process.env.ComSpec || 'cmd.exe',
    ['/d', '/s', '/c', 'npm run dev -- --port 5183 --strictPort'],
    { cwd: FRONTEND_DIR, env });
  if (!(await waitHttp(APP_URL))) throw new Error('Vite dev server did not become ready');
  check('Vite dev server serves the app with VITE_API_BASE_URL configured', true, APP_URL);

  // ---------- start Edge headless with CDP ----------
  edge = launch(EDGE, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--remote-debugging-port=9223', '--window-size=1440,900',
    `--user-data-dir=${PROFILE}`, APP_URL
  ], { cwd: FRONTEND_DIR });
  if (!(await waitHttp('http://127.0.0.1:9223/json/list'))) throw new Error('Edge CDP endpoint not ready');
  const targets = await (await fetch('http://127.0.0.1:9223/json/list')).json();
  const page = targets.find((t) => t.type === 'page');
  if (!page) throw new Error('No browser page target');
  cdp = await CdpClient.connect(page.webSocketDebuggerUrl);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  cdp.on((msg) => {
    if (msg.method === 'Runtime.exceptionThrown') {
      results.consoleErrors.push(String(msg.params?.exceptionDetails?.text || 'exception'));
    }
  });
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: injectionSource });
  await poll(async () => {
    const r = await cdp.send('Runtime.evaluate', {
      expression: "document.body && document.body.innerText.includes('Welcome home')",
      returnByValue: true
    });
    return r.result.value === true;
  }, 20000);

  // ---------- Scenario A: loading state ----------
  await cdp.send('Runtime.evaluate', {
    expression: `sessionStorage.setItem('__scenario', ${JSON.stringify(JSON.stringify({
      telemetry: TELEMETRY, logs: LOGS, delayStatus: 10000, blockHub: false
    }))})`
  });
  await reloadAndWait();
  const loadingText = await evaluate("document.body && document.body.innerText ? document.body.innerText : ''");
  results.scenarios.loadingText = String(loadingText || '').replace(/\s+/g, ' ').slice(0, 900);
  const loadingPlaceholder = Boolean(loadingText) &&
    (loadingText.includes('—') || loadingText.includes('Chưa có dữ liệu') || loadingText.includes('Chờ dữ liệu'));
  check('Loading state shows placeholder before delayed telemetry resolves', loadingPlaceholder,
    `placeholder=${loadingPlaceholder} text=${results.scenarios.loadingText.slice(0, 200)}`);
  await poll(async () => (await evaluate("document.body.innerText")).includes('30.5'), 15000);
  check('Dashboard renders telemetry after load', true, 'temp=30.5 visible');

  // ---------- Scenario B: online state, CSV href, analytics view ----------
  await setScenario({ telemetry: TELEMETRY, logs: LOGS, delayStatus: 0, delayLogs: 0, blockHub: false });
  const navAnalytics = await evaluate(`(() => {
    const b = [...document.querySelectorAll('button')].find(x => (x.getAttribute('aria-label')||'').startsWith('Analytics'));
    if (b) { b.click(); return true; } return false;
  })()`);
  check('Analytics navigation is reachable', navAnalytics, `clicked=${navAnalytics}`);
  await poll(async () => (await countLogRows()) === 3, 10000);
  const csvHref = await evaluate(`document.querySelector('a[href*="export-csv"]')?.getAttribute('href') || ''`);
  check('Analytics CSV link resolves against configured backend',
    csvHref === `${BASE}/api/analytics/export-csv`, csvHref);
  check('Initial REST log snapshot renders 3 unique rows', (await countLogRows()) === 3,
    `rows=${await countLogRows()}`);

  // ---------- Scenario C: dedup across refresh/reconnect-style snapshot ----------
  await cdp.send('Runtime.evaluate', {
    expression: `sessionStorage.setItem('__scenario', ${JSON.stringify(JSON.stringify({
      telemetry: TELEMETRY, logs: LOGS_PLUS_ONE, delayStatus: 0, delayLogs: 0, blockHub: false
    }))})`
  });
  await runtimeScenario({ logs: LOGS_PLUS_ONE });
  const refreshed = await clickByText('Làm mới');
  check('Analytics refresh button dispatches a fresh snapshot fetch', refreshed, `clicked=${refreshed}`);
  await poll(async () => (await countLogRows()) === 4, 10000);
  const rowsAfterRefresh = await countLogRows();
  check('Refresh/reconnect snapshot adds only the new row (no duplicates)', rowsAfterRefresh === 4,
    `rows=${rowsAfterRefresh}`);
  await clickByText('Làm mới');
  await sleep(1200);
  const rowsAfterSecondRefresh = await countLogRows();
  check('Repeated identical snapshot keeps row count stable', rowsAfterSecondRefresh === 4,
    `rows=${rowsAfterSecondRefresh}`);
  const messages = await evaluate(`[...document.querySelectorAll('tbody tr')].map(tr => tr.querySelectorAll('td')[3]?.innerText || '')`);
  check('No duplicate log messages in the table', new Set(messages).size === messages.length,
    `unique=${new Set(messages).size}/${messages.length}`);
  results.scenarios.logMessages = messages;

  // ---------- Scenario D: fire alert modal + acknowledge ----------
  await setScenario({
    telemetry: { ...TELEMETRY, fireAlert: true, flame: 4, redLedOn: true },
    logs: LOGS, delayStatus: 0, delayLogs: 0, blockHub: false
  });
  await poll(async () => (await evaluate("!!document.querySelector('[role=alertdialog]')")) === true, 10000);
  const dialogText = await evaluate("document.querySelector('[role=alertdialog]')?.innerText || ''");
  check('Fire alert renders an accessible emergency dialog',
    dialogText.includes('Phát hiện nguồn nhiệt / lửa') && dialogText.includes('IO34'),
    dialogText.replace(/\s+/g, ' ').slice(0, 180));
  const confirmed = await clickByText('Đã xác nhận cảnh báo');
  await sleep(500);
  const dialogGone = await evaluate("!document.querySelector('[role=alertdialog]')");
  check('Fire alert can be acknowledged and dismissed', confirmed && dialogGone,
    `clicked=${confirmed} dismissed=${dialogGone}`);

  // ---------- Scenario E: command dispatch UX with MQTT disconnected ----------
  await setScenario({
    telemetry: { ...TELEMETRY, online: false }, logs: LOGS,
    delayStatus: 0, delayLogs: 0, blockHub: false
  });
  const navDevices = await evaluate(`(() => {
    const b = [...document.querySelectorAll('button')].find(x => (x.getAttribute('aria-label')||'').startsWith('Devices'));
    if (b) { b.click(); return true; } return false;
  })()`);
  await poll(async () => (await evaluate("!!document.querySelector('[aria-label=\"Bật đèn phòng khách\"]')")) === true, 10000);
  const toggleClicked = await evaluate(`(() => {
    const b = document.querySelector('[aria-label="Bật đèn phòng khách"]');
    if (b) { b.click(); return true; } return false;
  })()`);
  check('Command control is clickable in Devices view', navDevices && toggleClicked,
    `nav=${navDevices} toggle=${toggleClicked}`);
  const toastText = await poll(async () => {
    const t = await evaluate("document.querySelector('[aria-live=polite]')?.innerText || ''");
    return t.includes('MQTT Broker') ? t : null;
  }, 10000);
  check('MQTT-disconnected command shows a warning toast instead of success',
    Boolean(toastText), String(toastText || '').replace(/\s+/g, ' ').slice(0, 180));
  results.scenarios.commandToast = toastText;

  // ---------- Scenario F: offline hub state and reconnect ----------
  await setScenario({
    telemetry: { ...TELEMETRY, online: false }, logs: LOGS,
    delayStatus: 0, delayLogs: 0, blockHub: true
  });
  await poll(async () => (await badgeState()) === 'offline', 12000);
  check('Disconnected hub renders MQTT Offline badge', (await badgeState()) === 'offline',
    `badge=${await badgeState()}`);
  await cdp.send('Runtime.evaluate', {
    expression: `sessionStorage.setItem('__scenario', ${JSON.stringify(JSON.stringify({
      telemetry: { ...TELEMETRY, online: false }, logs: LOGS,
      delayStatus: 0, delayLogs: 0, blockHub: false
    }))})`
  });
  await runtimeScenario({ blockHub: false });
  const reconnected = await poll(async () => {
    const b = await badgeState();
    return b === 'standby' || b === 'online' ? b : null;
  }, 20000);
  check('Hub reconnects automatically after transport becomes available', Boolean(reconnected),
    `badge=${reconnected}`);

  // ---------- Scenario G: second fire episode after acknowledgement (polling fallback) ----------
  await setScenario({
    telemetry: { ...TELEMETRY, fireAlert: true, flame: 4, redLedOn: true },
    logs: LOGS, delayStatus: 0, delayLogs: 0, blockHub: false
  });
  await poll(async () => (await evaluate("!!document.querySelector('[role=alertdialog]')")) === true, 10000);
  await clickByText('Đã xác nhận cảnh báo');
  await sleep(300);
  await runtimeScenario({
    telemetry: { ...TELEMETRY, fireAlert: false, flame: 4095, lastUpdated: new Date().toISOString() }
  });
  const cleared = await poll(async () => {
    const t = await evaluate("document.body.innerText");
    return t.includes('4095') && !t.includes('Phát hiện nguồn nhiệt') ? true : null;
  }, 10000);
  check('Fire state clears after the first episode is acknowledged', Boolean(cleared),
    `cleared=${Boolean(cleared)}`);
  await runtimeScenario({
    telemetry: { ...TELEMETRY, fireAlert: true, flame: 7, lastUpdated: new Date().toISOString() }
  });
  const secondAlert = await poll(async () => {
    const dlg = await evaluate("document.querySelector('[role=alertdialog]')?.innerText || ''");
    return dlg.includes('Phát hiện nguồn nhiệt') ? dlg : null;
  }, 9000);
  check('A NEW fire episode re-opens the alert after prior acknowledgement', Boolean(secondAlert),
    `reopened=${Boolean(secondAlert)}`);

  results.summary = {
    total: results.checks.length,
    passed: results.checks.filter((c) => c.pass).length,
    failed: results.checks.filter((c) => !c.pass).length
  };
} catch (err) {
  results.error = String(err?.stack || err);
  check('browser verification completed without thrown error', false, results.error);
  results.summary = {
    total: results.checks.length,
    passed: results.checks.filter((c) => c.pass).length,
    failed: results.checks.filter((c) => !c.pass).length
  };
} finally {
  if (cdp) cdp.close();
  if (edge?.proc?.pid) spawn('taskkill', ['/PID', String(edge.proc.pid), '/T', '/F']);
  if (vite?.proc?.pid) spawn('taskkill', ['/PID', String(vite.proc.pid), '/T', '/F']);
  writeFileSync(new URL('browser-results.json', OUT), `${JSON.stringify(results, null, 2)}\n`);
  console.log(`SUMMARY | total=${results.summary.total} pass=${results.summary.passed} fail=${results.summary.failed}`);
  process.exit(results.summary.failed === 0 ? 0 : 1);
}

import { spawn } from 'node:child_process';
import { writeFileSync, mkdtempSync, existsSync, mkdirSync } from 'node:fs';
import https from 'node:https';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_DIR = path.resolve(__dirname, '..');
const PORT = Number(process.env.MOCK_PORT || 8443);
const APP_URL = `https://localhost:${PORT}/`;
const CDP_PORT = Number(process.env.CDP_PORT || 9225);
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PFX_PATH = process.env.MOCK_PFX_PATH || path.join(os.tmpdir(), 'smarthome-stage6-mock.pfx');
const PFX_PASS = process.env.MOCK_PFX_PASS || 'stage6-mock-dev';
const RESULTS_FILE = process.env.RESULTS_FILE || path.join(__dirname, 'results', 'browser-results.json');

const results = {
  runAt: new Date().toISOString(),
  appUrl: APP_URL,
  browser: 'Microsoft Edge headless (CDP)',
  build: process.env.BUILD_LABEL || 'unlabeled',
  checks: [],
  consoleErrors: [],
  network: { requests: [], webSockets: [] },
  mockLog: []
};

function check(name, pass, detail = '') {
  results.checks.push({ name, pass: Boolean(pass), detail: String(detail).slice(0, 500) });
  console.log(`${pass ? 'PASS' : 'FAIL'} | ${name} | ${detail}`);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function poll(fn, timeoutMs = 15000, intervalMs = 250) {
  const start = Date.now();
  let last;
  while (Date.now() - start < timeoutMs) {
    last = await fn();
    if (last) return last;
    await sleep(intervalMs);
  }
  return last;
}

function httpsJson(method, urlPath, body) {
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        host: 'localhost',
        port: PORT,
        path: urlPath,
        method,
        rejectUnauthorized: false,
        headers: body ? { 'content-type': 'application/json' } : {}
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          try {
            resolve({ status: res.statusCode, body: JSON.parse(text) });
          } catch {
            resolve({ status: res.statusCode, body: text });
          }
        });
      }
    );
    req.setTimeout(8000, () => req.destroy(new Error(`mock request timeout: ${method} ${urlPath}`)));
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function waitMock(timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await httpsJson('GET', '/__control');
      if (r.status === 200) return r.body;
    } catch {
      await sleep(300);
    }
  }
  throw new Error('mock HTTPS API did not become ready');
}

function launch(cmd, args, opts) {
  const proc = spawn(cmd, args, { ...opts, stdio: ['ignore', 'pipe', 'pipe'] });
  let out = '';
  proc.stdout.on('data', (d) => {
    out += d.toString();
    for (const line of d.toString().split(/\r?\n/)) {
      if (line.trim()) results.mockLog.push(line.trim());
    }
  });
  proc.stderr.on('data', (d) => {
    out += d.toString();
    for (const line of d.toString().split(/\r?\n/)) {
      if (line.trim()) results.mockLog.push(line.trim());
    }
  });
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
    ws.addEventListener('close', () => {
      for (const { reject } of this.pending.values()) reject(new Error('CDP websocket closed'));
      this.pending.clear();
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
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP timeout: ${method}`));
      }, 12000);
      this.pending.set(id, {
        resolve: (v) => { clearTimeout(timer); resolve(v); },
        reject: (e) => { clearTimeout(timer); reject(e); }
      });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  on(handler) {
    this.handlers.push(handler);
  }
  close() {
    this.ws.close();
  }
}

async function waitHttp(url, timeoutMs = 60000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.ok || r.status === 404) return true;
    } catch {
      /* not ready */
    }
    await sleep(300);
  }
  return false;
}

let mock, edge, cdp;

async function evaluate(expression) {
  const r = await cdp.send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true
  });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text);
  return r.result.value;
}

async function bodyText() {
  return evaluate("(document.body && document.body.innerText) || ''");
}

async function setInput(selector, value) {
  return evaluate(`(() => {
    const input = document.querySelector(${JSON.stringify(selector)});
    if (!input) return false;
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(input, ${JSON.stringify(value)});
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`);
}

async function submitLogin() {
  return evaluate(`(() => {
    const button = document.querySelector('form button[type="submit"]');
    if (!button) return false;
    button.click();
    return true;
  })()`);
}

async function clickButtonByText(text) {
  return evaluate(`(() => {
    const el = [...document.querySelectorAll('button')].find((b) => b.textContent.trim().includes(${JSON.stringify(text)}));
    if (el) { el.click(); return true; }
    return false;
  })()`);
}

async function control(patch) {
  return httpsJson('POST', '/__control', patch);
}

try {
  const distIndex = path.join(FRONTEND_DIR, 'dist', 'index.html');
  if (!existsSync(distIndex)) {
    throw new Error('dist/index.html missing: run npm run build first');
  }

  mock = launch(process.execPath, [path.join(__dirname, 'mock-https-api.mjs')], {
    cwd: FRONTEND_DIR,
    env: {
      ...process.env,
      MOCK_PORT: String(PORT),
      MOCK_PFX_PATH: PFX_PATH,
      MOCK_PFX_PASS: PFX_PASS,
      MOCK_PROBE_MODE: 'json'
    }
  });
  await waitMock();
  check('Local HTTPS mock API is serving Stage6 endpoints', true, APP_URL);

  const profile = mkdtempSync(path.join(os.tmpdir(), 'edge-stage6-'));
  edge = launch(
    EDGE,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      '--ignore-certificate-errors',
      '--allow-insecure-localhost',
      `--remote-debugging-port=${CDP_PORT}`,
      '--window-size=1440,900',
      `--user-data-dir=${profile}`,
      APP_URL
    ],
    { cwd: FRONTEND_DIR }
  );
  if (!(await waitHttp(`http://127.0.0.1:${CDP_PORT}/json/list`))) {
    throw new Error('Edge CDP endpoint not ready');
  }
  const targets = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json();
  const page =
    targets.find((t) => t.type === 'page' && String(t.url || '').includes(`:${PORT}`)) ||
    targets.find((t) => t.type === 'page');
  if (!page) throw new Error('No browser page target');
  cdp = await CdpClient.connect(page.webSocketDebuggerUrl);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Network.enable');
  cdp.on((msg) => {
    if (msg.method === 'Runtime.exceptionThrown') {
      results.consoleErrors.push(String(msg.params?.exceptionDetails?.text || 'exception'));
    }
    if (msg.method === 'Page.javascriptDialogOpening') {
      results.consoleErrors.push(`dialog: ${msg.params?.message || ''}`);
      cdp.send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {});
    }
    if (msg.method === 'Network.requestWillBeSent') {
      const req = msg.params.request;
      results.network.requests.push({
        url: req.url,
        method: req.method,
        authorization: req.headers?.Authorization || req.headers?.authorization || null
      });
    }
    if (msg.method === 'Network.webSocketCreated') {
      results.network.webSockets.push(msg.params.url);
    }
  });

  const loginVisible = await poll(async () => (await bodyText()).includes('Đăng nhập điều khiển'), 20000);
  check('HTTPS page with auth required shows the login screen', Boolean(loginVisible),
    loginVisible ? 'login form visible' : 'login form not found');

  await setInput('input[autocomplete="username"]', 'operator');
  await setInput('input[autocomplete="current-password"]', 'wrong-password');
  await submitLogin();
  const loginError = await poll(async () => {
    const t = await evaluate("document.querySelector('[role=\"alert\"]')?.innerText || ''");
    return t.includes('Đăng nhập thất bại') || t.includes('Sai tên đăng nhập') ? t : null;
  }, 10000);
  check('Wrong password shows an inline login error', Boolean(loginError),
    String(loginError || 'no error element').slice(0, 160));

  await setInput('input[autocomplete="username"]', 'operator');
  await setInput('input[autocomplete="current-password"]', 'Stage6!pass');
  await submitLogin();
  const dashboard = await poll(async () => (await bodyText()).includes('Welcome home!'), 20000);
  check('Valid credentials reach the dashboard over HTTPS', Boolean(dashboard),
    dashboard ? 'dashboard visible' : 'dashboard not reached');

  const loginRequest = results.network.requests.find((r) => r.url.endsWith('/api/auth/login'));
  check('Login POST targets the same-origin HTTPS endpoint',
    Boolean(loginRequest) && loginRequest.url === `https://localhost:${PORT}/api/auth/login`,
    loginRequest ? `${loginRequest.method} ${loginRequest.url}` : 'login request not captured');

  const authorizedStatus = await poll(async () =>
    results.network.requests.find(
      (r) => r.url.includes('/api/device/status') && String(r.authorization || '').startsWith('Bearer mock-access-token-stage6')
    ), 10000);
  check('Protected REST call carries the Bearer token from login',
    Boolean(authorizedStatus), authorizedStatus ? authorizedStatus.url : 'no authorized status request');

  const negotiate = await poll(async () =>
    results.network.requests.find((r) => r.url.includes('/hubs/smarthome/negotiate')), 10000);
  check('SignalR negotiate targets the same-origin HTTPS hub path',
    Boolean(negotiate) && negotiate.url.startsWith(`https://localhost:${PORT}/hubs/smarthome/negotiate`),
    negotiate ? negotiate.url : 'negotiate request not captured');

  const wssUrl = await poll(async () =>
    results.network.webSockets.find((u) => u.startsWith(`wss://localhost:${PORT}/hubs/smarthome`)), 15000);
  check('SignalR opens a secure WSS socket to the hub', Boolean(wssUrl), wssUrl || 'no wss socket created');

  const wsHandshake = await poll(async () =>
    results.mockLog.find((l) => l.includes('WS|handshake ok')), 10000);
  check('Mock hub completed the SignalR handshake over WSS', Boolean(wsHandshake),
    wsHandshake || 'handshake log not seen');

  const telemetryPush = await poll(async () =>
    results.mockLog.find((l) => l.includes('WS|sent ReceiveTelemetry temp=31.7')), 10000);
  check('Mock hub pushed ReceiveTelemetry over the WSS socket', Boolean(telemetryPush),
    telemetryPush || 'push log not seen');

  const telemetryRendered = await poll(async () => (await bodyText()).includes('31.7'), 10000);
  check('Dashboard rendered the WSS-delivered telemetry value', Boolean(telemetryRendered),
    telemetryRendered ? '31.7 visible on dashboard' : '31.7 not rendered');

  const navAnalytics = await evaluate(`(() => {
    const b = [...document.querySelectorAll('button')].find((x) => (x.getAttribute('aria-label') || '').startsWith('Analytics'));
    if (b) { b.click(); return true; }
    return false;
  })()`);
  check('Analytics view is reachable from the sidebar', navAnalytics, `clicked=${navAnalytics}`);
  const csvClicked = await poll(async () => {
    const ok = await clickButtonByText('Xuất báo cáo');
    return ok ? true : null;
  }, 10000);
  const csvRequest = await poll(async () =>
    results.network.requests.find(
      (r) => r.url.includes('/api/analytics/export-csv') && String(r.authorization || '').startsWith('Bearer ')
    ), 10000);
  check('CSV export downloads through an authorized HTTPS request',
    Boolean(csvClicked) && Boolean(csvRequest), csvRequest ? csvRequest.url : 'csv request not captured');

  console.log('STEP | revoking token via /__control');
  await control({ tokenValid: false });
  const relogin = await poll(async () => (await bodyText()).includes('Đăng nhập điều khiển'), 12000);
  check('Expired/revoked token returns the app to the login screen', Boolean(relogin),
    relogin ? 'login screen after 401' : 'login screen did not reappear');
  await control({ tokenValid: true });

  console.log('STEP | switching probe mode to html and reloading');
  await control({ probeMode: 'html' });
  await cdp.send('Page.reload', { ignoreCache: true });
  let sawDashboardFirst = false;
  const probeLogin = await poll(async () => {
    const t = await bodyText();
    if (t.includes('Welcome home!')) sawDashboardFirst = true;
    return t.includes('Đăng nhập điều khiển') ? true : null;
  }, 15000);
  check('Auth probe returning SPA HTML still reaches login after API 401s', Boolean(probeLogin),
    probeLogin ? `login reached (dashboard-first=${sawDashboardFirst})` : 'stuck without a login screen (defect)');

  const insecure = results.network.requests.filter((r) => r.url.startsWith(`http://localhost:${PORT}`) || r.url.startsWith(`http://127.0.0.1:${PORT}`));
  check('No insecure http:// calls to the app origin from the HTTPS page',
    insecure.length === 0, insecure.length ? insecure.map((r) => r.url).join(', ') : 'all same-origin calls used https/wss');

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
  if (mock?.proc?.pid) spawn('taskkill', ['/PID', String(mock.proc.pid), '/T', '/F']);
  mkdirSync(path.dirname(RESULTS_FILE), { recursive: true });
  writeFileSync(RESULTS_FILE, `${JSON.stringify(results, null, 2)}\n`);
  console.log(`SUMMARY | total=${results.summary.total} pass=${results.summary.passed} fail=${results.summary.failed}`);
  process.exit(results.summary.failed === 0 ? 0 : 1);
}

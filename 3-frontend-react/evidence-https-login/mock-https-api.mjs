import https from 'node:https';
import { readFileSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(FRONTEND_DIR, 'dist');
const PORT = Number(process.env.MOCK_PORT || 8443);
const PFX_PATH = process.env.MOCK_PFX_PATH || path.join(os.tmpdir(), 'smarthome-stage6-mock.pfx');
const PFX_PASS = process.env.MOCK_PFX_PASS || '';
const VALID_TOKEN = 'mock-access-token-stage6';
const VALID_USER = 'operator';
const VALID_PASS = 'Stage6!pass';

const state = {
  tokenValid: true,
  probeMode: process.env.MOCK_PROBE_MODE || 'json',
  telemetry: {
    temp: 30.5,
    hum: 65.0,
    soil: 52,
    flame: 4095,
    fireAlert: false,
    pir: false,
    pirLocked: false,
    rain: false,
    servoAngle: 15,
    servoMode: 'AUTO',
    lightOn: false,
    redLedOn: false,
    pumpOn: false,
    pumpLocked: false,
    pumpCount: 0,
    online: true,
    lastUpdated: new Date().toISOString()
  }
};

const WSS_TELEMETRY = {
  ...state.telemetry,
  temp: 31.7,
  lastUpdated: new Date().toISOString()
};

const SUMMARY = {
  maxTemp: 34.2,
  minTemp: 24.1,
  avgTemp: 29.8,
  avgHum: 66.4,
  avgSoil: 48.2,
  totalPumpRuns: 12,
  estimatedWaterMl: 30000,
  totalPirDetections: 8,
  totalRainEvents: 3,
  totalFireAlerts: 1
};

const HISTORY = Array.from({ length: 5 }, (_, i) => ({
  timestamp: new Date(Date.now() - (5 - i) * 60000).toISOString(),
  temp: 29 + i * 0.4,
  hum: 64 - i,
  soil: 46 + i
}));

const LOGS = [
  { id: 3, timestamp: new Date(Date.now() - 120000).toISOString(), category: 'BAO_CHAY', source: 'CAM_BIEN_LUA', message: 'Cảnh báo cháy mô phỏng' },
  { id: 2, timestamp: new Date(Date.now() - 240000).toISOString(), category: 'TUOI_CAY', source: 'MAY_BOM', message: 'Tưới cây mô phỏng' },
  { id: 1, timestamp: new Date(Date.now() - 360000).toISOString(), category: 'PIR', source: 'CAM_BIEN_PIR', message: 'Phát hiện chuyển động mô phỏng' }
];

const CSV_BODY =
  '﻿' +
  'Nhiet do,Cong do am,Khoi luong dat,Thoi gian\r\n' +
  HISTORY.map((h) => `${h.temp},${h.hum},${h.soil},${h.timestamp}`).join('\r\n') +
  '\r\n';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};

function sendJson(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function isAuthorized(req) {
  if (!state.tokenValid) return false;
  const header = req.headers.authorization || '';
  return header === `Bearer ${VALID_TOKEN}`;
}

async function handleApi(req, res, url) {
  const p = url.pathname;

  if (p === '/__control') {
    if (req.method === 'GET') {
      sendJson(res, 200, { tokenValid: state.tokenValid, probeMode: state.probeMode });
      return;
    }
    if (req.method === 'POST') {
      const body = JSON.parse((await readBody(req)) || '{}');
      if (typeof body.tokenValid === 'boolean') state.tokenValid = body.tokenValid;
      if (body.probeMode === 'json' || body.probeMode === 'html') state.probeMode = body.probeMode;
      sendJson(res, 200, { ok: true, tokenValid: state.tokenValid, probeMode: state.probeMode });
      return;
    }
    sendJson(res, 405, { error: 'Method Not Allowed' });
    return;
  }

  if (p === '/api/auth/login' && req.method === 'POST') {
    const body = JSON.parse((await readBody(req)) || '{}');
    if (body.username === VALID_USER && body.password === VALID_PASS) {
      sendJson(res, 200, {
        accessToken: VALID_TOKEN,
        tokenType: 'Bearer',
        expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
        role: 'operator'
      });
      return;
    }
    sendJson(res, 401, { error: 'Sai tên đăng nhập hoặc mật khẩu' });
    return;
  }

  if (p === '/api/system/info') {
    if (state.probeMode === 'html') {
      serveStatic(res, '/index.html');
      return;
    }
    sendJson(res, 200, {
      authRequired: true,
      environment: 'Production',
      lanIpAddress: '192.168.1.119'
    });
    return;
  }

  if (!isAuthorized(req)) {
    sendJson(res, 401, { error: 'Yêu cầu đăng nhập: token không hợp lệ hoặc đã hết hạn' });
    return;
  }

  if (p === '/api/device/status' && req.method === 'GET') {
    sendJson(res, 200, state.telemetry);
    return;
  }
  if (p === '/api/device/connection' && req.method === 'GET') {
    sendJson(res, 200, {
      brokerConnected: true,
      brokerHost: 'broker.emqx.io',
      brokerPort: 8883,
      telemetryTopic: 'smarthome/khoa2026/telemetry',
      commandTopic: 'smarthome/khoa2026/command',
      lastPacketReceived: new Date().toISOString()
    });
    return;
  }
  if (p === '/api/device/command' && req.method === 'POST') {
    await readBody(req);
    sendJson(res, 202, {
      success: true,
      brokerDelivered: true,
      deviceConfirmed: false,
      latestState: state.telemetry
    });
    return;
  }
  if (p === '/api/analytics/summary' && req.method === 'GET') {
    sendJson(res, 200, SUMMARY);
    return;
  }
  if (p === '/api/analytics/history' && req.method === 'GET') {
    const limit = Number(url.searchParams.get('limit') || 30);
    sendJson(res, 200, HISTORY.slice(-limit));
    return;
  }
  if (p === '/api/analytics/logs' && req.method === 'GET') {
    sendJson(res, 200, LOGS);
    return;
  }
  if (p === '/api/analytics/logs' && req.method === 'DELETE') {
    sendJson(res, 200, { success: true, logs: [], summary: SUMMARY });
    return;
  }
  if (p === '/api/analytics/export-csv' && req.method === 'GET') {
    res.writeHead(200, {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': 'attachment; filename="BaoCao_SmartHome_mock.csv"'
    });
    res.end(CSV_BODY);
    return;
  }

  sendJson(res, 404, { error: `Không tìm thấy endpoint ${p}` });
}

function serveStatic(res, pathname) {
  let rel = decodeURIComponent(pathname);
  if (rel === '/' || rel === '') rel = '/index.html';
  const filePath = path.resolve(path.join(DIST_DIR, rel));
  const insideDist = filePath === DIST_DIR || filePath.startsWith(DIST_DIR + path.sep);
  if (insideDist && existsSync(filePath) && statSync(filePath).isFile()) {
    const type = MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'content-type': type });
    res.end(readFileSync(filePath));
    return;
  }
  const index = path.join(DIST_DIR, 'index.html');
  if (existsSync(index)) {
    res.writeHead(200, { 'content-type': MIME['.html'] });
    res.end(readFileSync(index));
    return;
  }
  res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
  res.end('dist/index.html not found: run npm run build first');
}

const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

function encodeFrame(opcode, payload) {
  const data = Buffer.isBuffer(payload) ? payload : Buffer.from(payload, 'utf8');
  const len = data.length;
  let header;
  if (len < 126) {
    header = Buffer.from([0x80 | opcode, len]);
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | opcode;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | opcode;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, data]);
}

function signalRMessage(obj) {
  return encodeFrame(0x1, `${JSON.stringify(obj)}\x1e`);
}

function handleUpgrade(req, socket, head) {
  const url = new URL(req.url, `https://localhost:${PORT}`);
  if (url.pathname !== '/hubs/smarthome') {
    socket.destroy();
    return;
  }
  const token = url.searchParams.get('access_token');
  if (!state.tokenValid || token !== VALID_TOKEN) {
    socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n');
    socket.destroy();
    return;
  }
  const key = req.headers['sec-websocket-key'];
  if (!key) {
    socket.destroy();
    return;
  }
  const accept = crypto.createHash('sha1').update(key + WS_GUID).digest('base64');
  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\n' +
      'Upgrade: websocket\r\n' +
      'Connection: Upgrade\r\n' +
      `Sec-WebSocket-Accept: ${accept}\r\n` +
      '\r\n'
  );
  console.log(`WS|upgrade ${url.pathname}${url.search ? '?...' : ''}`);
  socket.on('error', () => {});

  let handshakeDone = false;
  let pushTimer = null;

  function pushTelemetry() {
    if (socket.destroyed) return;
    state.telemetry = { ...WSS_TELEMETRY, lastUpdated: new Date().toISOString() };
    WSS_TELEMETRY.lastUpdated = state.telemetry.lastUpdated;
    socket.write(signalRMessage({ type: 1, target: 'ReceiveTelemetry', arguments: [state.telemetry] }));
    console.log(`WS|sent ReceiveTelemetry temp=${state.telemetry.temp}`);
  }

  function cleanup() {
    if (pushTimer) clearInterval(pushTimer);
    pushTimer = null;
  }

  socket.on('close', cleanup);
  socket.on('end', cleanup);

  socket.__handleMessage = (text) => {
    for (const raw of text.split('\x1e')) {
      const msg = raw.trim();
      if (!msg) continue;
      let parsed;
      try {
        parsed = JSON.parse(msg);
      } catch {
        continue;
      }
      if (parsed.protocol === 'json' && !handshakeDone) {
        handshakeDone = true;
        socket.write(encodeFrame(0x1, '{}\x1e'));
        console.log('WS|handshake ok');
        setTimeout(pushTelemetry, 250);
        pushTimer = setInterval(pushTelemetry, 2000);
        continue;
      }
      if (parsed.type === 6) {
        socket.write(signalRMessage({ type: 6 }));
        continue;
      }
      if (parsed.type === 7) {
        socket.write(signalRMessage({ type: 7 }));
        socket.end();
        cleanup();
        return;
      }
    }
  };

  socket.on('data', (chunk) => onSocketData(socket, chunk));
  if (head && head.length) onSocketData(socket, head);
}

function onSocketData(socket, chunk) {
  if (socket.__buffer === undefined) socket.__buffer = Buffer.alloc(0);
  socket.__buffer = Buffer.concat([socket.__buffer, chunk]);
  for (;;) {
    const buf = socket.__buffer;
    if (buf.length < 2) return;
    const opcode = buf[0] & 0x0f;
    const masked = (buf[1] & 0x80) !== 0;
    let len = buf[1] & 0x7f;
    let offset = 2;
    if (len === 126) {
      if (buf.length < 4) return;
      len = buf.readUInt16BE(2);
      offset = 4;
    } else if (len === 127) {
      if (buf.length < 10) return;
      len = Number(buf.readBigUInt64BE(2));
      offset = 10;
    }
    const maskLen = masked ? 4 : 0;
    if (buf.length < offset + maskLen + len) return;
    let payload = buf.subarray(offset + maskLen, offset + maskLen + len);
    if (masked) {
      const mask = buf.subarray(offset, offset + 4);
      const unmasked = Buffer.allocUnsafe(len);
      for (let i = 0; i < len; i += 1) unmasked[i] = payload[i] ^ mask[i % 4];
      payload = unmasked;
    }
    socket.__buffer = buf.subarray(offset + maskLen + len);

    if (opcode === 0x8) {
      socket.write(encodeFrame(0x8, payload.subarray(0, 2)));
      socket.end();
      return;
    }
    if (opcode === 0x9) {
      socket.write(encodeFrame(0xa, payload));
      continue;
    }
    if (opcode === 0x1 && socket.__handleMessage) {
      socket.__handleMessage(payload.toString('utf8'));
    }
  }
}

const pfx = readFileSync(PFX_PATH);
const server = https.createServer({ pfx, passphrase: PFX_PASS }, (req, res) => {
  const url = new URL(req.url, `https://localhost:${PORT}`);
  if (url.pathname.startsWith('/api/') || url.pathname === '/__control') {
    handleApi(req, res, url).catch((err) => sendJson(res, 500, { error: String(err) }));
    return;
  }
  if (url.pathname.startsWith('/hubs/')) {
    if (url.pathname === '/hubs/smarthome/negotiate' && req.method === 'POST') {
      if (!isAuthorized(req)) {
        sendJson(res, 401, { error: 'Unauthorized' });
        return;
      }
      const connectionId = crypto.randomUUID();
      sendJson(res, 200, {
        negotiateVersion: 1,
        connectionId,
        connectionToken: connectionId,
        availableTransports: [{ transport: 'WebSockets', transferFormats: ['Text', 'Binary'] }]
      });
      return;
    }
    sendJson(res, 404, { error: 'Unknown hub endpoint' });
    return;
  }
  if (req.method === 'GET' || req.method === 'HEAD') {
    serveStatic(res, url.pathname);
    return;
  }
  sendJson(res, 405, { error: 'Method Not Allowed' });
});
server.on('upgrade', handleUpgrade);
server.listen(PORT, () => {
  console.log(`MOCK|listening https://localhost:${PORT} probeMode=${state.probeMode}`);
});

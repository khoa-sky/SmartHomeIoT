import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildApiUrl,
  clearEventLogs,
  createHubConnection,
  fetchAnalyticsSummary,
  fetchConnectionInfo,
  fetchDeviceStatus,
  fetchEventLogs,
  fetchSensorHistory,
  fetchServerRootInfo,
  getAccessToken,
  getExportCsvUrl,
  getServerRootUrl,
  getSignalRHubUrl,
  getWebAccessUrl,
  login,
  normalizeApiBaseUrl,
  resolveApiBaseUrl,
  sendDeviceCommand,
  setAccessToken
} from '../src/services/apiClient.js';

function createJsonMockFetch(payload = { ok: true }, status = 200, contentType = 'application/json') {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return {
      ok: status >= 200 && status < 300,
      status,
      headers: {
        get(name) {
          return name.toLowerCase() === 'content-type' ? contentType : null;
        }
      },
      async json() {
        return payload;
      }
    };
  };
  return { calls, fetchImpl };
}

test('login token is sent on protected REST calls and never added to the login payload', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return { ok: true, status: 200, json: async () => url.endsWith('/login') ? { accessToken: 'test-token' } : { online: true } };
  };
  try {
    const session = await login('operator', 'secret-password', { baseUrl: 'https://home.example.com', fetchImpl });
    setAccessToken(session.accessToken);
    await fetchDeviceStatus({ baseUrl: 'https://home.example.com', fetchImpl });
    assert.equal(calls[0].url, 'https://home.example.com/api/auth/login');
    assert.deepEqual(JSON.parse(calls[0].init.body), { username: 'operator', password: 'secret-password' });
    assert.equal(calls[0].init.headers.Authorization, undefined);
    assert.equal(calls[1].init.headers.Authorization, 'Bearer test-token');
  } finally {
    setAccessToken('');
  }
});

test('resolveApiBaseUrl preserves Vite dev proxy (same-origin relative paths) when VITE_API_BASE_URL is unset', () => {
  const baseUrl = resolveApiBaseUrl({
    env: { DEV: true, VITE_API_BASE_URL: undefined },
    location: {
      protocol: 'http:',
      hostname: 'localhost',
      port: '5173',
      origin: 'http://localhost:5173'
    }
  });

  assert.equal(baseUrl, '');
  assert.equal(buildApiUrl('/api/device/status', baseUrl), '/api/device/status');
  assert.equal(getSignalRHubUrl(baseUrl), '/hubs/smarthome');
  assert.equal(getServerRootUrl(baseUrl), '/api/system/info');
  assert.equal(getExportCsvUrl(baseUrl), '/api/analytics/export-csv');
});

test('resolveApiBaseUrl uses same-origin on HTTPS deployments without VITE_API_BASE_URL instead of http://<host>:5000', () => {
  const httpsLocation = {
    protocol: 'https:',
    hostname: 'smarthome.example.com',
    port: '',
    origin: 'https://smarthome.example.com'
  };

  const baseUrl = resolveApiBaseUrl({
    env: { DEV: false, VITE_API_BASE_URL: '' },
    location: httpsLocation
  });

  assert.equal(baseUrl, '');
  assert.equal(buildApiUrl('/api/device/status', baseUrl, httpsLocation), '/api/device/status');
  assert.equal(getSignalRHubUrl(baseUrl, httpsLocation), '/hubs/smarthome');
  assert.equal(getServerRootUrl(baseUrl, httpsLocation), '/api/system/info');
  assert.equal(getExportCsvUrl(baseUrl, httpsLocation), '/api/analytics/export-csv');
});

test('resolveApiBaseUrl normalizes explicit HTTPS VITE_API_BASE_URL, subpath, and same-origin tokens', () => {
  const httpsOrigin = {
    protocol: 'https:',
    hostname: 'web.smarthome.io',
    port: '',
    origin: 'https://web.smarthome.io'
  };

  assert.equal(
    resolveApiBaseUrl({
      env: { DEV: false, VITE_API_BASE_URL: '  https://api.smarthome.io/// ' },
      location: httpsOrigin
    }),
    'https://api.smarthome.io'
  );

  assert.equal(
    resolveApiBaseUrl({
      env: { DEV: false, VITE_API_BASE_URL: 'https://api.smarthome.io/v1/' },
      location: httpsOrigin
    }),
    'https://api.smarthome.io/v1'
  );

  assert.equal(
    resolveApiBaseUrl({
      env: { DEV: false, VITE_API_BASE_URL: '/gateway/' },
      location: httpsOrigin
    }),
    '/gateway'
  );

  assert.equal(
    resolveApiBaseUrl({
      env: { DEV: false, VITE_API_BASE_URL: '/' },
      location: httpsOrigin
    }),
    ''
  );

  assert.equal(
    resolveApiBaseUrl({
      env: { DEV: false, VITE_API_BASE_URL: 'same-origin' },
      location: httpsOrigin
    }),
    ''
  );
});

test('normalizeApiBaseUrl prevents Mixed Content when page is HTTPS and VITE_API_BASE_URL uses http://', () => {
  const httpsLocation = {
    protocol: 'https:',
    hostname: 'app.smarthome.io',
    port: '',
    origin: 'https://app.smarthome.io'
  };

  // Remote backend domain over http:// gets upgraded to https://
  assert.equal(
    normalizeApiBaseUrl('http://api.smarthome.io/', httpsLocation),
    'https://api.smarthome.io'
  );

  // Leftover localhost or same-host :5000 on an HTTPS origin falls back to same-origin ('')
  assert.equal(
    normalizeApiBaseUrl('http://localhost:5000', httpsLocation),
    ''
  );
  assert.equal(
    normalizeApiBaseUrl('http://app.smarthome.io:5000/', httpsLocation),
    ''
  );

  // Explicit http:// on an HTTP LAN origin remains intact
  const lanHttpLocation = {
    protocol: 'http:',
    hostname: '192.168.1.119',
    port: '3000',
    origin: 'http://192.168.1.119:3000'
  };
  assert.equal(
    normalizeApiBaseUrl('http://192.168.1.119:5000/', lanHttpLocation),
    'http://192.168.1.119:5000'
  );
});

test('normalizeApiBaseUrl rejects scheme-only bases and strips query/hash from the base', () => {
  const httpsLocation = {
    protocol: 'https:',
    hostname: 'app.example.com',
    origin: 'https://app.example.com'
  };

  assert.equal(normalizeApiBaseUrl('http://', httpsLocation), '');
  assert.equal(normalizeApiBaseUrl('https://', httpsLocation), '');
  assert.equal(normalizeApiBaseUrl('//', httpsLocation), '');

  assert.equal(
    normalizeApiBaseUrl('https://api.example.com/root?x=1', httpsLocation),
    'https://api.example.com/root'
  );
  assert.equal(
    normalizeApiBaseUrl('https://api.example.com/root#frag', httpsLocation),
    'https://api.example.com/root'
  );
  assert.equal(normalizeApiBaseUrl('/gateway/?x=1', httpsLocation), '/gateway');
});

test('buildApiUrl never appends an endpoint after a base query string and keeps path queries intact', () => {
  const httpsLocation = {
    protocol: 'https:',
    hostname: 'app.example.com',
    origin: 'https://app.example.com'
  };

  assert.equal(
    buildApiUrl('/api/device/status', 'https://api.example.com/root?x=1', httpsLocation),
    'https://api.example.com/root/api/device/status'
  );
  assert.equal(
    buildApiUrl('/hubs/smarthome', '/gateway/?token=abc', httpsLocation),
    '/gateway/hubs/smarthome'
  );
  assert.equal(
    getSignalRHubUrl('https://api.example.com/root?x=1', httpsLocation),
    'https://api.example.com/root/hubs/smarthome'
  );
  assert.equal(
    buildApiUrl('/api/analytics/history?limit=25', 'https://api.example.com', httpsLocation),
    'https://api.example.com/api/analytics/history?limit=25'
  );
});

test('REST endpoints, SignalR hub, root info, and CSV export all share the exact configured base URL', async () => {
  const configuredBase = resolveApiBaseUrl({
    env: { DEV: false, VITE_API_BASE_URL: 'https://iot-api.example.com/edge/' },
    location: {
      protocol: 'https:',
      hostname: 'dashboard.example.com',
      port: '',
      origin: 'https://dashboard.example.com'
    }
  });

  assert.equal(configuredBase, 'https://iot-api.example.com/edge');

  const { calls, fetchImpl } = createJsonMockFetch({
    success: true,
    brokerDelivered: true,
    lanIpAddress: '192.168.1.55'
  });

  await fetchServerRootInfo({ baseUrl: configuredBase, fetchImpl });
  await fetchDeviceStatus({ baseUrl: configuredBase, fetchImpl });
  await fetchConnectionInfo({ baseUrl: configuredBase, fetchImpl });
  await sendDeviceCommand('LIGHT', 'ON', { baseUrl: configuredBase, fetchImpl });
  await fetchAnalyticsSummary({ baseUrl: configuredBase, fetchImpl });
  await fetchSensorHistory(25, { baseUrl: configuredBase, fetchImpl });
  await fetchEventLogs('BAO_CHAY', 50, 'lua', { baseUrl: configuredBase, fetchImpl });
  await clearEventLogs({ baseUrl: configuredBase, fetchImpl });

  const requestedUrls = calls.map((c) => c.url);
  assert.deepEqual(requestedUrls, [
    'https://iot-api.example.com/edge/api/system/info',
    'https://iot-api.example.com/edge/api/device/status',
    'https://iot-api.example.com/edge/api/device/connection',
    'https://iot-api.example.com/edge/api/device/command',
    'https://iot-api.example.com/edge/api/analytics/summary',
    'https://iot-api.example.com/edge/api/analytics/history?limit=25',
    'https://iot-api.example.com/edge/api/analytics/logs?category=BAO_CHAY&limit=50&keyword=lua',
    'https://iot-api.example.com/edge/api/analytics/logs'
  ]);

  assert.equal(
    getExportCsvUrl(configuredBase),
    'https://iot-api.example.com/edge/api/analytics/export-csv'
  );
  assert.equal(
    getSignalRHubUrl(configuredBase),
    'https://iot-api.example.com/edge/hubs/smarthome'
  );

  const hubConn = createHubConnection({ baseUrl: configuredBase });
  assert.equal(hubConn.baseUrl, 'https://iot-api.example.com/edge/hubs/smarthome');
});

test('same-origin base URL routes REST, SignalR hub, root info, and CSV export without port 5000 leak', async () => {
  const httpsLocation = {
    protocol: 'https:',
    hostname: 'home.example.com',
    port: '',
    origin: 'https://home.example.com'
  };
  const sameOriginBase = resolveApiBaseUrl({
    env: { DEV: false, VITE_API_BASE_URL: undefined },
    location: httpsLocation
  });

  const { calls, fetchImpl } = createJsonMockFetch({ ok: true });
  await fetchServerRootInfo({ baseUrl: sameOriginBase, fetchImpl });
  await fetchDeviceStatus({ baseUrl: sameOriginBase, fetchImpl });
  await fetchEventLogs('ALL', 120, '', { baseUrl: sameOriginBase, fetchImpl });

  assert.deepEqual(
    calls.map((c) => c.url),
    [
      '/api/system/info',
      '/api/device/status',
      '/api/analytics/logs?category=ALL&limit=120'
    ]
  );
  assert.equal(getExportCsvUrl(sameOriginBase, httpsLocation), '/api/analytics/export-csv');
  assert.equal(getSignalRHubUrl(sameOriginBase, httpsLocation), '/hubs/smarthome');

  const hubConn = createHubConnection({ baseUrl: sameOriginBase, location: httpsLocation });
  assert.equal(hubConn.baseUrl, 'https://home.example.com/hubs/smarthome');
});

test('fetchServerRootInfo returns null gracefully when info endpoint serves HTML instead of JSON', async () => {
  const htmlFetch = async () => ({
    ok: true,
    status: 200,
    headers: {
      get(name) {
        return name.toLowerCase() === 'content-type' ? 'text/html; charset=utf-8' : null;
      }
    },
    async json() {
      throw new SyntaxError('Unexpected token < in JSON');
    }
  });

  const result = await fetchServerRootInfo({ baseUrl: '', fetchImpl: htmlFetch });
  assert.equal(result, null);
});

function create401Fetch(payload = { error: 'expired' }) {
  return async () => ({
    ok: false,
    status: 401,
    headers: {
      get(name) {
        return name.toLowerCase() === 'content-type' ? 'application/json' : null;
      }
    },
    async json() {
      return payload;
    }
  });
}

async function withFakeWindow(run) {
  const original = globalThis.window;
  const dispatched = [];
  globalThis.window = {
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent(event) {
      dispatched.push(event.type);
      return true;
    }
  };
  try {
    await run(dispatched);
  } finally {
    if (original === undefined) delete globalThis.window;
    else globalThis.window = original;
    setAccessToken('');
  }
}

test('protected REST 401 dispatches smarthome:unauthorized even when no token was stored', async () => {
  await withFakeWindow(async (dispatched) => {
    setAccessToken('');
    await assert.rejects(
      () => fetchDeviceStatus({ baseUrl: 'https://home.example.com', fetchImpl: create401Fetch() })
    );
    assert.deepEqual(dispatched, ['smarthome:unauthorized']);
    assert.equal(getAccessToken(), '');
  });
});

test('protected REST 401 clears a stale stored token before dispatching smarthome:unauthorized', async () => {
  await withFakeWindow(async (dispatched) => {
    setAccessToken('stale-token');
    await assert.rejects(
      () => fetchDeviceStatus({ baseUrl: 'https://home.example.com', fetchImpl: create401Fetch() })
    );
    assert.deepEqual(dispatched, ['smarthome:unauthorized']);
    assert.equal(getAccessToken(), '');
  });
});

test('failed login does not dispatch smarthome:unauthorized so the inline form error stays authoritative', async () => {
  await withFakeWindow(async (dispatched) => {
    setAccessToken('');
    await assert.rejects(
      () => login('operator', 'bad-password', {
        baseUrl: 'https://home.example.com',
        fetchImpl: create401Fetch({ error: 'Sai tên đăng nhập hoặc mật khẩu' })
      }),
      /Sai tên đăng nhập hoặc mật khẩu/
    );
    assert.deepEqual(dispatched, []);
    assert.equal(getAccessToken(), '');
  });
});

test('fetchServerRootInfo returns null on 401 and dispatches smarthome:unauthorized for login fallback', async () => {
  await withFakeWindow(async (dispatched) => {
    const result = await fetchServerRootInfo({
      baseUrl: 'https://home.example.com',
      fetchImpl: create401Fetch()
    });
    assert.equal(result, null);
    assert.deepEqual(dispatched, ['smarthome:unauthorized']);
  });
});

test('getWebAccessUrl keeps the current origin on public hosts and builds the LAN dev URL on loopback', () => {
  const publicHttps = {
    protocol: 'https:',
    hostname: 'smarthome.example.com',
    port: '',
    origin: 'https://smarthome.example.com'
  };
  assert.equal(getWebAccessUrl('192.168.1.119', publicHttps), 'https://smarthome.example.com');

  const loopbackDev = {
    protocol: 'http:',
    hostname: 'localhost',
    port: '5173',
    origin: 'http://localhost:5173'
  };
  assert.equal(getWebAccessUrl('192.168.1.119', loopbackDev), 'http://192.168.1.119:5173');
  assert.equal(getWebAccessUrl('192.168.1.119', {
    protocol: 'https:',
    hostname: '127.0.0.1',
    port: '8443',
    origin: 'https://127.0.0.1:8443'
  }), 'http://192.168.1.119:5173');

  const lanHttp = {
    protocol: 'http:',
    hostname: '192.168.1.7',
    port: '5173',
    origin: 'http://192.168.1.7:5173'
  };
  assert.equal(getWebAccessUrl('192.168.1.119', lanHttp), 'http://192.168.1.7:5173');

  assert.equal(getWebAccessUrl('', undefined), 'http://localhost:5173');
});

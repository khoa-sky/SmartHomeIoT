import test from 'node:test';
import assert from 'node:assert/strict';
import { loadMobileApi } from './loadModules.mjs';

const api = await loadMobileApi({
  SourceCode: { scriptURL: 'http://192.168.1.50:19000/' }
});

test('mobile API default follows detected Expo LAN host', () => {
  assert.equal(api.DEFAULT_SERVER_IP, '192.168.1.50');
  assert.equal(api.normalizeServerInput(''), 'http://192.168.1.50:5000');
  assert.equal(api.normalizeServerInput('192.168.1.31'), 'http://192.168.1.31:5000');
  assert.equal(api.extractHostOnly('https://example.com:8443/smarthome'), 'example.com');
});

test('REST, SignalR hub and CSV export share one base URL', () => {
  const input = 'https://example.com:8443/smarthome/';
  const base = api.buildBaseUrl(input);
  assert.equal(base, 'https://example.com:8443/smarthome');
  assert.equal(api.buildSignalRUrl(input), `${base}/hubs/smarthome`);
  assert.equal(api.getMobileExportCsvUrl(input), `${base}/api/analytics/export-csv`);
});

test('fetch helpers call endpoints under the configured base path', async () => {
  const calls = [];
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    return { ok: true, text: async () => '{}' };
  };

  try {
    const input = 'https://example.com:8443/smarthome/';
    const base = api.buildBaseUrl(input);
    await api.fetchServerRootInfo(input);
    await api.fetchMobileDeviceStatus(input);
    await api.fetchMobileConnectionInfo(input);
    await api.fetchMobileAnalyticsSummary(input);
    await api.fetchMobileSensorHistory(input, 50);
    await api.fetchMobileEventLogs(input, 'ALL', 100);

    assert.deepEqual(calls, [
      `${base}/api/system/info`,
      `${base}/api/device/status`,
      `${base}/api/device/connection`,
      `${base}/api/analytics/summary`,
      `${base}/api/analytics/history?limit=50`,
      `${base}/api/analytics/logs?category=ALL&limit=100`
    ]);
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test('command POST keeps the contract payload and shared base', async () => {
  const calls = [];
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    calls.push({ url: String(url), options });
    return { ok: true, text: async () => '{"success":true}' };
  };

  try {
    await api.sendMobileCommand('192.168.1.31', 'PUMP', 'START');
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, 'http://192.168.1.31:5000/api/device/command');
    assert.equal(calls[0].options.method, 'POST');
    assert.equal(
      calls[0].options.body,
      JSON.stringify({ cmd: 'PUMP', value: 'START' })
    );
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test('mobile login token is attached to protected REST calls', async () => {
  const calls = [];
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    calls.push({ url: String(url), options });
    return { ok: true, text: async () => String(url).endsWith('/login') ? '{"accessToken":"mobile-token"}' : '{"online":true}' };
  };
  try {
    const session = await api.loginMobile('https://home.example.com', 'operator', 'secret-password');
    api.setMobileAccessToken(session.accessToken);
    await api.fetchMobileDeviceStatus('https://home.example.com');
    assert.deepEqual(JSON.parse(calls[0].options.body), { username: 'operator', password: 'secret-password' });
    assert.equal(calls[0].options.headers.Authorization, undefined);
    assert.equal(calls[1].options.headers.Authorization, 'Bearer mobile-token');
  } finally {
    api.setMobileAccessToken('');
    globalThis.fetch = previousFetch;
  }
});

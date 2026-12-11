import test from 'node:test';
import assert from 'node:assert/strict';
import { loadMobileApi } from './loadModules.mjs';

const api = await loadMobileApi({
  SourceCode: { scriptURL: 'http://192.168.1.50:19000/' }
});

const REMOTE_BASE = 'https://smarthome.example.com/smarthome';

test('remote HTTPS endpoint shares one base for REST, hub, CSV and auth login', async () => {
  const calls = [];
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    calls.push({ url: String(url), options });
    if (String(url).endsWith('/api/auth/login')) {
      return { ok: true, text: async () => '{"accessToken":"jwt-remote","tokenType":"Bearer"}' };
    }
    return { ok: true, text: async () => '{"online":true}' };
  };

  try {
    assert.equal(api.normalizeServerInput('smarthome.example.com/smarthome'), REMOTE_BASE);
    assert.equal(api.buildBaseUrl(REMOTE_BASE), REMOTE_BASE);
    assert.equal(api.buildSignalRUrl(REMOTE_BASE), `${REMOTE_BASE}/hubs/smarthome`);
    assert.equal(api.getMobileExportCsvUrl(REMOTE_BASE), `${REMOTE_BASE}/api/analytics/export-csv`);

    const session = await api.loginMobile(REMOTE_BASE, 'operator', 'remote-password');
    api.setMobileAccessToken(session.accessToken);
    await api.fetchMobileDeviceStatus(REMOTE_BASE);

    assert.equal(calls[0].url, `${REMOTE_BASE}/api/auth/login`);
    assert.deepEqual(JSON.parse(calls[0].options.body), {
      username: 'operator',
      password: 'remote-password'
    });
    assert.equal(calls[0].options.headers.Authorization, undefined);
    assert.equal(calls[1].url, `${REMOTE_BASE}/api/device/status`);
    assert.equal(calls[1].options.headers.Authorization, 'Bearer jwt-remote');
  } finally {
    api.setMobileAccessToken('');
    globalThis.fetch = previousFetch;
  }
});

test('expired remote token clears auth state and notifies the UI exactly once', async () => {
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: false,
    status: 401,
    text: async () => '{"error":"Token hết hạn"}'
  });

  let unauthorizedCalls = 0;
  api.setMobileUnauthorizedHandler(() => { unauthorizedCalls += 1; });
  api.setMobileAccessToken('expired-remote-token');

  try {
    await assert.rejects(
      () => api.fetchMobileDeviceStatus(REMOTE_BASE),
      (err) => err.status === 401 && err.message === 'Token hết hạn'
    );
    assert.equal(api.getMobileAccessToken(), '');
    assert.equal(unauthorizedCalls, 1);
  } finally {
    api.setMobileUnauthorizedHandler(null);
    api.setMobileAccessToken('');
    globalThis.fetch = previousFetch;
  }
});

test('unreachable remote endpoint returns null so the UI must offer a retry', async () => {
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('network down on 4G'); };

  try {
    const root = await api.fetchServerRootInfo(REMOTE_BASE);
    assert.equal(root, null);
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test('4G entry forms resolve to HTTPS for public hosts and keep LAN default port', () => {
  assert.equal(api.normalizeServerInput('smarthome.example.com'), 'https://smarthome.example.com');
  assert.equal(api.normalizeServerInput('https://smarthome.example.com:8443'), 'https://smarthome.example.com:8443');
  assert.equal(api.normalizeServerInput('192.168.1.31'), 'http://192.168.1.31:5000');
  assert.equal(api.normalizeServerInput('192.168.1.31'), api.normalizeServerInput('http://192.168.1.31:5000'));
});

test('system info must return a boolean authRequired flag to activate the app', () => {
  assert.deepEqual(api.resolveServerAuthState(null), {
    reachable: false,
    authRequired: null
  });
  assert.deepEqual(api.resolveServerAuthState(undefined), {
    reachable: false,
    authRequired: null
  });
  assert.deepEqual(api.resolveServerAuthState({}), {
    reachable: false,
    authRequired: null
  });
  assert.deepEqual(api.resolveServerAuthState({ authRequired: 'false' }), {
    reachable: false,
    authRequired: null
  });
  assert.deepEqual(api.resolveServerAuthState({ authRequired: false }), {
    reachable: true,
    authRequired: false
  });
  assert.deepEqual(api.resolveServerAuthState({ authRequired: true }), {
    reachable: true,
    authRequired: true
  });
});

test('Android release starts at the public HTTPS backend and refuses HTTP before fetch', async () => {
  const release = await loadMobileApi({
    SourceCode: { scriptURL: 'file:///android_asset/index.android.bundle' }
  }, { dev: false });
  assert.equal(release.buildBaseUrl(), 'https://smarthome-4ae.duckdns.org');
  assert.equal(release.buildSignalRUrl('test.example.com'), 'https://test.example.com/hubs/smarthome');
  assert.throws(() => release.buildSignalRUrl('192.168.1.31'), /https:\/\//);

  const previousFetch = globalThis.fetch;
  let fetchCalls = 0;
  globalThis.fetch = async () => { fetchCalls++; };
  try {
    await assert.rejects(() => release.loginMobile('http://test.example.com', 'viewer', 'fixture'), /https:\/\//);
    assert.equal(fetchCalls, 0);
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test('public auth requests omit a session token and failed login preserves it', async () => {
  const previousFetch = globalThis.fetch;
  const authHeaders = [];
  globalThis.fetch = async (url, options) => {
    authHeaders.push(options.headers.Authorization);
    return String(url).endsWith('/login')
      ? { ok: false, status: 401, text: async () => '{}' }
      : { ok: true, text: async () => '{"authRequired":true}' };
  };

  api.setMobileAccessToken('first-server-session');
  try {
    await api.fetchServerRootInfo(REMOTE_BASE);
    await assert.rejects(() => api.loginMobile(REMOTE_BASE, 'viewer', 'fixture'), { status: 401 });
    assert.deepEqual(authHeaders, [undefined, undefined]);
    assert.equal(api.getMobileAccessToken(), 'first-server-session');
  } finally {
    api.setMobileAccessToken('');
    globalThis.fetch = previousFetch;
  }
});

test('CSV export downloads protected bytes with Bearer header and no token in URL', async () => {
  const calls = [];
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    calls.push({ url: String(url), options });
    return {
      ok: true,
      text: async () => '\ufefftemp,hum\n30.5,65\n'
    };
  };

  try {
    api.setMobileAccessToken('csv-jwt');
    const result = await api.fetchMobileExportCsv(REMOTE_BASE);

    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, `${REMOTE_BASE}/api/analytics/export-csv`);
    assert.equal(calls[0].options.headers.Authorization, 'Bearer csv-jwt');
    assert.equal(calls[0].url.includes('csv-jwt'), false);
    assert.equal(result.text.charCodeAt(0), 0xfeff);
    assert.equal(result.fileName, api.MOBILE_EXPORT_CSV_FILE_NAME);
  } finally {
    api.setMobileAccessToken('');
    globalThis.fetch = previousFetch;
  }
});

test('CSV export on expired token clears auth and reports 401 to the UI', async () => {
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: false,
    status: 401,
    text: async () => '{"error":"Token hết hạn"}'
  });

  let unauthorizedCalls = 0;
  api.setMobileUnauthorizedHandler(() => { unauthorizedCalls += 1; });
  api.setMobileAccessToken('expired-csv-jwt');

  try {
    await assert.rejects(
      () => api.fetchMobileExportCsv(REMOTE_BASE),
      (err) => err.status === 401 && err.message === 'Token hết hạn'
    );
    assert.equal(api.getMobileAccessToken(), '');
    assert.equal(unauthorizedCalls, 1);
  } finally {
    api.setMobileUnauthorizedHandler(null);
    api.setMobileAccessToken('');
    globalThis.fetch = previousFetch;
  }
});

test('CSV export offline gives a clear Vietnamese timeout message', async () => {
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    const err = new Error('aborted');
    err.name = 'AbortError';
    throw err;
  };

  try {
    await assert.rejects(
      () => api.fetchMobileExportCsv(REMOTE_BASE),
      /Quá thời gian phản hồi từ Server C#/
    );
  } finally {
    globalThis.fetch = previousFetch;
  }
});

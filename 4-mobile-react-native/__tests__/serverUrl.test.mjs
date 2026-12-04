import test from 'node:test';
import assert from 'node:assert/strict';
import { loadServerUrl } from './loadModules.mjs';

const { normalizeServerUrl, extractServerHost, joinServerPath } =
  await loadServerUrl();

test('LAN IPv4 without scheme keeps http and adds default port', () => {
  assert.equal(normalizeServerUrl('192.168.1.31'), 'http://192.168.1.31:5000');
  assert.equal(
    normalizeServerUrl('192.168.1.31:5055'),
    'http://192.168.1.31:5055'
  );
  assert.equal(normalizeServerUrl('localhost'), 'http://localhost:5000');
  assert.equal(normalizeServerUrl('10.0.2.2'), 'http://10.0.2.2:5000');
  assert.equal(normalizeServerUrl('172.20.0.5'), 'http://172.20.0.5:5000');
});

test('public host without scheme defaults to https', () => {
  assert.equal(normalizeServerUrl('smarthome.example.com'), 'https://smarthome.example.com');
  assert.equal(normalizeServerUrl('172.32.0.5'), 'https://172.32.0.5');
});

test('full https URL preserves scheme, port and path', () => {
  assert.equal(
    normalizeServerUrl('HTTPS://Example.com:8443/smarthome/'),
    'https://Example.com:8443/smarthome'
  );
  assert.equal(
    normalizeServerUrl('https://example.com/smarthome/?x=1'),
    'https://example.com/smarthome'
  );
  assert.equal(normalizeServerUrl('http://example.com'), 'http://example.com');
});

test('unsupported scheme and invalid port are normalized away', () => {
  assert.equal(normalizeServerUrl('ftp://example.com/api'), 'https://example.com/api');
  assert.equal(normalizeServerUrl('https://example.com:abc/api'), 'https://example.com/api');
  assert.equal(normalizeServerUrl('https://example.com:70000'), 'https://example.com');
  assert.equal(normalizeServerUrl('192.168.1.31:abc'), 'http://192.168.1.31:5000');
});

test('IPv6 loopback is bracketed and keeps default port for legacy host', () => {
  assert.equal(normalizeServerUrl('::1'), 'http://[::1]:5000');
  assert.equal(normalizeServerUrl('http://[::1]:5000/api'), 'http://[::1]:5000/api');
});

test('empty input falls back to a LAN default', () => {
  assert.equal(normalizeServerUrl('', '192.168.1.31'), 'http://192.168.1.31:5000');
  assert.equal(normalizeServerUrl('   '), 'http://192.168.1.119:5000');
});

test('extractServerHost returns bare host for LAN and public URLs', () => {
  assert.equal(extractServerHost('192.168.1.31:5000'), '192.168.1.31');
  assert.equal(extractServerHost('https://example.com:8443/smarthome'), 'example.com');
  assert.equal(extractServerHost('http://[::1]:5000'), '::1');
});

test('joinServerPath appends endpoints to the same base path', () => {
  const base = normalizeServerUrl('https://example.com:8443/smarthome/');
  assert.equal(base, 'https://example.com:8443/smarthome');
  assert.equal(
    joinServerPath(base, '/api/device/status'),
    'https://example.com:8443/smarthome/api/device/status'
  );
  assert.equal(
    joinServerPath(base, '/api/analytics/logs?category=ALL&limit=100'),
    'https://example.com:8443/smarthome/api/analytics/logs?category=ALL&limit=100'
  );
  assert.equal(joinServerPath(base, ''), base);
  assert.equal(
    joinServerPath('192.168.1.31', '/hubs/smarthome'),
    'http://192.168.1.31:5000/hubs/smarthome'
  );
});

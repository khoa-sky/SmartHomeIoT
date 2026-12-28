const test = require('node:test');
const assert = require('node:assert/strict');
const { telemetry, commands, devices, requests } = require('./fixtures.json');

test('unchanged device protocol', () => {
  assert.deepEqual(Object.keys(telemetry).sort(), 'temp hum soil flame fireAlert pir pirLocked rain servoAngle servoMode lightOn redLedOn pumpOn pumpLocked pumpCount'.split(' ').sort());
  assert.deepEqual(commands, ['LIGHT','PIR_LOCK','SERVO','PUMP','ALARM_TEST']);
});
test('device lifecycle and legacy compatibility', () => {
  assert.deepEqual(devices.map(d => d.state), ['unclaimed','claimed','offline','legacy']);
  for (const d of devices) {
    assert.equal(d.canWriteRemote, d.state === 'claimed' && d.protocol === 2);
    if (d.protocol === 2) {
      assert.equal(new Set(d.networks.map(n => n.networkId)).size, d.networks.length);
      assert.ok(d.networks.every(n => /^[a-f0-9]{32}$/.test(n.networkId)));
    } else {
      assert.ok(d.networks.every(n => !('networkId' in n)));
      assert.equal(d.canWriteRemote, false);
    }
  }
  assert.equal(devices[3].networks[0].ssid, devices[3].networks[1].ssid);
});
test('management examples are non-retained, time limited and separate from commands', () => {
  assert.deepEqual(requests.map(r=>r.result), ['OK','FORBIDDEN','EXPIRED','TIMEOUT','BUSY','KEY_CHANGED']);
  assert.equal(new Set(requests.map(r=>r.requestId)).size, requests.length);
  for (const r of requests) {
    assert.match(r.requestId, /^[a-f0-9]{32}$/);
    assert.equal(r.deviceId, devices[1].deviceId);
    assert.equal(r.retain, false);
    assert.ok(r.expiresAt > r.issuedAt && r.expiresAt - r.issuedAt <= 60);
    assert.equal(commands.includes(r.operation), false);
    assert.equal(r.configVersion, devices[1].configVersion);
  }
});

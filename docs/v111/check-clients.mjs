// Node check-clients.mjs <web-package> <mobile-package>
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [web, mobile] = process.argv.slice(2);
if (!web || !mobile) throw Error('Provide Web and Mobile package directories.');
const fixtures = JSON.parse(await readFile(new URL('./fixtures.json', import.meta.url)));
const cases = [
  ['LIGHT','OFF','observed'], ['LIGHT','ON','waiting'],
  ['PIR_LOCK','UNLOCK','observed'], ['PIR_LOCK','LOCK','waiting'],
  ['PUMP','STOP','observed'], ['PUMP','START','waiting'],
  ['SERVO','AUTO','observed'], ['SERVO','IN','waiting'],
  ['ALARM_TEST','OFF','waiting']
];
for (const dir of [web, mobile]) {
  const { commandOutcome, freshness } = await import(pathToFileURL(resolve(dir, 'src/commandOutcome.mjs')));
  const sampleAt = 10500;
  const telemetry = { ...fixtures.telemetry, online: true, lastUpdated: new Date(sampleAt).toISOString() };
  assert.deepEqual(new Set(cases.map(([name]) => name)), new Set(fixtures.commands));
  for (const [command,value,result] of cases) {
    const event = { telemetry, command, value, sentAt: 10000, sampleAt, now: 11000 };
    assert.equal(commandOutcome(event), result);
    assert.equal(commandOutcome({ ...event, sampleAt: 9999 }), 'waiting');
    assert.equal(commandOutcome({ ...event, telemetry: { ...telemetry, online: false }}), 'waiting');
    assert.equal(commandOutcome({ ...event, sampleAt: 20500, now: 21000 }), 'timeout');
  }
  assert.equal(freshness(telemetry, sampleAt+5000), 'stale');
  assert.equal(freshness(telemetry, sampleAt+15000), 'lost');
  console.log(dir, 'PASS command states and freshness');
}
const { localList } = await import(pathToFileURL(resolve(mobile,'src/services/wifiSetup.mjs')));
const old = fixtures.devices.find(d => d.state === 'legacy');
assert.throws(() => localList({ssid:old.networks[0].ssid},old), /AMBIGUOUS_NETWORK/);
console.log('PASS ambiguous legacy profile blocked');

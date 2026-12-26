import test from 'node:test';
import assert from 'node:assert/strict';
import { fireStatus, acceptPacket } from '../src/fireStatus.mjs';

const now = Date.parse('2026-12-25T09:49:44Z');
const fire = { online: true, lastUpdated: new Date(now).toISOString(), fireAlert: true, flame: 0 };
test('fresh fire is urgent, offline keeps the original event without a live alarm', () => {
  assert.equal(fireStatus(fire, now).fireAlert, true);
  for (const status of [fireStatus({...fire, online:false}, now), fireStatus(fire, now+6001)]) {
    assert.equal(status.fireAlert, false);
    assert.equal(status.online, false);
    assert.match(status.lastFireNotice, /Chưa xác nhận/);
    assert.equal(status.flame, 0);
  }
  assert.equal(fire.fireAlert,true);
});
test('fresh packets rearm an alarm or clear the historical warning', () => {
  const next = {...fire, lastUpdated:new Date(now+10000).toISOString()};
  assert.equal(fireStatus(next,now+10000).fireAlert,true);
  assert.equal(fireStatus({...next,fireAlert:false},now+10000).lastFireNotice,'');
  assert.equal(fireStatus({...fire,fireAlert:false},now+10000).online,false);
});
test('invalid dates are unknown, never current or silently safe', () => {
  for (const lastUpdated of [null,'bad',new Date(now+60000).toISOString()]) {
    const result = fireStatus({...fire,lastUpdated},now);
    assert.equal(result.online,false);
    assert.ok(result.lastFireNotice);
  }
});
test('late REST responses cannot override a newer event or revive disconnected data', () => {
  const offline = {...fire,online:false};
  assert.equal(acceptPacket(fire,offline),true);
  assert.equal(acceptPacket(offline,fire),false);
  assert.equal(acceptPacket(fire,{...fire,fireAlert:false,lastUpdated:new Date(now-1000).toISOString()}),false);
  assert.equal(acceptPacket(null,fire),true);
});

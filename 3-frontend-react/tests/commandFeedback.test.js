import test from 'node:test';
import assert from 'node:assert/strict';
import { confirmed, connectionLabel } from '../src/utils/commandFeedback.js';

const packet = { online: true, lastUpdated: '2026-12-26T11:12:10Z', lightOn:true };
const sent = {cmd:'LIGHT', value:'ON', after: Date.parse(packet.lastUpdated)-1000};
test('a device state must be newer than the status at dispatch and at broker acceptance',()=>{
  assert.equal(confirmed(sent,packet),true);
  for(const next of [{online:false},{lightOn:false},{lastUpdated:null},{lastUpdated:'2026-12-26T11:12:09Z'}])
    assert.equal(confirmed(sent,{...packet,...next}),false);
  assert.equal(confirmed({...sent,after:Date.parse(packet.lastUpdated)},packet),false);
});
test('confirm physical outcomes, not incidental events or optimistic values',()=>{
  const match=(cmd,value,data)=>confirmed({...sent,cmd,value},{...packet,...data});
  assert.equal(match('SERVO','IN',{servoMode:'AUTO',servoAngle:165}),false);
  assert.equal(match('SERVO','IN',{servoMode:'IN',servoAngle:165}),true);
  assert.equal(match('SERVO','AUTO',{servoMode:'AUTO'}),true);
  assert.equal(match('PIR_LOCK','LOCK',{pirLocked:true}),false);
  assert.equal(match('PIR_LOCK','LOCK',{pirLocked:true,lightOn:false}),true);
  assert.equal(match('PUMP','UNLOCK',{pumpLocked:false,pumpCount:2}),false);
  assert.equal(match('PUMP','UNLOCK',{pumpLocked:false,pumpCount:0}),true);
  assert.equal(match('ALARM_TEST','ON',{redLedOn:true}),false);
  assert.equal(match('PUMP','STOP',{}),false);
});
test('transport state alone cannot prove a device is live or unreachable',()=>{
  assert.equal(connectionLabel(false,'connected'),'Chưa có dữ liệu mới');
  assert.equal(connectionLabel(true,'disconnected'),'Cập nhật chậm');
  assert.equal(connectionLabel(true,'connected'),'Đã kết nối');
});

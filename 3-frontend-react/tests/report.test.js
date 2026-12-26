import test from 'node:test';
import assert from 'node:assert/strict';
import { average, searchText, reportTime, vietnamDay, dayBefore } from '../src/utils/report.js';

test('reports use local calendar days at UTC midnight boundaries',()=>{
  const day = vietnamDay(new Date('2025-12-31T17:00:00Z'));
  assert.equal(day,'2026-01-01');
  assert.equal(dayBefore(day,6),'2025-12-26');
  assert.equal(reportTime('2026-12-26T07:15:32Z','both'),'14:15 · 26/12');
});
test('averages weight each reading, not each chart bucket',()=>{
  assert.equal(average([{count:9,temp:21},{count:1,temp:31}],'temp'),22);
  assert.equal(average([],'temp'),null);
});
test('search supports natural Vietnamese with and without accents',()=>{
  assert.equal(searchText(' Hệ thống '),'he thong');
  assert.equal(searchText('Điều khiển từ xa'),'dieu khien tu xa');
});

import { duration, inGroup } from '../src/utils/report.js';
test('history separates motion and safety, preserving garden commands',()=>{
  assert.equal(inGroup({category:'PIR'},'LIGHT'),true);
  assert.equal(inGroup({category:'PIR'},'SAFETY'),false);
  assert.equal(inGroup({category:'DIEU_KHIEN',message:'Đã gửi yêu cầu thu giàn phơi.'},'GARDEN'),true);
  assert.equal(duration(3601),'1 giờ 0 phút');
  assert.equal(duration(null),'—');
});

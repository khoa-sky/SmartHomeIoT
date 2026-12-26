import test from 'node:test';
import assert from 'node:assert/strict';
import { connection, friendlyMessage, relativeTime, category } from '../src/utils/display.js';

test('a broker write is a request, never a confirmed physical state', () => {
  assert.equal(friendlyMessage('Đã gửi lệnh tới broker: [SERVO = OUT]; chờ ESP32 xác nhận qua telemetry.'),
    'Đã gửi yêu cầu đưa giàn phơi ra.');
  for (const message of ['Lỗi [PUMP = START]', 'Báo cháy', 'Đã gửi lệnh tới broker: [OTHER = ON]'])
    assert.equal(friendlyMessage(message),message);
});
test('live alert takes priority and missing packets override hub state', () => {
  assert.equal(connection(true,'connected',true)[1],'danger');
  assert.equal(connection(false,'connected',false)[0],'Mất kết nối');
  assert.equal(connection(true,'connecting',false)[0],'Cập nhật chậm');
  assert.equal(connection(true,'connected',false)[0],'Đã kết nối');
});
test('notifications distinguish events and elapsed time', () => {
  assert.equal(category({category:'BAO_CHAY'}),'Cảnh báo');
  assert.equal(category({category:'KET_NOI'}),'Kết nối');
  assert.equal(relativeTime('2026-01-01T00:00:00Z',Date.parse('2026-01-01T00:05:00Z')),'5 phút trước');
  assert.equal(relativeTime(null,Date.now()),'—');
});

test('motion cannot confirm that a light switched on',()=>{
  assert.equal(friendlyMessage('Phát hiện chuyển động của người (PIR: CO) -> Tự động bật sáng Đèn Trắng'),'Phát hiện chuyển động.');
  assert.equal(friendlyMessage('Đèn Trắng phòng khách (IO32) đã BẬT SÁNG.'),'Đèn phòng khách đã bật.');
});

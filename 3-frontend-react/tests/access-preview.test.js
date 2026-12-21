import test from 'node:test'
import assert from 'node:assert/strict'
import { seed, update } from '../src/access-preview/model.js'
const admin = { actor: 'admin', role: 'user' }
const user = { actor: 'user' }
const decide = (s, type, now = 10) =>
  update(s, { ...admin, type, id: s.request.id }, now)
const claim = (s) => update(s, { ...user, type: 'claim', id: s.request.id }, 30)
test('Only the first decision applies, then one device can claim', () => {
  const s = decide(seed(0), 'approved')
  assert.equal(decide(s, 'rejected').request.status, 'approved')
  assert.equal(claim(claim(s)).devices.user.length, 3)
  assert.equal(
    update(s, { ...user, type: 'claim', id: 'other' }, 20).devices.user.length,
    2,
  )
})
test('User cannot approve, lock or administer another account', () => {
  const s = seed(0)
  for (const type of ['approved', 'reset', 'lock', 'unlock'])
    assert.deepEqual(update(s, { ...user, type, id: 'phone' }, 1), s)
  assert.deepEqual(
    update(s, { ...user, role: 'admin', type: 'revoke', id: 'admin' }, 1),
    s,
  )
})
test('Expired, rejected and cancelled requests cannot create a session', () => {
  const s = seed(0)
  for (const v of [
    decide(s, 'approved', s.request.expires),
    decide(s, 'rejected'),
    update(s, { ...user, type: 'cancelled', id: 'phone' }, 1),
  ]) {
    assert.equal(claim(decide(v, 'approved')).devices.user.length, 2)
  }
})
test('Revocation affects only the chosen device', () => {
  const s = update(
    claim(decide(seed(0), 'approved')),
    { ...admin, type: 'revoke', id: 'phone' },
    40,
  )
  assert.equal(s.devices.user[0].active, true)
  assert.equal(s.devices.user[2].trusted, false)
  assert.equal(
    update(s, { ...user, type: 'login', id: 'phone' }, 50).devices.user[2]
      .active,
    false,
  )
})
test('Unlock does not restore sessions or pending approvals', () => {
  const s = decide(decide(seed(0), 'lock'), 'unlock')
  assert.equal(s.locked, false)
  assert.ok(s.devices.user.every((d) => !d.active))
  assert.equal(s.request.status, 'cancelled')
  assert.ok(s.devices.admin[0].active)
})
test('Temporary passwords restrict access and secrets stay out of audit history', () => {
  const s = decide(seed(0), 'reset')
  assert.equal(
    update(s, { ...user, type: 'login', id: 'laptop' }, 15).devices.user[0]
      .active,
    false,
  )
  assert.equal(update(s, { ...user, type: 'password' }, 20).temporary, false)
  assert.ok(!JSON.stringify(s.history).includes(s.request.code))
})

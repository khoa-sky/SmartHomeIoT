import test from 'node:test'
import assert from 'node:assert/strict'
import { accessIssue, createNetworkClient, validateSave, canRemove, canMove } from '../src/services/network.js'

const device = { id: 'A', version: 1, authorized: true, linked: true, keyVerified: true }
const session = { role: 'admin', expiresAt: '2999-01-01' }
const list = { activeId: 'B', networks: [
  { id: 'A', ssid: 'AM', verified: true }, { id: 'B', ssid: 'BM', verified: true },
  { id: 'C', ssid: 'CM', verified: false }
] }

test('TC-39/40/43/48: reject unauthorized, offline, old, unlinked or changed device key', () => {
  assert.equal(accessIssue(session, device, true), null)
  for (const change of [{version: 0}, {authorized: false}, {linked: false}, {keyVerified: false}, {id: ''}]) {
    assert.ok(accessIssue(session, {...device, ...change}, true))
  }
  for (const who of [null, { ...session, role: 'user' }, { ...session, expiresAt: '2000-01-01' }]) {
    assert.ok(accessIssue(who, device, true))
  }
  assert.ok(accessIssue(session, null, true))
  assert.ok(accessIssue(session, device, false))
})

test('TC-46: active Wi-Fi differs from first priority, unverified profiles cannot be promoted', () => {
  assert.ok(canRemove(list, 'A'))
  assert.ok(!canRemove(list, 'B'))
  assert.ok(!canRemove({ activeId: null, networks: [list.networks[0]] }, 'A'))
  assert.ok(canMove(list, 0, 1))
  assert.ok(!canMove(list, 1, 2))
  assert.ok(!canMove(list, 2, 1))
})

test('UTF-8 length, five networks and duplicate backups', () => {
  assert.equal(validateSave(list, ' ' + 'á'.repeat(15) + ' ', false), null)
  assert.ok(validateSave(list, 'á'.repeat(17), true))
  assert.ok(validateSave(list, 'AM', false))
  assert.ok(validateSave({ ...list, networks: Array(5).fill(list.networks[0]) }, 'extra', true))
})

test('TC-47: lost write blocks further writes, even after remount, until matching device confirmation', async () => {
  const storage = new Map()
  let writes = 0
  const transport = {
    device,
    async send() { writes++; throw Error('lost') },
    async status(requestId) { return { requestId, deviceId: 'wrong', version: 1, ok: true, data: { state: 'ONLINE' } } }
  }
  const connect = () => createNetworkClient(transport, () => null, storage)
  await assert.rejects(connect().send('wifi.save', { password: 'fake-only' }))
  const client = connect()
  assert.ok(client.pending())
  assert.ok(!JSON.stringify([...storage]).includes('fake-only'))
  await assert.rejects(client.send('wifi.save', {}))
  await assert.rejects(client.status())
  assert.ok(client.pending())
  transport.status = async requestId => ({ requestId, deviceId: 'A', version: 1, ok: true, data: { state: 'ONLINE' } })
  assert.equal((await client.status()).state, 'ONLINE')
  assert.equal(client.pending(), undefined)
  assert.equal(writes, 1)
})

test('refuse unknown operations, fail closed after authorization changes', async () => {
  let sends = 0
  const transport = {device, send() { sends++ }}
  await assert.rejects(createNetworkClient(transport, () => null, new Map()).send('wifi.reset'))
  await assert.rejects(createNetworkClient(transport, () => 'OFFLINE', new Map()).send('wifi.list'))
  assert.equal(sends, 0)
})

test('reject missing saved profile IDs rather than issue an ambiguous delete', () => {
  assert.equal(canRemove({networks: [{ssid:'Home'}, {ssid:'Garden'}], activeId:null}, undefined), false)
})

test('scan results preserve exact SSIDs, remove saved names, select the strongest match and sort by RSSI', async () => {
  const { separateNetworks } = await import('../src/services/network.js')
  const { byName, available } = separateNetworks([
    {ssid:'Home',rssi:-41}, {ssid:'home',rssi:-75}, {ssid:'home',rssi:-53,secured:true},
    {ssid:'home ',rssi:-66}, {ssid:'',rssi:-10}, {ssid:'Guest',rssi:-45,secured:false},
  ], [{ssid:'Home'}])
  assert.deepEqual(available.map(row => row.ssid), ['Guest','home','home '])
  assert.equal(byName.get('home').secured, true)
  assert.equal(byName.get('Guest').secured, false)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { createECDH, createCipheriv, createDecipheriv, hkdfSync } from 'node:crypto'
import { beginBrowserLink, verifyBrowserLink, browserRelay } from '../src/services/browserRelay.js'

const auth = { username: 'admin', accessToken: 'fixture', role:'admin', expiresAt:'2099-01-01T00:00:00Z' }
const name = 'SoraHome-ABCD'
async function mockBoard(respond = () => null) {
  const browser = await beginBrowserLink()
  const board = createECDH('prime256v1')
  const pin = name + '.' + board.generateKeys('base64')
  const key = hkdfSync('sha256', board.computeSecret(Buffer.from(browser.publicKey, 'base64')),
    Buffer.alloc(32), 'SoraHome/wifi/v1/' + name, 32)
  const calls = []
  async function post(url, options) {
    assert.equal(url, '/api/devices/' + name + '/network/requests')
    assert.equal(options.headers.Authorization, 'Bearer fixture')
    const {id, envelope} = JSON.parse(options.body)
    assert.match(id, /^b1[a-f0-9]{30}$/)
    assert.ok(!options.body.includes('example-pass'))
    const aad = 'SoraHome/wifi/v1/' + name + '/' + id + '/'
    const wire = Buffer.from(envelope, 'base64')
    const input = createDecipheriv('aes-256-gcm',key,wire.subarray(0,12))
    input.setAAD(Buffer.from(aad + 'request'))
    input.setAuthTag(wire.subarray(-16))
    const message = JSON.parse(Buffer.concat([input.update(wire.subarray(12,-16)),input.final()]))
    assert.equal(message.requestId,id)
    calls.push(message)
    const data = respond(message) || {name,ssid:'router',rssi:-52,networks:[{ssid:'router',verified:true}],state:'ONLINE'}
    const nonce = crypto.getRandomValues(new Uint8Array(12))
    const output = createCipheriv('aes-256-gcm',key,nonce)
    output.setAAD(Buffer.from(aad + 'response'))
    const reply = JSON.stringify({requestId:id,version:1,ok:true,data})
    return Response.json({id,envelope:Buffer.concat([nonce, output.update(reply), output.final(), output.getAuthTag()]).toString('base64')})
  }
  return {browser, pin, calls, post}
}
test('P-256, HKDF and authenticated relay interoperate with independent Node implementation', async()=>{
  const {browser, pin, calls, post} = await mockBoard()
  const link = await verifyBrowserLink(browser, pin, auth, post)
  assert.equal(browser.privateKey.extractable,false)
  assert.equal(link.key.extractable,false)
  assert.equal(calls[0].operation,'device.info')
  const relay = browserRelay(link,auth,post)
  const list = await relay.send({requestId:crypto.randomUUID(),operation:'wifi.list'})
  assert.equal(list.data.activeId, list.data.networks[0].id)
  const id = crypto.randomUUID()
  await relay.send({requestId:id, operation:'wifi.save', data:{ssid:'new',password:'example-pass',verifyNow:true}})
  await relay.status(id)
  assert.equal(calls.at(-1).data.requestId,calls.at(-2).requestId)
  await relay.send({requestId:crypto.randomUUID(),operation:'wifi.test',data:{networkId:'router'}})
  assert.deepEqual(calls.at(-1).data,{ssid:'router',verifyNow:true})
  assert.equal(calls.at(-1).operation,'wifi.reorder')
  await assert.rejects(relay.send({requestId:id,operation:'wifi.delete'}))
  await assert.rejects(relay.send({requestId:id,operation:'wifi.save',data:{verifyNow:false}}))
})
test('deny invalid links, non-admins, expired tokens and mismatched device responses',async()=>{
  const {browser, pin, post, calls} = await mockBoard()
  for (const invalid of ['123456', 'SoraHome-1234.a', '../'+pin]) {
    await assert.rejects(verifyBrowserLink(browser, invalid, auth, post))
  }
  for(const invalid of [{...auth,role:'user'},{...auth,expiresAt:'2000-01-01'}]) {
    await assert.rejects(verifyBrowserLink(browser, pin, invalid, post))
  }
  assert.equal(calls.length,0)
  await assert.rejects(verifyBrowserLink(browser,pin,auth,async(...args)=>{
    const packet=await (await post(...args)).json()
    return Response.json({...packet,id:'b1'.repeat(16)})
  }))
})

test('profile-capable board combines pages and receives explicit, narrow profile changes', async()=>{
  const {browser,pin,calls,post} = await mockBoard(({operation,data})=>{
    if (operation === 'device.info') return {name,ssid:'Home',profileOptions:true,serviceConnected:true}
    if (operation === 'wifi.list') return data.offset ? {networks:[{ssid:'Guest',autoConnect:false}]} :
      {networks:[{ssid:'Home',autoConnect:true}],nextOffset:1}
    if (operation === 'wifi.scan.result') return data.offset ? {state:'READY',networks:[{ssid:'Cafe',secured:false}]} :
      {state:'READY',networks:[{ssid:'Park',secured:true}],nextOffset:1}
  })
  const link = await verifyBrowserLink(browser,pin,auth,post)
  const relay = browserRelay(link,auth,post)
  const send = (operation,data) => relay.send({requestId:crypto.randomUUID(),operation,data})
  const list = (await send('wifi.list')).data
  assert.equal(list.profileOptions,true)
  assert.equal(list.networks[1].autoConnect,false)
  const rows = (await send('wifi.scan.result')).data.networks
  assert.deepEqual(rows.map(row=>row.secured),[true,false])
  await send('wifi.reorder',{networkId:'Guest',autoConnect:false,verifyNow:false,priority:0})
  assert.deepEqual(calls.at(-1).data,{ssid:'Guest',autoConnect:false,verifyNow:false,priority:0})
  await send('wifi.save',{ssid:'Cafe',verifyNow:true,password:'',autoConnect:false,open:true,replaceSsid:'Guest',confirm:true})
  assert.deepEqual(calls.at(-1).data,{ssid:'Cafe',verifyNow:true,password:'',autoConnect:false,open:true,replaceSsid:'Guest',confirm:true})
  await assert.rejects(send('wifi.delete',{networkId:'Guest'}))
  await send('wifi.delete',{networkId:'Guest',confirm:true})
  assert.deepEqual(calls.at(-1).data,{ssid:'Guest',confirm:true})
})

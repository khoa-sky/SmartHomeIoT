import test from 'node:test'
import assert from 'node:assert/strict'
import { createNetworkHttps } from '../src/services/networkHttps.js'

const request = {version: 1, requestId: 'req-1', operation: 'wifi.save', data: {ssid: 'test', password: 'fixture-private'}}
const response = {version: 1, requestId: 'req-1', deviceId: 'unit-1', ok: true, data: {state:'ONLINE'}}
const session = {role: 'admin', expiresAt:'2099-01-01', accessToken:'unit-test'}
function fixture() {
  const calls = []
  const device = {version: 1, id:'unit-1', keyId:'linked', keyVerified:true, linked:true, authorized:true}
  const options = {
    enabled:true, protocol:'https:', device, session:()=>session, online:()=>true,
    // Opaque test symbols stand in for the peer-verified crypto provider.
    channel: {
      keyId:'linked', deviceId:'unit-1',
      seal: async () => 'sealed-input', open: async () => response,
    },
    fetchImpl: async (url, opts) => {
      calls.push({url, ...opts})
      return opts.method === 'POST' ? new Response(null,{status:202}) : Response.json({envelope:'sealed-output'})
    },
  }
  return {calls, options}
}

test('TC-45/47: 202 is only an acknowledgement, GET uses original ID and body contains only opaque envelope', async () => {
  const {calls,options} = fixture()
  const transport = createNetworkHttps(options)
  assert.deepEqual(await transport.send(request), response)
  assert.deepEqual(calls.map(c=>c.method),['POST','GET'])
  assert.equal(calls[0].url,'/api/devices/unit-1/network/requests')
  assert.equal(calls[1].url, calls[0].url+'/req-1')
  assert.deepEqual(JSON.parse(calls[0].body), {version:1,deviceId:'unit-1',requestId:'req-1',envelope:'sealed-input'})
  assert.equal(calls[1].body,undefined)
  assert.ok(!JSON.stringify(calls).includes('fixture-private'))
  assert.ok(calls.every(c=>c.redirect==='error' && c.cache==='no-store' && c.headers.Authorization==='Bearer unit-test'))
})

test('TC-39/40/43/48: disabled or insecure origin, key mismatch, offline, missing provider, expired auth all fail before fetch', async () => {
  for (const change of [{enabled:undefined},{protocol:'http:'},{channel:null},{online:()=>false},
    {session:()=>({...session, role:'user'})},{session:()=>({...session, expiresAt:'2000-01-01'})},
    {session:()=>null}, {session:()=>({...session,accessToken:''})}]) {
    const {calls, options} = fixture()
    await assert.rejects(async()=>createNetworkHttps({...options,...change}).send(request))
    assert.equal(calls.length,0)
  }
  const {calls, options} = fixture()
  const transport = createNetworkHttps(options)
  options.channel.seal = async () => { options.device.keyId='changed'; return 'sealed-input' }
  await assert.rejects(transport.send(request))
  assert.equal(calls.length,0)
})

test('TC-43/47: reject stale or mismatched peer responses, missing result, invalid requests and IDs', async () => {
  for (const override of [{deviceId:'bad'}, {requestId:'other'}, {version:2}]) {
    const {options} = fixture()
    options.channel.open = async()=>({...response,...override})
    await assert.rejects(createNetworkHttps(options).status(request.requestId))
  }
  const {calls,options} = fixture()
  const transport=createNetworkHttps(options)
  await assert.rejects(transport.status('..'))
  await assert.rejects(transport.send({...request, operation:'wifi.reset'}))
  assert.equal(calls.length,0)
  options.fetchImpl = async()=>new Response(null,{status:202})
  await assert.rejects(createNetworkHttps(options).status(request.requestId), /UNKNOWN/)
})

test('TC-44: a server rejection never gets retried or interpreted as completion', async () => {
  for (const [status, error] of [[401,'FORBIDDEN'],[403,'FORBIDDEN'],[409,'SESSION_BUSY'],[503,'DEVICE_OFFLINE']]) {
    const {options} = fixture()
    let sends=0
    options.fetchImpl = async()=>{ sends++; return new Response(null,{status}) }
    const result = await createNetworkHttps(options).send(request)
    assert.equal(result.ok,false)
    assert.equal(result.error,error)
    assert.equal(sends,1)
  }
})

test('a failed result lookup after 202 must keep the pending write', async () => {
  const {options} = fixture()
  options.fetchImpl = async (url, opts) => new Response(null, {status: opts.method === 'POST' ? 202 : 503})
  await assert.rejects(createNetworkHttps(options).send(request), /UNKNOWN/)
})

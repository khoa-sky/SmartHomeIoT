// Match SoraRemote.cpp. Only public keys cross from the local portal to the VPS page.
const bytes = value => new TextEncoder().encode(value)
const encode = value => btoa(String.fromCharCode(...new Uint8Array(value)))
const decode = value => Uint8Array.from(atob(value), ch => ch.charCodeAt(0))
const curve = { name: 'ECDH', namedCurve: 'P-256' }
const purpose = name => 'SoraHome/wifi/v1/' + name
const wireId = uuid => 'b1' + uuid.replaceAll('-', '').slice(2)

export async function beginBrowserLink() {
  const pair = await crypto.subtle.generateKey(curve, false, ['deriveBits'])
  return { publicKey: encode(await crypto.subtle.exportKey('raw', pair.publicKey)), privateKey: pair.privateKey }
}

export async function verifyBrowserLink(pair, pin, session, post) {
  const match = /^(SoraHome-[A-F0-9]{4})\.([A-Za-z0-9+/]{87}=)$/.exec(pin.trim())
  if (!match) throw Error('INVALID_PIN')
  const [, name, point] = match
  const peer = await crypto.subtle.importKey('raw', decode(point), curve, false, [])
  const raw = await crypto.subtle.deriveBits({ name: 'ECDH', public: peer }, pair.privateKey, 256)
  const material = await crypto.subtle.importKey('raw', raw, 'HKDF', false, ['deriveKey'])
  new Uint8Array(raw).fill(0)
  const key = await crypto.subtle.deriveKey({
    name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: bytes(purpose(name)),
  }, material, {name: 'AES-GCM', length: 256}, false, ['encrypt', 'decrypt'])
  const link = { name, key }
  const info = await request(link, session, post, 'device.info')
  if (info.name !== name) throw Error('UNLINKED')
  return link
}

async function request({name, key}, session, post = fetch, operation, data = {}, id = wireId(crypto.randomUUID())) {
  if (session?.role !== 'admin' || !session.accessToken || !(Date.parse(session.expiresAt) > Date.now())) throw Error('FORBIDDEN')
  if (!/^SoraHome-[A-F0-9]{4}$/.test(name) || !/^b1[0-9a-f]{30}$/.test(id)) throw Error('UNLINKED')
  const aad = purpose(name) + '/' + id + '/'
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const input = JSON.stringify({version: 1, requestId: id, operation, data, issuedAt: Date.now()})
  const encrypted = await crypto.subtle.encrypt({name:'AES-GCM', iv, additionalData:bytes(aad + 'request')}, key, bytes(input))
  const envelope = encode([...iv, ...new Uint8Array(encrypted)])
  const res = await post('/api/devices/' + name + '/network/requests', {
    method: 'POST', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(11000),
    headers: {Authorization: 'Bearer ' + session.accessToken, 'Content-Type':'application/json', 'X-Sora-Client':'web'},
    body: JSON.stringify({id, envelope}),
  })
  if (res.status === 401 || res.status === 403) throw Error('FORBIDDEN')
  if (!res.ok) throw Error('DEVICE_OFFLINE')
  const packet = await res.json()
  if (packet.id !== id || typeof packet.envelope !== 'string' || packet.envelope.length > 2048) throw Error('UNKNOWN')
  const wire = decode(packet.envelope)
  const plain = await crypto.subtle.decrypt({
    name:'AES-GCM', iv:wire.slice(0,12), additionalData:bytes(aad + 'response'),
  }, key, wire.slice(12))
  const reply = JSON.parse(new TextDecoder().decode(plain))
  if (reply.requestId !== id || reply.version !== 1) throw Error('UNKNOWN')
  if (reply.ok === false) throw Error(reply.error)
  if (reply.ok !== true || !reply.data) throw Error('UNKNOWN')
  return reply.data
}

export function browserRelay(link, session, post) {
  const device = {id:link.name, name:link.name, version:1, authorized:true, linked:true, keyVerified:true}
  const call = (...args) => request(link, session, post, ...args)
  const wrap = (requestId, data) => ({requestId, version:1, deviceId:link.name, ok:true, data})
  let profileOptions = false
  const rejected = new Set(['ACTIVE_NETWORK','STORAGE_ERROR','SESSION_BUSY','NETWORK_LIMIT','INVALID_REQUEST','NOT_FOUND','FORBIDDEN','INVALID_PASSWORD','UNKNOWN_REQUEST'])
  async function change(requestId, op, data) {
    try {
      return wrap(requestId, await call(op, data, op === 'wifi.status' ? undefined : wireId(requestId)))
    } catch (e) {
      if (!rejected.has(e.message)) throw e
      return { version:1, deviceId:link.name, requestId, ok:false, error:e.message }
    }
  }
  async function collect(operation, first) {
    let page = first ?? await call(operation)
    const networks = []
    let offset = 0
    for (;;) {
      if (!Array.isArray(page.networks)) throw Error('INVALID_REQUEST')
      networks.push(...page.networks)
      if (page.nextOffset == null) return { ...page, networks }
      if (!Number.isInteger(page.nextOffset) || page.nextOffset <= offset || page.nextOffset !== networks.length || page.nextOffset > 64)
        throw Error('INVALID_REQUEST')
      offset = page.nextOffset
      page = await call(operation, { offset })
      if (operation === 'wifi.scan.result' && page.state !== 'READY') throw Error('WIFI_SCAN_FAILED')
    }
  }
  return {
    device, firmwareRelay:true,
    async send({requestId, operation, data}) {
      if (operation === 'wifi.list') {
        const info = await call('device.info')
        if (info.name !== link.name) throw Error('UNLINKED')
        const {networks} = await collect('wifi.list')
        profileOptions = info.profileOptions === true
        return wrap(requestId, {
          updatedAt:new Date().toISOString(), activeId:info.ssid, profileOptions, serviceConnected:info.serviceConnected,
          networks:networks.map(n => ({...n, id:n.ssid, rssi:n.ssid === info.ssid ? info.rssi : null})),
        })
      }
      if (operation === 'wifi.scan') return wrap(requestId, await call(operation))
      if (operation === 'wifi.scan.result') {
        for (let i=0; i<12; i++) {
          await new Promise(resolve => setTimeout(resolve, 750))
          const result = await call(operation)
          if (result.state === 'READY') return wrap(requestId, await collect(operation, result))
        }
        throw Error('WIFI_SCAN_FAILED')
      }
      if (operation === 'wifi.save' && data?.verifyNow === true) {
        const payload = {ssid:data.ssid, password:data.password, verifyNow:true}
        if (profileOptions) {
          if (typeof data.autoConnect === 'boolean') payload.autoConnect = data.autoConnect
          if (data.open === true) payload.open = true
          if (data.replaceSsid && data.confirm === true) Object.assign(payload, {replaceSsid:data.replaceSsid,confirm:true})
        }
        return change(requestId, operation, payload)
      }
      if (profileOptions && operation === 'wifi.delete' && data?.networkId && data.confirm === true)
        return change(requestId, operation, {ssid:data.networkId, confirm:true})
      if (profileOptions && operation === 'wifi.reorder' && data?.networkId && data.verifyNow === false) {
        const payload = {ssid:data.networkId, verifyNow:false}
        if (Number.isInteger(data.priority) && data.priority >= 0 && data.priority < 5) payload.priority = data.priority
        if (typeof data.autoConnect === 'boolean') payload.autoConnect = data.autoConnect
        if ('priority' in payload || 'autoConnect' in payload) return change(requestId, operation, payload)
      }
      if (operation === 'wifi.test' && data?.networkId)
        return change(requestId, 'wifi.reorder', {ssid:data.networkId, verifyNow:true})
      throw Error('FORBIDDEN')
    },
    status(requestId) { return change(requestId, 'wifi.status', {requestId:wireId(requestId)}) },
  }
}

// Origin-scoped IndexedDB supports structured cloning of non-extractable CryptoKeys.
export function browserStore(user, value) {
  return new Promise((resolve,reject) => {
    const open = indexedDB.open('sora-wifi',1)
    open.onupgradeneeded = () => open.result.createObjectStore('links')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      try {
        const tx = db.transaction('links', value === undefined ? 'readonly' : 'readwrite')
        const store = tx.objectStore('links')
        const action = value === undefined ? store.get(user) : value === null ? store.delete(user) : store.put(value,user)
        tx.oncomplete = () => resolve(action.result)
        tx.onabort = () => reject(tx.error)
      } catch (error) { reject(error) }
      finally { db.close() }
    }
  })
}

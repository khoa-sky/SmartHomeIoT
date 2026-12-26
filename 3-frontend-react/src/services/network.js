// The integration layer must supply a verified end-to-end transport. No HTTP fallback.
export function accessIssue(session, device, online) {
  if (session?.role !== 'admin' || !(Date.parse(session.expiresAt) > Date.now())) return 'FORBIDDEN'
  if (!device) return 'DISABLED'
  if (device.authorized !== true) return 'FORBIDDEN'
  if (!device.id || device.version !== 1) return 'VERSION_UNSUPPORTED'
  if (device.linked !== true || device.keyVerified !== true) return 'UNLINKED'
  return online === true ? null : 'DEVICE_OFFLINE'
}

export function canRemove({ networks, activeId }, id) {
  return typeof id === 'string' && id.length > 0 && networks.length > 1 && activeId !== id && networks.some(n => n.id === id)
}

export function canMove({ networks }, index, target) {
  return Math.abs(index - target) === 1 &&
    networks[index]?.verified === true && networks[target]?.verified === true
}

export function validateSave({ networks }, ssid, verifyNow) {
  if (!ssid || new TextEncoder().encode(ssid).length > 32) return 'Tên Wi-Fi không hợp lệ (tối đa 32 ký tự).'
  const exists = networks.some(n => n.ssid === ssid)
  if (exists && !verifyNow) return 'Mạng này đã lưu sẵn. Hãy chọn Đổi mật khẩu để cập nhật.'
  if (!exists && networks.length >= 5) return 'Đã lưu tối đa 5 mạng. Hãy xóa bớt một mạng dự phòng trước.'
  return null
}

const reads = new Set(['wifi.list', 'wifi.scan', 'wifi.scan.result'])
const terminal = {
  'wifi.save': ['ONLINE', 'ROLLED_BACK', 'UNVERIFIED'],
  'wifi.test': ['ONLINE', 'ROLLED_BACK'],
  'wifi.delete': ['REMOVED'],
  'wifi.reorder': ['SAVED', 'UPDATED'],
}
export function allowedOperation(operation) {
  return typeof operation === 'string' && (reads.has(operation) || Object.hasOwn(terminal, operation))
}

const rejected = new Set(['ACTIVE_NETWORK','STORAGE_ERROR','FORBIDDEN', 'SESSION_BUSY', 'DEVICE_OFFLINE', 'LOCAL_ONLY',
  'NETWORK_LIMIT', 'INVALID_PASSWORD', 'UNKNOWN_REQUEST', 'UNLINKED', 'VERSION_UNSUPPORTED', 'INVALID_REQUEST', 'NOT_FOUND'])

// A write is recorded before dispatch. Recreate the client on navigation without
// losing the request ID. The store contains no SSID, Wi-Fi password or session token.
export function createNetworkClient(transport, checkAccess, store) {
  const id = transport.device.id
  const pending = () => store.get(id)
  function check() {
    const issue = checkAccess()
    if (issue || transport.device.id !== id) throw Error(issue || 'UNLINKED')
  }
  function unwrap(reply, requestId, operation) {
    check()
    if (reply?.version !== 1 || reply.deviceId !== id || reply.requestId !== requestId) throw Error('UNKNOWN')
    const current = pending()?.requestId === requestId
    if (reply.ok === false && rejected.has(reply.error)) {
      if (current && (operation !== 'status' || reply.error === 'UNKNOWN_REQUEST')) store.delete(id)
      throw Error(reply.error)
    }
    if (reply.ok !== true || !reply.data || typeof reply.data !== 'object') throw Error('UNKNOWN')
    if (current && terminal[pending().operation].includes(reply.data.state)) store.delete(id)
    return reply.data
  }
  return {
    pending,
    async send(operation, data = {}) {
      check()
      if (!allowedOperation(operation)) throw Error('INVALID_REQUEST')
      const requestId = crypto.randomUUID()
      if (!reads.has(operation)) {
        if (pending()) throw Error('STATUS_REQUIRED')
        store.set(id, { requestId, operation })
      }
      const reply = await transport.send({ version: 1, requestId, operation, data })
      return unwrap(reply, requestId, operation)
    },
    async status() {
      check()
      const { requestId } = pending()
      return unwrap(await transport.status(requestId), requestId, 'status')
    },
  }
}

// Preserve exact SSIDs, including spaces and case. A hidden SSID can be entered manually.
export function separateNetworks(rows, saved) {
  const names = new Set(saved.map(n => n.ssid))
  const byName = new Map()
  for (const row of rows) {
    if (!row || typeof row.ssid !== 'string' || !row.ssid) continue
    const prior = byName.get(row.ssid)
    if (!prior || (row.rssi ?? -Infinity) > (prior.rssi ?? -Infinity)) byName.set(row.ssid, row)
  }
  return {
    byName,
    available: [...byName.values()].filter(row => !names.has(row.ssid)).sort((a,b) => (b.rssi ?? -Infinity) - (a.rssi ?? -Infinity))
  }
}

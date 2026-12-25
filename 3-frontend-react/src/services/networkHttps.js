import { accessIssue, allowedOperation } from './network.js'

// G01 integration seam. Production has no channel until the linked-device
// provider has passed interoperability tests. Only the provider handles keys.
const validId = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(value)
const errors = { 401: 'FORBIDDEN', 403: 'FORBIDDEN', 409: 'SESSION_BUSY', 503: 'DEVICE_OFFLINE' }

export function createNetworkHttps({
  enabled = false, device, channel, session, online,
  protocol = globalThis.location?.protocol, fetchImpl = fetch,
}) {
  const id = device?.id
  const keyId = device?.keyId
  const path = '/api/devices/' + id + '/network/requests'
  function authorize(requestId) {
    if (!enabled || protocol !== 'https:' || (globalThis.location && location.protocol !== 'https:')) throw Error('DISABLED')
    if (!validId(id) || !validId(requestId)) throw Error('INVALID_REQUEST')
    const current = session()
    const issue = accessIssue(current, device, online())
    if (issue) throw Error(issue)
    if (!current.accessToken) throw Error('FORBIDDEN')
    if (!keyId || device.id !== id || device.keyId !== keyId ||
        channel?.keyId !== keyId || channel.deviceId !== id) throw Error('UNLINKED')
    return current.accessToken
  }
  async function transfer(requestId, envelope) {
    const token = authorize(requestId)
    const sending = envelope !== undefined
    const binding = {version: 1, deviceId: id, requestId}
    const res = await fetchImpl(sending ? path : path + '/' + requestId, {
      method: sending ? 'POST' : 'GET', credentials: 'same-origin', redirect: 'error', cache: 'no-store',
      signal: AbortSignal.timeout(12000),
      headers: { Authorization: 'Bearer ' + token, 'X-Sora-Client': 'web',
        ...(sending && { 'Content-Type': 'application/json' }) },
      body: sending ? JSON.stringify({ ...binding, envelope }) : undefined,
    })
    authorize(requestId)
    if (!sending && !res.ok) throw Error('UNKNOWN')
    if (errors[res.status]) return { ...binding, ok: false, error: errors[res.status] }
    // Never retry the write. A second 202 leaves the request unresolved.
    if (res.status === 202 && sending) return transfer(requestId)
    if (res.status !== 200) throw Error('UNKNOWN')
    const body = await res.json()
    if (!body || typeof body.envelope !== 'string' || !body.envelope) throw Error('UNKNOWN')
    const reply = await channel.open(body.envelope, binding)
    authorize(requestId)
    if (reply?.version !== 1 || reply.deviceId !== id || reply.requestId !== requestId) throw Error('UNKNOWN')
    return reply
  }
  return {
    device,
    async send(request) {
      const {requestId, version, operation} = request
      authorize(requestId)
      if (version !== 1 || !allowedOperation(operation)) throw Error('INVALID_REQUEST')
      const envelope = await channel.seal({ ...request, deviceId: id, expiresAt: Date.now() + 30000 })
      if (typeof envelope !== 'string' || !envelope) throw Error('UNLINKED')
      return transfer(requestId, envelope)
    },
    status: requestId => transfer(requestId),
  }
}

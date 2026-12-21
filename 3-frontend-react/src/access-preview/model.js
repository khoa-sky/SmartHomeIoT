// Only synthetic data belongs here. This module has no API or hub dependencies.
export const key = 'sora.access.preview.v1'
const minute = 60000
export function request(now, id = 'phone') {
  return {
    id,
    name: 'iPhone 15 Pro',
    platform: 'Safari · iOS 18',
    created: now,
    expires: now + 15 * minute,
    status: 'pending',
    code: String(Math.floor(100000 + Math.random() * 900000)),
  }
}
export function seed(now = Date.now()) {
  const device = (id, name, platform, ago) => ({
    id,
    name,
    platform,
    last: now - ago * minute,
    active: true,
    trusted: true,
  })
  return {
    profiles: {
      admin: { name: 'Minh Khoa', email: 'admin@example.com' },
      user: { name: 'Nguyễn An', email: 'an.nguyen@example.com' },
    },
    devices: {
      admin: [
        device('admin', 'Máy tính quản trị', 'Chrome · Windows', 0),
        device('tablet', 'iPad Air', 'Safari · iPadOS', 32),
      ],
      user: [
        device('laptop', 'MacBook Air', 'Chrome · macOS', 2),
        device('app', 'Galaxy S24', 'Sora Home · Android', 18),
      ],
    },
    request: request(now),
    locked: false,
    temporary: false,
    history: [
      {
        id: 'start',
        at: now - 2 * minute,
        actor: 'user',
        action: 'Đăng nhập',
        target: 'MacBook Air',
        result: 'Thành công',
      },
    ],
  }
}
export function update(prev, cmd, now = Date.now()) {
  const { type, actor, id } = cmd
  const s = structuredClone(prev)
  const r = s.request
  if (r.status === 'pending' && now >= r.expires) r.status = 'expired'
  const admin = actor === 'admin'
  if (!admin && actor !== 'user') return prev
  const role = cmd.role || actor
  if (!admin && role !== actor) return prev
  const list = s.devices[role]
  const d = list.find((x) => x.id === id)
  const log = (action, target) =>
    s.history.unshift({
      id: String(now) + '-' + s.history.length,
      at: now,
      actor,
      action,
      target,
      result: 'Thành công',
    })
  const close = () => {
    list.forEach((x) => (x.active = false))
    if (role === 'user' && ['pending', 'approved'].includes(r.status))
      r.status = 'cancelled'
  }
  switch (type) {
    case 'expire':
      break
    case 'request':
      if (s.locked || s.temporary || r.status === 'pending') return s
      s.request = request(now, 'phone-' + now)
      break
    case 'approved':
    case 'rejected':
    case 'cancelled':
      if (
        (type === 'cancelled' ? admin : !admin) ||
        id !== r.id ||
        r.status !== 'pending' ||
        s.locked
      )
        return s
      r.status = type
      log(
        {
          approved: 'Duyệt thiết bị',
          rejected: 'Từ chối',
          cancelled: 'Hủy yêu cầu',
        }[type],
        r.name,
      )
      break
    case 'claim':
      if (
        admin ||
        id !== r.id ||
        r.status !== 'approved' ||
        s.locked ||
        s.temporary ||
        now >= r.expires
      )
        return s
      r.status = 'used'
      s.devices.user.push({
        id,
        name: r.name,
        platform: r.platform,
        last: now,
        active: true,
        trusted: true,
      })
      log('Đăng nhập', r.name)
      break
    case 'lock':
    case 'unlock':
    case 'reset':
      if (!admin || role !== 'user') return prev
      if (type !== 'unlock') close()
      if (type === 'reset') s.temporary = true
      else s.locked = type === 'lock'
      log(
        {
          lock: 'Khóa tài khoản',
          unlock: 'Mở khóa',
          reset: 'Cấp lại mật khẩu',
        }[type],
        s.profiles.user.name,
      )
      break
    case 'password':
      close()
      if (role === 'user') s.temporary = false
      log('Đổi mật khẩu', s.profiles[role].name)
      break
    case 'save':
      s.profiles[role] = { name: cmd.profile.name, email: cmd.profile.email }
      log('Cập nhật hồ sơ', cmd.profile.name)
      break
    case 'end':
    case 'revoke':
      if (!d) return prev
      d.active = false
      if (type === 'revoke') d.trusted = false
      log(type === 'end' ? 'Đăng xuất' : 'Thu hồi tin cậy', d.name)
      break
    case 'others':
      list.forEach((x) => {
        if (x.id !== id) x.active = false
      })
      log('Đăng xuất phiên khác', s.profiles[role].name)
      break
    case 'login':
      if (!d || !d.trusted || (!admin && (s.locked || s.temporary))) return prev
      d.active = true
      d.last = now
      log('Đăng nhập', d.name)
      break
    default:
      return prev
  }
  return s
}
export function read() {
  return JSON.parse(localStorage.getItem(key) || 'null')
}
// Serialize decisions from two preview tabs on localhost.
export function commit(cmd) {
  return navigator.locks.request(key, () => {
    const s = cmd.type === 'seed' ? seed() : update(read() || seed(), cmd)
    localStorage.setItem(key, JSON.stringify(s))
    return s
  })
}

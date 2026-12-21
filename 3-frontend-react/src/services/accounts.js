import { getAccessToken } from './apiClient'

export async function accountRequest(path, body) {
  const jwt = getAccessToken()
  const res = await fetch('/api/' + path, {
    method: body ? 'POST' : 'GET',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: {
      'X-Sora-Client': 'web',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(jwt ? { Authorization: 'Bearer ' + jwt } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const message = {
      401: 'Thông tin xác thực không hợp lệ hoặc đã hết hạn.',
      403: 'Bạn không có quyền thực hiện thao tác này.',
      409: 'Yêu cầu không còn hiệu lực.',
      429: 'Quá nhiều lần thử. Hãy thử lại sau một phút.',
    }
    throw Object.assign(
      new Error(
        message[res.status] ||
          data.error ||
          'Không thể hoàn tất. Kiểm tra kết nối và thử lại.',
      ),
      { status: res.status },
    )
  }
  return data
}

export function browserLabel() {
  const ua = navigator.userAgent
  const platform = /Android/.test(ua)
    ? 'Android'
    : /iPhone|iPad/.test(ua)
      ? 'iOS'
      : /Windows/.test(ua)
        ? 'Windows'
        : /Mac/.test(ua)
          ? 'macOS'
          : 'Máy tính'
  const browser = /Edg/.test(ua)
    ? 'Edge'
    : /Firefox/.test(ua)
      ? 'Firefox'
      : /Chrome/.test(ua)
        ? 'Chrome'
        : /Safari/.test(ua)
          ? 'Safari'
          : 'Web'
  return browser + ' · ' + platform
}

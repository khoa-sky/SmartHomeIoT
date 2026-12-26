import { buildApiUrl, getAccessToken } from './apiClient'

export let installPrompt
export let waitingWorker
const changed = () => window.dispatchEvent(new Event('sora:pwa'))
const key = 'sora.push.binding.v1'

export function registerPwa() {
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault()
    installPrompt = event
    changed()
  })
  window.addEventListener('appinstalled', () => { installPrompt = null; changed() })
  if (!import.meta.env.PROD || !navigator.serviceWorker || !window.isSecureContext) return
  navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then(reg => {
    function check() {
      if (navigator.serviceWorker.controller && reg.waiting) {
        waitingWorker = reg.waiting
        changed()
      }
    }
    check()
    reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', check))
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) reg.update().catch(() => {})
    })
  }).catch(() => { window.soraWorkerFailed = true; changed() })
}

export async function installApp() {
  const prompt = installPrompt
  if (!prompt) return
  installPrompt = null
  changed()
  await prompt.prompt()
}
export function applyUpdate() {
  if (!waitingWorker || waitingWorker.state !== 'installed') return
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once:true })
  waitingWorker.postMessage('apply-update')
}

export async function pushRequest(path, method = 'GET', data) {
  const token = getAccessToken()
  if (!token) throw Error('Hãy đăng nhập lại để quản lý thông báo.')
  const response = await fetch(buildApiUrl('/api/push/' + path), {
    method, cache:'no-store', signal:AbortSignal.timeout(12000),
    headers: { 'X-Sora-Client':'web', Authorization:'Bearer ' + token, 'Content-Type':'application/json' },
    body: data === undefined ? undefined : JSON.stringify(data),
  })
  if (!response.ok && !(method === 'DELETE' && response.status === 404))
    throw Error(response.status === 401 ? 'Hãy đăng nhập lại.' : 'Chưa thực hiện được. Kiểm tra mạng và thử lại.')
  return response.status === 204 || method === 'DELETE' ? {} : response.json()
}
export function binding() {
  try { return JSON.parse(localStorage.getItem(key)) } catch { return null }
}
export async function disablePush() {
  const saved = binding()
  if (!saved) return
  const reg = await navigator.serviceWorker?.getRegistration()
  const sub = await reg?.pushManager?.getSubscription()
  if (sub) await sub.unsubscribe()
  localStorage.removeItem(key)
  await pushRequest('subscriptions/' + encodeURIComponent(saved.id), 'DELETE')
}

export async function enablePush(user, publicKey) {
  if (await Notification.requestPermission() !== 'granted') throw Error('Hãy cho phép thông báo trong cài đặt trình duyệt.')
  const reg = await navigator.serviceWorker.getRegistration()
  if (!reg?.active) throw Error('Ứng dụng đang khởi tạo. Hãy thử lại sau ít giây.')
  if (binding() && binding().user !== user) await disablePush().catch(() => {})
  const raw = publicKey.replace(/-/g,'+').replace(/_/g,'/')
  const applicationServerKey = Uint8Array.from(atob(raw), c => c.charCodeAt(0))
  const sub = await reg.pushManager.subscribe({ userVisibleOnly:true, applicationServerKey })
  try {
    const {id} = await pushRequest('subscriptions','POST',sub.toJSON())
    if (!id) throw Error('Chưa thể đăng ký nhận thông báo.')
    localStorage.setItem(key,JSON.stringify({id,user}))
    return id
  } catch (error) {
    await sub.unsubscribe().catch(() => {})
    throw error
  }
}

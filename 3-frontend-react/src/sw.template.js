// Vite injects only public, same-origin build assets. Never store API responses.
const version = '__BUILD_ID__'
const name = 'sora-static-' + version
const assets = new Set(__STATIC_FILES__)
self.addEventListener('install', event => {
  event.waitUntil(caches.open(name).then(cache => cache.addAll([...assets])))
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('sora-static-') && key !== name) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('message', event => {
  if (event.data === 'apply-update') event.waitUntil(self.skipWaiting())
})
self.addEventListener('fetch', event => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== location.origin ||
    request.headers.has('authorization') || url.search || /^\/(api|hubs|downloads|sim)(\/|$)/.test(url.pathname)) return
  if (request.mode === 'navigate' && url.pathname === '/') {
    event.respondWith(fetch(request).catch(() => caches.match('/offline.html')))
  } else if (assets.has(url.pathname)) {
    event.respondWith(caches.open(name).then(cache => cache.match(request)).then(hit => hit || fetch(request)))
  }
})
self.addEventListener('push', event => {
  let payload
  try { payload = event.data.json() } catch { return }
  if (!payload || !['fire','offline','online','test'].includes(payload.type)) return
  event.waitUntil(self.registration.showNotification(payload.title || 'Sora Home', {
    body: payload.body, tag: payload.tag || payload.type, icon:'/sora-192.png',
    data:{ type:payload.type }
  }))
})
self.addEventListener('notificationclick', event => {
  event.notification.close()
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({type:'window', includeUncontrolled:true})
    const tab = windows.find(client => new URL(client.url).origin === location.origin)
    if (!tab) return self.clients.openWindow('/#sora-alert')
    await tab.focus()
    tab.postMessage('sora-alert')
  })())
})

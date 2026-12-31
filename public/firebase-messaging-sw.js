const SHELL_CACHE = 'ruben-shell-dev'
const SHELL_CACHE_PREFIX = 'ruben-shell-'
const SHELL_FILES = [
  '/',
  '/manifest.webmanifest',
  '/icons/ruben-192.svg',
  '/icons/ruben-512.svg',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_FILES))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key.startsWith(SHELL_CACHE_PREFIX) && key !== SHELL_CACHE)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then((response) => response)
        .catch(async () => (await caches.match('/')) ?? Response.error()),
    )
    return
  }

  if (!['script', 'style', 'font', 'image', 'manifest'].includes(request.destination)) return

  event.respondWith(
    caches.open(SHELL_CACHE).then(async (cache) => {
      const cached = await cache.match(request)
      if (cached) return cached
      const response = await fetch(request)
      if (response.ok) await cache.put(request, response.clone())
      return response
    }),
  )
})

self.addEventListener('push', (event) => {
  let payload
  try {
    payload = event.data?.json() ?? {}
  } catch {
    payload = { data: { body: event.data?.text() ?? '' } }
  }

  const data = payload.data ?? payload
  const title = data.title || 'Ruben'
  event.waitUntil(self.registration.showNotification(title, {
    body: data.body || 'Your new briefing is ready.',
    data: { url: data.url || '/' },
  }))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = new URL(event.notification.data?.url || '/', self.location.origin)
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
    const appWindow = windows.find((client) => new URL(client.url).origin === target.origin)
    return appWindow ? appWindow.focus() : self.clients.openWindow(target.href)
  }))
})

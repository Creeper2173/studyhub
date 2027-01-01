// Scope data to this project even when several Pages sites share one origin.
const prefix = `studyhub:${self.registration.scope}:`
const version = prefix + '4.3.1'
const assets =
  /^(?:(?:study|weather|flight)\.js|(?:study|demos)\.css|assets\/(?:compact\/|fonts\/)?[\w-]+\.(?:avif|webp|png|woff2))(?:\?v=[\d.]+)?$/
function eligible(url) {
  return (
    typeof url === 'string' &&
    url.startsWith(self.registration.scope) &&
    assets.test(url.slice(self.registration.scope.length))
  )
}
self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys()
      await Promise.all(
        names.filter((key) => key.startsWith(prefix) && key !== version).map((key) => caches.delete(key)),
      )
      await self.clients.claim()
    })(),
  )
})

// The first document loads before the worker. Copy only already downloaded bytes,
// without making a second network request or prefetching unseen sections.
self.addEventListener('message', (event) => {
  if (!event.source?.url.startsWith(self.registration.scope) || !Array.isArray(event.data)) return
  event.waitUntil(
    (async () => {
      const cache = await caches.open(version)
      await Promise.allSettled(
        event.data.filter(eligible).map(async (url) => {
          if (await cache.match(url)) return
          const response = await fetch(url, { mode: 'same-origin', cache: 'only-if-cached' })
          if (response.status === 200 && !response.redirected) await cache.put(url, response)
        }),
      )
    })(),
  )
})

// HTML, APKs, video and range requests always follow normal browser networking.
self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || request.headers.has('Range') || !eligible(request.url)) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(version).catch(() => null)
      if (!cache) return fetch(request)
      if (request.cache !== 'reload' && request.cache !== 'no-store') {
        const hit = await cache.match(request).catch(() => null)
        if (hit) return hit
      }
      const response = await fetch(request)
      if (response.status === 200 && !response.redirected && request.cache !== 'no-store')
        event.waitUntil(cache.put(request, response.clone()).catch(() => {}))
      return response
    })(),
  )
})

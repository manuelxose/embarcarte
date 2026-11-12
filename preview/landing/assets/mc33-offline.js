/* Local demo only. Never cache authenticated endpoints or unrelated pages. */
const CACHE = 'mc33-demo-v1';
const DEMO = '/internal/demo';
const asset = (path) =>
  /^\/(?:main|polyfills|chunk)-?[\w-]*\.js$/.test(path) || path === '/styles.css';

self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('message', (event) => {
  if (event.data?.type !== 'MC33_CACHE_DEMO' || !event.ports[0]) return;
  event.waitUntil(
    (async () => {
      try {
        const client = await self.clients.get(event.source.id);
        if (!client || new URL(client.url).pathname !== DEMO)
          throw new Error('UNAUTHORIZED_CLIENT');
        const paths = [
          ...new Set(
            event.data.resources
              .map((url) => {
                const parsed = new URL(url, self.location.origin);
                return parsed.origin === self.location.origin && asset(parsed.pathname)
                  ? parsed.pathname
                  : null;
              })
              .filter(Boolean),
          ),
        ];
        if (!paths.some((path) => path.startsWith('/main'))) throw new Error('MISSING_ENTRY');
        const cache = await caches.open(CACHE);
        for (const path of [DEMO, ...paths]) {
          const response = await fetch(path, { cache: 'reload', credentials: 'same-origin' });
          if (!response.ok) throw new Error('CACHE_FAILED');
          await cache.put(path, response);
        }
        event.ports[0].postMessage({ ready: true });
      } catch {
        event.ports[0].postMessage({ ready: false });
      }
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (
    event.request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    !(url.pathname === DEMO || asset(url.pathname))
  )
    return;
  event.respondWith(
    (async () => {
      const client = event.clientId ? await self.clients.get(event.clientId) : null;
      if (event.request.mode !== 'navigate' && (!client || new URL(client.url).pathname !== DEMO))
        return fetch(event.request);
      try {
        const response = await fetch(event.request);
        if (response.ok) {
          const cache = await caches.open(CACHE);
          await cache.put(url.pathname, response.clone());
        }
        return response;
      } catch {
        return (await caches.match(url.pathname)) ?? Response.error();
      }
    })(),
  );
});

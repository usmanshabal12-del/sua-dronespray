const CACHE_NAME = 'sua-dronespray-v2';
const PRECACHE_ASSETS = ['/manifest.json', '/sua-logo.jpeg'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

async function networkFirst(request, { isNavigation = false } = {}) {
  try {
    const fetchRequest = isNavigation
      ? new Request(request, { cache: 'no-cache' })
      : request;
    const response = await fetch(fetchRequest);
    if (response && response.status === 200 && response.type === 'basic') {
      const clone = response.clone();
      caches
        .open(CACHE_NAME)
        .then((cache) => cache.put(request, clone))
        .catch(() => {});
    }
    return response;
  } catch {
    const cached = await caches.match(request);
    if (cached) return cached;
    if (isNavigation) {
      const fallback = await caches.match('/');
      if (fallback) return fallback;
    }
    throw new Error('Offline and not cached');
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never intercept API calls, HMR streams, or the service worker script itself
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/_next/webpack-hmr') ||
    url.pathname === '/sw.js'
  ) {
    return;
  }

  // Strict Network-First for HTML navigations and Next.js static build chunks
  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, { isNavigation: true }));
    return;
  }

  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(networkFirst(request));
    return;
  }

  // Network-First for all other same-origin GET assets, falling back to cache offline
  event.respondWith(networkFirst(request));
});

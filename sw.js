const CACHE = 'menu-pwa-v6-7-12-criteria';
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './manifest.webmanifest?v=676',
  './icon-192-v676.png',
  './icon-512-v676.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache =>
      Promise.all(CORE.map(url => cache.add(url).catch(() => null)))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k.startsWith('menu-pwa-') && k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

async function networkFirst(request) {
  try {
    const response = await fetch(request, {cache:'no-store'});
    const cache = await caches.open(CACHE);
    if (response && response.ok) cache.put(request, response.clone());
    return response;
  } catch (e) {
    return (await caches.match(request)) || Response.error();
  }
}

async function cacheFirst(request) {
  const hit = await caches.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  const cache = await caches.open(CACHE);
  if (response && response.ok) cache.put(request, response.clone());
  return response;
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  const isNavigation = req.mode === 'navigate';
  const isHTML = url.pathname.endsWith('/') || url.pathname.endsWith('.html');
  const isCDN = url.hostname.includes('cdn.jsdelivr.net');

  if (isNavigation || isHTML || isCDN || url.pathname.endsWith("manifest.webmanifest")) {
    event.respondWith(networkFirst(req));
  } else {
    event.respondWith(cacheFirst(req));
  }
});

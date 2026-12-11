// Caché sin conexión. App: se sirve de caché y se actualiza en segundo plano.
// Preguntas (data/): primero red (siempre lo último), caché si no hay conexión.
const APP = 'app-v1';
const DATA = 'data-v1';
const SHELL = ['./', 'index.html', 'styles.css', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/app.js', 'js/bank.js', 'js/store.js', 'js/scoring.js', 'js/shuffle.js', 'js/select.js', 'js/stats.js', 'js/report.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(APP).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== APP && k !== DATA).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const key = url.pathname.endsWith('/') ? new Request(url.origin + url.pathname) : e.request;
  if (url.pathname.includes('/data/')) {
    e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(DATA).then(c => c.put(url.pathname, copy)); }
      return r;
    }).catch(() => caches.match(url.pathname, { cacheName: DATA }).then(r => r || Response.error())));
    return;
  }
  e.respondWith(caches.open(APP).then(async c => {
    const hit = await c.match(key, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok) c.put(key, r.clone()); return r; }).catch(() => null);
    return hit || (await net) || (e.request.mode === 'navigate' ? c.match('index.html') : Response.error());
  }));
});

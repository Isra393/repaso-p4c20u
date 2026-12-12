// Caché sin conexión. App: se sirve de caché y se actualiza en segundo plano.
// Preguntas (data/): primero red (siempre lo último), caché si no hay conexión.
const APP = 'app-v2';
const DATA = 'data-v1';
const SHELL = ['./', 'index.html', 'styles.css', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/app.js', 'js/bank.js', 'js/store.js', 'js/scoring.js', 'js/shuffle.js', 'js/select.js', 'js/stats.js', 'js/report.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(APP).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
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
    // Red primero, pero si tarda más de 1,5 s (cobertura mala) se usa la copia guardada.
    const net = fetch(e.request, { cache: 'no-cache' });
    e.waitUntil(net.then(r => {
      if (!r.ok) return;
      const copy = r.clone(); // clonar ya, antes de que la página lea el cuerpo
      return caches.open(DATA).then(c => c.put(url.pathname, copy));
    }).catch(() => {}));
    const cached = () => caches.match(url.pathname, { cacheName: DATA });
    const viaNet = net.catch(() => cached().then(r => r || Response.error())); // sin conexión: copia al momento
    const slow = new Promise(res => setTimeout(res, 1500)).then(cached).then(r => r || viaNet);
    e.respondWith(Promise.race([viaNet, slow]));
    return;
  }
  e.respondWith(caches.open(APP).then(async c => {
    const hit = await c.match(key, { ignoreSearch: true });
    const net = fetch(e.request, { cache: 'no-cache' })
      .then(async r => { if (r.ok) await c.put(key, r.clone()); return r; }).catch(() => null);
    if (hit) e.waitUntil(net);
    return hit || (await net) || (e.request.mode === 'navigate' ? c.match('index.html') : Response.error());
  }));
});

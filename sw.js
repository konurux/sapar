// Свои файлы: сначала сеть, без сети запас. Карта, шрифты и библиотеки: сначала запас.
const NAME = 'sapar-1', FAST = /(tiles\.openfreemap\.org\/(planet\/|fonts|sprites|natural)|elevation-tiles-prod|cdn\.jsdelivr\.net|fonts\.gstatic\.com)/, FRESH = /(tiles\.openfreemap\.org|fonts\.googleapis\.com)/;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('sapar-') && k !== NAME) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', e => {
  const { request: q } = e, own = q.url.startsWith(self.registration.scope); if (q.method !== 'GET' || q.headers.has('range')) return;
  const keep = async r => { if (r.ok && r.type !== 'opaque') { const c = r.clone(); caches.open(NAME).then(x => x.put(q, c)).catch(() => { }); } return r; }, stock = () => caches.match(q, { ignoreSearch: own, ignoreVary: true });
  const isTile = FAST.test(q.url) && !/\/planet$/.test(q.url);
  if (isTile) e.respondWith((async () => await stock() || keep(await fetch(q)))());
  else if (own || FRESH.test(q.url)) e.respondWith((async () => { try { return await keep(await fetch(q)); } catch (x) { const r = await stock() || (own && q.mode === 'navigate' && await caches.match('index.html')); if (r) return r; throw x; } })());
});

// Код сайта берём из запаса устройства, поэтому повторный вход быстрый. Новая версия скачивается целиком в фоне и включается со следующего открытия.
// V и SUMS (контрольные суммы файлов) заполняет build.py: запускать перед каждой публикацией, иначе люди останутся на старой версии.
const V = 'c199c94dee';
const SUMS = {'': '63a4311b', 'along.js': '7ed46e63', 'app.js': '8f2ae3dc', 'ask.html': 'd3026fb5', 'ask.js': '2c14dbeb', 'brain.js': '7606676d', 'full.js': 'a1b87e7f', 'guide.js': 'eafd2c43', 'home.js': 'ed10d51b', 'i18n.js': '7672de3c', 'icon.svg': 'e78d02e8', 'icons.js': '3b101069', 'index.html': '63a4311b', 'lake.js': '884b83b6', 'lang-en.js': '4c0b39c5', 'lang-ky.js': '62bf932e', 'live.html': '86387b3e', 'live.js': '4033282b', 'locate.js': '4584fe97', 'manifest.webmanifest': 'e04ff8ce', 'map-style.js': 'e88d6630', 'map.html': '8bcb7ac2', 'me.html': 'a8d4cec8', 'me.js': 'a2d55af6', 'nav.js': 'e8367c15', 'nur.js': '7ba8d680', 'offline.js': '105a510f', 'pass.html': '0f4b8775', 'pass.js': '7f56ce7a', 'photo.html': '4c01ca8d', 'photo.js': 'f499b150', 'phrases.js': '37750224', 'pick.html': 'd439df24', 'pick.js': '9c9286e7', 'place.html': '2054e103', 'place.js': '7b509e31', 'places.js': '49491c07', 'progress.js': '20fa13be', 'quests.js': '756f0846', 'recog-worker.js': '1e16aee7', 'recog.js': 'd036edce', 'roads.js': '6cc840db', 'route-page.js': '762ebb57', 'route.html': '437cd81c', 'route.js': '4d61a569', 'sapar.css': '23339d0f', 'sapar.js': '86cf42ab', 'site.css': '70b4f731', 'stamps.js': '3c030d05', 'start.js': '5ac215af', 'store.js': 'b1b79a78', 'style.css': '7243ef45', 'sun.js': '409a0da1', 'theme.js': 'a0a04cf7', 'tools.html': '950a7ff3', 'tools.js': 'b009ba32', 'trip.js': '53aa3a5c', 'ui.js': '467e6552', 'weather.js': '42980158', 'refs.json': '23f95ad3'};
const CODE = 'sapar-code-' + V, NAME = 'sapar-1', FAST = /(tiles\.openfreemap\.org\/(planet\/|fonts|sprites|natural)|elevation-tiles-prod|cdn\.jsdelivr\.net|fonts\.gstatic\.com|fonts\.googleapis\.com)/, FRESH = /tiles\.openfreemap\.org/;
const HOME = self.registration.scope, own = u => u.startsWith(HOME), isImg = u => own(u) && u.includes('/img/'), bare = u => u.split(/[?#]/)[0];
// Сразу после публикации сервер может отдать старый файл: такой в запас не кладём, чтобы версии не смешались
const same = async (u, r) => { const want = SUMS[u.slice(HOME.length)]; if (!want) return true; const h = await crypto.subtle.digest('SHA-1', await r.clone().arrayBuffer()); return [...new Uint8Array(h)].slice(0, 4).map(b => b.toString(16).padStart(2, '0')).join('') === want; };
self.addEventListener('install', e => e.waitUntil((async () => {
  const want = new Set(Object.keys(SUMS).filter(f => !/^(lang-|refs)/.test(f)).map(f => HOME + f)); // и то, что человек уже сохранил: языки, образцы для камеры
  for (const k of await caches.keys()) if (k.startsWith('sapar-code-') || k === NAME) for (const q of await (await caches.open(k)).keys()) if (own(q.url) && !isImg(q.url)) want.add(bare(q.url));
  const box = await caches.open(CODE), todo = [...want], work = async () => { while (todo.length) { const u = todo.pop(), r = await fetch(u, { cache: 'no-cache' }); if (r.ok) { if (!await same(u, r)) throw new Error('старая версия: ' + u); await box.put(u, r); } else if (r.status !== 404) throw new Error(u); } };
  await Promise.all([work(), work(), work(), work()]); await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('sapar-') && k !== NAME && k !== CODE) await caches.delete(k);
  const c = await caches.open(NAME); for (const q of await c.keys()) if (own(q.url) && (!isImg(q.url) || q.url.includes('.jpg'))) await c.delete(q);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const q = e.request, u = q.url; if (q.method !== 'GET' || q.headers.has('range')) return;
  const save = (name, key, r) => { if (r.ok && r.type !== 'opaque') { const c = r.clone(); e.waitUntil(caches.open(name).then(x => x.put(key, c)).catch(() => { })); } return r; };
  const stock = async (name, key, opt) => (await caches.open(name)).match(key, opt);
  if (isImg(u) || (FAST.test(u) && !/\/planet$/.test(u))) e.respondWith((async () => await stock(NAME, q, { ignoreVary: true }) || save(NAME, q, await fetch(q)))());
  else if (own(u)) e.respondWith((async () => {
    const key = bare(u), r = await stock(CODE, key); if (r) return r;
    try { const n = await fetch(key, { cache: 'no-cache' }); return n.ok && await same(key, n) ? save(CODE, key, n) : n; } catch (x) { const h = q.mode === 'navigate' && await stock(CODE, HOME + 'index.html'); if (h) return h; throw x; }
  })());
  else if (FRESH.test(u)) e.respondWith((async () => { // свежий адрес карты, но не ждём дольше полутора секунд, если есть запас
    const old = await stock(NAME, q, { ignoreVary: true }), net = fetch(q).then(r => save(NAME, q, r)); if (!old) return net;
    return Promise.race([net.catch(() => old), new Promise(ok => setTimeout(ok, 1500, old))]);
  })());
});

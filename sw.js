// Код сайта берём из запаса устройства, поэтому повторный вход быстрый. Новая версия скачивается целиком в фоне и включается со следующего открытия.
// V и SUMS (контрольные суммы файлов) заполняет build.py: запускать перед каждой публикацией, иначе люди останутся на старой версии.
const V = 'dce68221bd';
const SUMS = {'': 'a79b46b3', 'along.js': '7ed46e63', 'app.js': '7783db73', 'ask.html': '8dbbef96', 'ask.js': '2c14dbeb', 'awards.js': '9d4574d8', 'brain.js': 'a25f575d', 'cost.js': '6f0b59ab', 'full.js': 'a1b87e7f', 'guide.js': '73db598f', 'home.js': '7b88a3c2', 'i18n.js': '7672de3c', 'icon.svg': 'e78d02e8', 'icons.js': '3b101069', 'index.html': 'a79b46b3', 'lake-map.js': '8615b518', 'lake.js': '022c1e75', 'lang-en.js': 'd7b84987', 'lang-ky.js': '7df434c9', 'list.js': 'e0258b94', 'live.html': '154e38a6', 'live.js': '246f7371', 'locate.js': '4584fe97', 'manifest.webmanifest': '6c36cb06', 'map-style.js': '917d2170', 'map.html': '0df5fb70', 'me.html': '2427dc32', 'me.js': 'afb00f77', 'nav.js': 'e8367c15', 'nur.js': 'fd37ea51', 'offline.js': 'e0863e36', 'pass.html': 'eda23a9f', 'pass.js': '337a5ae7', 'photo.html': '26511986', 'photo.js': 'f499b150', 'phrases.js': '37750224', 'pick.html': '53f6f224', 'pick.js': 'b34fdca3', 'place.html': '1fb7929a', 'place.js': 'a3cedd30', 'places.html': '504de9d1', 'places.js': '39fc8d46', 'play.js': '2fed9414', 'progress.js': 'e54a00ab', 'recog-worker.js': '1e16aee7', 'recog.js': 'a468a00f', 'roads.js': '53ecca9f', 'round.html': '7c402e67', 'round.js': '937b3c53', 'route-page.js': '88989432', 'route.html': '6a2caece', 'route.js': '4d61a569', 'sapar.css': '6d944971', 'sapar.js': '86cf42ab', 'site.css': '425827e7', 'stamps.js': 'cb67cb86', 'start.js': '5ac215af', 'store.js': 'b1b79a78', 'style.css': 'f73ae135', 'sun.js': '409a0da1', 'theme.js': '38570110', 'tools.html': '35d229b4', 'tools.js': '0b4ac24e', 'transit.js': '6c2bb56e', 'trip.js': 'ef8c0747', 'tripcard.js': 'ac0b27e0', 'ui.js': '056d6925', 'way.js': 'e16ecc96', 'weather.js': '42980158', 'refs.json': '23f95ad3'};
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
  const c = await caches.open(NAME); for (const q of await c.keys()) if (own(q.url) && (!isImg(q.url) || /\.jpg|\/oak\.webp/.test(q.url))) await c.delete(q);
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

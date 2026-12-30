// Код сайта берём из запаса устройства, поэтому повторный вход быстрый. Новая версия скачивается целиком в фоне и включается со следующего открытия.
// V и SUMS (контрольные суммы файлов) заполняет build.py: запускать перед каждой публикацией, иначе люди останутся на старой версии.
const V = '4098ed7150';
const SUMS = {'': '726eed22', 'along.js': '7ed46e63', 'app.js': '997862b9', 'arrive.js': 'be83ac1a', 'ask.html': 'd79bb0a8', 'ask.js': '2c14dbeb', 'awards.js': '5fdff80c', 'brain.js': '013034e3', 'cost.js': '7f3050a1', 'full.js': 'a1b87e7f', 'guide.js': 'da209cc8', 'home.js': 'da542b5e', 'i18n.js': '7672de3c', 'icon.svg': 'e78d02e8', 'icons.js': '64b2ecce', 'index.html': '726eed22', 'lake-map.js': '8615b518', 'lake.js': '022c1e75', 'lang-en.js': '763b9e14', 'lang-ky.js': '65cf9d69', 'list.js': '0b171d52', 'live.html': '3482e53b', 'live.js': 'cf7b8ad9', 'locate.js': '78b9fb01', 'manifest.webmanifest': '6c36cb06', 'map-style.js': '7264294e', 'map.html': '807dc61f', 'me.html': '770af636', 'me.js': '4b9805d8', 'nav.js': 'e8367c15', 'near.js': 'ca1f75ca', 'nur.js': 'f05fefb0', 'offline.js': '62c79fda', 'party.js': '6f8a2ea3', 'pass.html': '5a41e0c9', 'pass.js': '8b2e51e5', 'photo.html': '26511986', 'photo.js': 'e6b0f037', 'phrases.js': '37750224', 'pick.html': '52843ddd', 'pick.js': 'b34fdca3', 'place.html': 'bba8755f', 'place.js': '618fef02', 'places.html': '19514cd6', 'places.js': 'e4444e17', 'play.js': 'fbceed79', 'progress.js': '80e240eb', 'recog-worker.js': '1e16aee7', 'recog.js': '0795b08b', 'roads.js': 'a489e7f5', 'round.html': '7c402e67', 'round.js': '6cf2f5df', 'route-page.js': '04a0ac42', 'route.html': '79bab570', 'route.js': '4d61a569', 'sapar.css': '5a6fe277', 'sapar.js': '86cf42ab', 'site.css': 'fc630f26', 'stamps.js': '4284442b', 'start.js': 'b8678902', 'stay.js': '2180bbb1', 'store.js': 'b1b79a78', 'style.css': '8fa59f4e', 'sun.js': '409a0da1', 'surprise.js': '9b7fb5e6', 'theme.js': '38570110', 'tools.html': '62f43b90', 'tools.js': '59bbec03', 'transit.js': 'edd52283', 'trip.js': 'f3799b66', 'tripcard.js': 'ac0b27e0', 'ui.js': '056d6925', 'way.js': 'decc4208', 'weather.js': '42980158', 'refs.json': '23f95ad3'};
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

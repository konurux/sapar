// Код сайта берём из запаса устройства, поэтому повторный вход быстрый. Новая версия скачивается целиком в фоне и включается со следующего открытия.
// V и SUMS (контрольные суммы файлов) заполняет build.py: запускать перед каждой публикацией, иначе люди останутся на старой версии.
const V = 'dd114dd844';
const SUMS = {'': '6199f984', 'along.js': 'cc5bc4c5', 'app.js': 'b5aae6c5', 'arrive.js': 'be83ac1a', 'ask.html': 'e9d7d9a4', 'ask.js': '8716ed0b', 'awards.js': 'e3198e76', 'borders.js': '01e4e68d', 'brain.js': '2c9add17', 'chuy.js': '740f9607', 'cost.js': '72ab1d0c', 'do.js': '2bd1dda6', 'eat.js': '8c81838d', 'full.js': 'a1b87e7f', 'guide.js': '80010fec', 'home.js': '82011873', 'i18n.js': '7672de3c', 'icon.svg': 'e78d02e8', 'icons.js': '56ac4a38', 'index.html': '6199f984', 'kids.js': 'c10319ac', 'lake-map.js': '8615b518', 'lake.js': '022c1e75', 'lang-en.js': '44ce1525', 'lang-ky.js': '7aa29d68', 'lines.js': '4a292d0c', 'list.js': 'b5cfad52', 'live.html': '58f6eddb', 'live.js': '82ea0736', 'locate.js': '78b9fb01', 'manifest.webmanifest': '6c36cb06', 'map-style.js': '7264294e', 'map.html': 'd8d9cd07', 'me.html': '9dffd91e', 'me.js': '4b9805d8', 'mind.js': 'ffc00284', 'nav.js': '29525bd7', 'near.js': 'a9fbcdb9', 'nur.js': 'f375600d', 'offline.js': '62c79fda', 'party.js': '6f8a2ea3', 'pass.html': '10b1ee2f', 'pass.js': '8b2e51e5', 'photo.html': '1995675b', 'photo.js': '6702a7a2', 'photos.js': 'dad62bc8', 'phrases.js': '37750224', 'pick.html': 'd93c0510', 'pick.js': 'cf475ab1', 'place.html': 'd6f12f12', 'place.js': '86f87c1b', 'places.html': '684752b5', 'places.js': 'c8422219', 'plan-view.js': '969ea356', 'planner.js': '42645bc1', 'play.js': 'b763660f', 'price.js': '5ef909c4', 'progress.js': '80e240eb', 'rates.js': '4c1a007c', 'recog-worker.js': '1e16aee7', 'recog.js': '733beebc', 'roads.js': '2fd30e8c', 'round.html': '3ff618b0', 'round.js': '9ed39092', 'route-page.js': '72b1e5af', 'route.html': '5d232d00', 'route.js': '4d61a569', 'sapar.css': '1c3dc877', 'sapar.js': '86cf42ab', 'shore.js': 'f0278ce8', 'site.css': 'ea12a22a', 'ski.js': 'd73130c7', 'small.js': '63bceed6', 'stamps.js': '3e8e9d0d', 'start.js': 'b8678902', 'stay.js': '902f7b8b', 'store.js': 'b1b79a78', 'style.css': 'b8877e33', 'sun.js': '409a0da1', 'surprise.js': '9b7fb5e6', 'swim.js': '6baafb06', 'theme.js': '73568a11', 'tools.html': 'ce1dca56', 'tools.js': '1e6bac14', 'transit.js': '237dd756', 'trip.js': '74c83cb9', 'tripcard.js': 'f5892082', 'ui.js': 'f6dc8930', 'warm.js': 'a320e180', 'way.js': 'd20204ff', 'weather.js': '3961abf4', 'refs.json': '306ee289'};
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
  await self.clients.claim(); // сначала берём страницы себе, потом убираем старый запас: иначе прежняя версия осталась бы без файлов и пошла за новыми
  for (const k of await caches.keys()) if (k.startsWith('sapar-') && k !== NAME && k !== CODE) await caches.delete(k);
  const c = await caches.open(NAME); for (const q of await c.keys()) if (own(q.url) && (!isImg(q.url) || /\.jpg|\/oak\.webp/.test(q.url))) await c.delete(q);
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

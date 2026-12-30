import { tt } from './i18n.js';
import { sapStyle, progress, maps, RATIO } from './map-style.js';
import { icon } from './icons.js';
import { road, needLines } from './roads.js';
import { TRIPS } from './guide.js';
import { HOME, START, nameOf, plan, title, unpack, days, best, pack } from './trip.js';
import { fullMap } from './full.js';
import { unknown, locate, ASK } from './locate.js';
import { PLACES, boundsOf, makePin, declutter, foldCredits, cityPin, CITY_BOX } from './places.js';

{ const b = document.createElement('button'); b.type = 'button'; b.id = 'orbit'; b.className = 'grow'; b.hidden = true; b.title = tt`Облететь место`; b.setAttribute('aria-label', tt`Облететь место`); b.innerHTML = icon('compass', 30); document.querySelector('#stage').append(b); }
const $ = s => document.querySelector(s), wait = ms => new Promise(r => setTimeout(r, ms));
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches, ms = n => CALM ? 0 : n;
const ALL = boundsOf(PLACES), EAST = [[74.1, 41.45], [78.75, 43.1]], byId = id => PLACES.find(p => p.id === id);
document.querySelectorAll('#splash i').forEach(e => e.innerHTML = SAPAR.intro); $('#logo i').innerHTML = SAPAR.small;
const seen = sessionStorage.getItem('sapar.seen'); sessionStorage.setItem('sapar.seen', 1); if (seen) $('#splash').remove();

let map, pins = {}, mode = 'list', run = 0, rider, trip = null, paused = false;

let sayT; function say(t, n = 2600) { clearTimeout(sayT); $('#say').textContent = t; $('#say').classList.add('on'); if (n) sayT = setTimeout(() => $('#say').classList.remove('on'), n); }
function show(id) { mode = id; $('#orbit').hidden = id !== 'place'; for (const k of ['list', 'place', 'trip']) $('#' + k).hidden = k !== id; $('#panel').scrollTop = 0; }
function mark(id) { for (const k in pins) { const c = pins[k].classList; c.toggle('on', k === id); c.toggle('dim', !!id && k !== id); pins[k].parentNode.style.zIndex = k === id ? 50 : 1; } chosen = id; tidy(); }
let full; // панель можно смахнуть вниз, карта займёт весь экран
function grip() { let y = null; const p = $('#panel'); p.addEventListener('touchstart', e => { y = p.scrollTop < 2 && !e.target.closest('#cards') ? e.touches[0].clientY : null; }, { passive: true }); p.addEventListener('touchend', e => { if (y !== null && e.changedTouches[0].clientY - y > 60 && innerWidth < 800) full.open(); y = null; }); }
// На телефоне объёмный рельеф нужен только при наклоне: плоская карта без него легче
let maplibregl; const PHONE = matchMedia('(pointer: coarse)').matches, lift = on => { if (PHONE && map && !!map.getTerrain() !== on) map.setTerrain(on ? { source: 'dem', exaggeration: 1.5 } : null); };
let chosen; const tidy = () => map && declutter(map, PLACES, pins, chosen);
function overview(d, area = ALL) { const c = map.cameraForBounds(area, { padding: { top: 100, bottom: 30, left: 30, right: 30 } }); map.easeTo({ center: c.center, zoom: c.zoom, bearing: 0, pitch: 0, duration: ms(d) }); }

// Маршрут одной линией: s — путь в проекции карты (по нему рисуется линия), km — по дорогам
const merc = ([x, y]) => [x / 360, Math.log(Math.tan(Math.PI / 4 + y * Math.PI / 360)) / 2 / Math.PI];
let pts, S, ends, KM, STOPS, LEN, TOTAL, AREA, RING = TRIPS[0].ids;
function setTrip(ids, back = false) {
  const p = plan(ids, back), path = [HOME, ...p.stops.map(s => s.id)], ring = HOME === 'bishkek' && back && ids.join() === RING.join(); STOPS = path.map((id, i) => ({ id, name: nameOf(id).replace('Башня ', '').replace('Каньон ', ''), night: p.stops[i - 1]?.night }));
  pts = []; S = []; ends = [0]; KM = ring ? ROUTE.km : p.stops.map(s => s.km);
  const legs = ring ? ROUTE.legs : path.slice(1).map((id, i) => { const l = road(path[i], id).line(); return l.length > 1 ? l : [byId(path[i])?.at || START.at, byId(id)?.at || START.at]; });
  for (const leg of legs) { for (const p of leg) { const q = pts.at(-1); if (q && q[0] === p[0] && q[1] === p[1]) continue; const a = q && merc(q), b = merc(p); S.push(q ? S.at(-1) + Math.hypot(b[0] - a[0], b[1] - a[1]) : 0); pts.push(p); } ends.push(S.at(-1)); }
  LEN = S.at(-1); TOTAL = KM.reduce((a, b) => a + b, 0); AREA = boundsOf(pts.map(at => ({ at })));
  $('#ride').href = 'live.html#' + pack(ids, back) + ',go'; $('#name').textContent = title(ids); $('#days').textContent = days(p.days); $('#all').textContent = Math.round(TOTAL); $('#stops').innerHTML = STOPS.map(s => `<li>${s.name}</li>`).join(''); $('#stops').classList.toggle('many', STOPS.length > 6);
  map?.getSource('route').setData({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: pts } });
}
setTrip(RING);

async function start() {
  const minSplash = wait(seen ? 0 : ms(1300)), goal = byId(location.hash.slice(1)), hide = () => $('#splash')?.classList.add('off'); if (seen) say(tt`Загружаю карту`, 0);
  for (const p of PLACES) { const c = document.createElement('button'); c.type = 'button'; c.className = 'card'; c.innerHTML = `<img src="img/s/${p.id}.webp" alt="">${p.name}<span>${p.dist}</span>`; c.onclick = () => map && openPlace(p, c.firstChild); $('#cards').append(c); }
  try {
    const [style, gl] = await Promise.all([sapStyle({ route: pts }), maps()]); maplibregl = gl; if (PHONE && !goal) delete style.terrain;
    const m = new maplibregl.Map({ container: 'map', style, center: goal ? goal.at : [75.5, 41.6], zoom: goal ? goal.zoom - 3 : 4.6, minZoom: 4, maxZoom: 15, maxPitch: 75, pixelRatio: RATIO, attributionControl: { compact: true } });
    await new Promise((ok, no) => { m.once('style.load', ok); setTimeout(() => no(new Error('timeout')), 20000); }); map = m; foldCredits(map); full = fullMap(map, $('#stage'), { host: $('main') }); grip();
  } catch (e) { console.error('Карта не загрузилась:', e); await minSplash; hide(); say(tt`Карта не загрузилась. Проверьте интернет и обновите страницу`, 0); return; }
  for (const n of ['dragstart', 'zoomstart', 'rotatestart', 'pitchstart']) map.on(n, e => { if (e.originalEvent) mode === 'trip' ? pause(true) : run++; });
  map.on('rotate', () => { $('#orbit svg').style.transform = `rotate(${-map.getBearing()}deg)`; });
  map.on('pitchstart', e => { if (e.originalEvent) lift(true); }); map.on('moveend', () => { if (map.getPitch() < 3) lift(false); });
  map.on('pitchend', () => $('#tilt').setAttribute('aria-pressed', map.getPitch() > 5));
  for (const p of PLACES) pins[p.id] = makePin(maplibregl, map, p, () => openPlace(p), p.city);
  pins.city = cityPin(maplibregl, map, () => { run++; map.fitBounds(CITY_BOX, { padding: 50, maxZoom: 13, pitch: 0, bearing: 0, duration: ms(1400) }); });
  map.on('move', tidy); tidy(); await minSplash; hide(); if (seen) $('#say').classList.remove('on'); else await wait(ms(300));
  if (goal) openPlace(goal); else if (location.hash === '#ring') { history.replaceState(null, '', location.pathname); $('#go').click(); } else if (location.hash.startsWith('#trip')) { const t = unpack(location.hash.slice(6)); if (t.ids.length) { await needLines(t.ids, t.back); setTrip(t.ids, t.back); } startTrip(); } else overview(2200);
  pins.city.classList.remove('wait'); for (const p of PLACES) { pins[p.id].classList.remove('wait'); if (!p.city) await wait(ms(35)); }
}
function home() { run++; history.replaceState(null, '', location.pathname); clearTrip(); mark(); show('list'); overview(1600); }

// Фото перелетает из метки или карточки в панель
function flyPhoto(from, to) {
  if (CALM || !from) return; const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), g = to.cloneNode(); g.className = 'fly'; g.removeAttribute('id');
  Object.assign(g.style, { left: b.left + 'px', top: b.top + 'px', width: b.width + 'px', height: b.height + 'px', transformOrigin: '0 0' }); document.body.append(g); to.style.opacity = 0;
  g.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width},${a.height / b.height})` }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)' }).onfinish = () => { to.style.opacity = ''; g.remove(); };
}
function openPlace(p, from) {
  full?.close();
  run++; from = from || pins[p.id].querySelector('img'); const box = from.cloneNode(), r = from.getBoundingClientRect(); box.getBoundingClientRect = () => r;
  clearTrip(); show('place');
  $('#place').innerHTML = `<img src="img/${p.id}.webp" alt=""><h1>${p.name}</h1><span class="km">${p.km < 1 ? (HOME === 'bishkek' ? tt`В центре Бишкека` : tt`Совсем рядом с вами`) : START.from + ' ' + p.dist + (` ${tt`по дороге`}`)}</span><p>${p.text} <a class="more" href="place.html#${p.id}">${tt`Подробнее`}</a></p><button type="button" class="shut" aria-label="${tt`Все места`}">${icon('x', 22)}</button><div class="acts"><a class="main" href="live.html#${p.id},go">${tt`Поехали`}</a><button type="button" class="soft">${tt`Построить путь`}</button></div>`;
  const [back, way] = $('#place').querySelectorAll('button'); $('#orbit').onclick = () => orbit(p); back.onclick = home; way.onclick = () => build([p.id], 'trip=' + p.id, way);
  flyPhoto(box, $('#place img')); mark(p.id);
  const to = { center: p.at, zoom: p.zoom, pitch: 64, bearing: p.look }; lift(true); CALM ? map.jumpTo(to) : map.flyTo({ ...to, duration: 3200, curve: 1.3 });
}
async function orbit(p) {
  const me = ++run; if (CALM) return; map.easeTo({ center: p.at, zoom: p.zoom, pitch: 64, bearing: p.look, duration: 500 }); await wait(520);
  const t0 = performance.now(), turn = now => {
    if (me !== run) return; const t = Math.min(1, Math.max(0, (now - t0) / 14000)), e = t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
    map.jumpTo({ bearing: p.look + e * 360 }); if (t < 1) requestAnimationFrame(turn);
  };
  requestAnimationFrame(turn);
}

// Маршрут: линия рисуется, Сапар едет впереди, камера за ним
const NIGHT = document.documentElement.dataset.theme === 'dark';
function draw(t) { map.setPaintProperty('route-edge', 'line-gradient', progress(NIGHT ? '#081733' : '#FFFFFF', t)); map.setPaintProperty('route-line', 'line-gradient', progress(NIGHT ? '#FF8FA8' : '#C2304C', t)); }
function clearTrip() { trip = null; if (rider) { rider.remove(); rider = null; draw(0); } }
function pause(v) { if (!trip || trip.end) return; paused = v; $('#play').textContent = v ? tt`Продолжить` : tt`Пауза`; }
function arrive(i) { [...$('#stops').children].forEach((li, k) => { li.classList.toggle('done', k <= i); li.classList.toggle('now', k === i); }); $('#stops').children[i].scrollIntoView({ block: 'nearest', inline: 'center', behavior: CALM ? 'auto' : 'smooth' }); if (STOPS[i].id !== HOME) mark(STOPS[i].id); }
function finish(t) { t.end = true; $('#play').textContent = tt`Показать ещё раз`; mark(); say(STOPS.at(-1).id === HOME ? START.home : (`${tt`Приехали:`} `) + STOPS.at(-1).name); overview(1800, AREA); }
async function startTrip() {
  if (!map) return; run++; clearTrip(); show('trip'); mark(); $('#km').textContent = 0; paused = false; $('#play').textContent = tt`Пауза`;
  const el = document.createElement('div'); el.className = 'rider'; el.innerHTML = SAPAR.ride; el.style.zIndex = 100;
  rider = new maplibregl.Marker({ element: el, opacityWhenCovered: '1' }).setLngLat(pts[0]).addTo(map);
  const t = trip = { leg: 0, d: 0, hold: 0, end: false }; arrive(0);
  if (CALM) { draw(1); $('#km').textContent = Math.round(TOTAL); arrive(STOPS.length - 1); finish(t); return; }
  const cam = [...pts[0]]; lift(true); map.flyTo({ center: cam, zoom: Math.min(12.5, Math.max(8.2, 8.7 + Math.log2(.03 / LEN) * .8)), pitch: 52, bearing: 0, duration: 1800 }); await wait(1850);
  const SPAN = Math.min(34000, Math.max(9000, TOTAL * 30)); let last = performance.now(), k = 1, km = 0, held = false;
  const frame = now => {
    if (trip !== t || t.end) return; const dt = Math.min(60, now - last); last = now; requestAnimationFrame(frame);
    if (paused) { held = true; return; }
    if (held) { held = false; const c = map.getCenter(); cam[0] = c.lng; cam[1] = c.lat; }
    if (t.hold > 0) t.hold -= dt; else t.d = Math.min(ends[t.leg + 1], t.d + dt * LEN / SPAN);
    while (k < S.length - 1 && S[k] < t.d) k++;
    const f = (t.d - S[k - 1]) / (S[k] - S[k - 1] || 1), a = pts[k - 1], b = pts[k], at = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    const e = 1 - Math.exp(-dt / 350); cam[0] += (at[0] - cam[0]) * e; cam[1] += (at[1] - cam[1]) * e; map.jumpTo({ center: cam }); if (t.hold > 0) return;
    draw(t.d / LEN); rider.setLngLat(at); $('#km').textContent = Math.round(km + KM[t.leg] * (t.d - ends[t.leg]) / (ends[t.leg + 1] - ends[t.leg]));
    if (t.d >= ends[t.leg + 1]) {
      km += KM[t.leg]; t.leg++; t.hold = 1500; arrive(t.leg);
      if (t.leg === STOPS.length - 1) finish(t); else say(STOPS[t.leg].name + (STOPS[t.leg].night ? tt`, здесь ночуем` : ''));
    }
  };
  requestAnimationFrame(frame);
}

// Путь от человека, а не от Бишкека. Новый старт требует открыть страницу заново, hash скажет, что строить
async function build(ids, hash, b) {
  if (b.disabled) return; b.disabled = true;
  try {
    if (unknown()) { say(ASK, 0); const r = await locate(); say(r === 'new' ? tt`Строю путь от вас` : tt`Считаю от Бишкека.`); if (r === 'new') { history.replaceState(null, '', '#' + hash); location.reload(); return; } }
    if (HOME !== 'bishkek') ids = best(ids); await needLines(ids, false); setTrip(ids); startTrip();
  } finally { b.disabled = false; }
}
$('#go').onclick = () => build(RING, 'ring', $('#go')); $('#stop').onclick = home; $('#home').onclick = () => map && home();
$('#play').onclick = () => trip?.end ? startTrip() : pause(!paused);
$('#tilt').onclick = () => { if (!map) return; if (mode !== 'trip') run++; if (map.getPitch() <= 5) lift(true); map.easeTo({ pitch: map.getPitch() > 5 ? 0 : 60, duration: ms(900) }); };
start();

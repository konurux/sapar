import { tt } from './i18n.js';
import { sapStyle, progress, maps, RATIO } from './map-style.js';
import { icon } from './icons.js';
import { road, needLines } from './roads.js';
import './lines.js';
import { TRIPS } from './guide.js';
import { HOME, START, nameOf, plan, title, unpack, best, pack } from './trip.js';
import { fullMap } from './full.js';
import { unknown, stale, locate, ASK } from './locate.js';
import { where, between } from './stamps.js';
import { hereDot } from './start.js';
import { KINDS, nearby } from './near.js';
import { PLACES, reDist, fromMe, boundsOf, makePin, declutter, foldCredits, areaPin, AREAS, isOpen } from './places.js';
import { pic } from './winter.js';

// Компас: стрелка смотрит на север, нажатие выравнивает карту. Пока север и так сверху, кнопки нет
{ const b = document.createElement('button'); b.type = 'button'; b.id = 'north'; b.className = 'grow'; b.hidden = true; b.title = tt`Повернуть на север`; b.setAttribute('aria-label', tt`Повернуть на север`); b.innerHTML = '<svg viewBox="0 0 24 24" width="36" height="36" aria-hidden="true"><path class="n" d="M12 1.500l5 10.500H7z"/><path class="s" d="M12 22.500l5-10.500H7z"/></svg>'; document.querySelector('#stage').append(b); }
const $ = s => document.querySelector(s), wait = ms => new Promise(r => setTimeout(r, ms));
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches, ms = n => CALM ? 0 : n;
const ALL = boundsOf(AREAS), EAST = [[74.1, 41.45], [78.75, 43.1]], byId = id => PLACES.find(p => p.id === id);
document.querySelectorAll('#splash i').forEach(e => e.innerHTML = SAPAR.intro); $('#logo i').innerHTML = SAPAR.small;
const seen = sessionStorage.getItem('sapar.seen'); sessionStorage.setItem('sapar.seen', 1); if (seen) $('#splash').remove();

let map, pins = {}, mode = 'list', run = 0, rider, trip = null, paused = false;

let sayT; function say(t, n = 2600) { clearTimeout(sayT); $('#say').textContent = t; $('#say').classList.add('on'); if (n) sayT = setTimeout(() => $('#say').classList.remove('on'), n); }
function show(id) { mode = id; $('#poi').hidden = !map || (id !== 'list' && id !== 'near'); $('#map').classList.toggle('nearing', id === 'near'); if (id !== 'near') { near?.close(); for (const x of $('#poi').children) x.removeAttribute('aria-pressed'); } for (const k of ['list', 'place', 'trip', 'near']) $('#' + k).hidden = k !== id; $('#panel').scrollTop = 0; sheet(id === 'list' && !keep, true); }
function mark(id) { for (const k in pins) { const c = pins[k].classList; c.toggle('on', k === id); c.toggle('dim', !!id && k !== id); pins[k].parentNode.style.zIndex = k === id ? 50 : 1; } chosen = id; tidy(); }
let full;
// Нижняя шторка на телефоне: --sh говорит, сколько её видно, за ней едут кнопки карты и Акыл
const NARROW = matchMedia('(max-width:799px)'), LOW = 84, root = document.documentElement, sheetEl = $('#panel'), hand = $('#hand');
let low = true, keep = false, sh = 0, g = null; // keep: человек сам открыл список и ждёт его открытым
const floor = () => LOW + (parseFloat(getComputedStyle(sheetEl).paddingBottom) || 0) - 12;
function put(v) { sh = v; root.style.setProperty('--sh', v + 'px'); }
function sheet(v, now) { low = v; const on = NARROW.matches; sheetEl.classList.toggle('low', v); hand.setAttribute('aria-expanded', !v); hand.setAttribute('aria-label', v ? tt`Развернуть` : tt`Свернуть`); put(!on ? 0 : v ? floor() : sheetEl.offsetHeight); aim(now); }
const bottom = b => ({ top: 0, left: 0, right: 0, bottom: b });
// Середина карты там, где её не закрывает шторка. Картинка при этом не дёргается
function aim(now) {
  if (!map || Math.abs((map.getPadding().bottom || 0) - sh) < 1) return; if (trip && !trip.end && !paused) return; // в поездке камеру ведёт сам кадр
  if (!now && map.isMoving()) { map.once('moveend', () => aim()); return; }
  if (!now && mode === 'place') { map.easeTo({ padding: bottom(sh), duration: ms(350) }); return; }
  const c = map.getContainer(); map.jumpTo({ center: map.unproject([c.clientWidth / 2, (c.clientHeight - sh) / 2]), padding: bottom(sh) });
}
function drag() {
  const end = e => {
    if (!g) return; const d = g; g = null; if (!d.on) return; root.classList.remove('drag'); const v = d.v || 0; sheet(Math.abs(v) > .35 ? v < 0 : sh < (floor() + sheetEl.offsetHeight) / 2); if (mode === 'list') keep = !low;
    if (e.type === 'pointerup') { const eat = x => { x.stopPropagation(); x.preventDefault(); }; addEventListener('click', eat, { capture: true, once: true }); setTimeout(() => removeEventListener('click', eat, true), 60); }
  };
  sheetEl.addEventListener('pointerdown', e => { if (NARROW.matches && e.isPrimary && !e.button) g = { x: e.clientX, y: e.clientY, from: sh, ly: e.clientY, lt: e.timeStamp, scroll: !low && !e.target.closest('#hand,.head') && sheetEl.scrollHeight > sheetEl.clientHeight + 2 }; });
  addEventListener('pointermove', e => {
    if (!g || !e.isPrimary) return; const dx = e.clientX - g.x, dy = g.y - e.clientY;
    if (!g.on) { if (Math.hypot(dx, dy) < 8) return; if (Math.abs(dx) > Math.abs(dy) || g.scroll) { g = null; return; } g.on = true; sheetEl.setPointerCapture(e.pointerId); root.classList.add('drag'); sheetEl.classList.remove('low'); }
    const dt = e.timeStamp - g.lt; if (dt > 0) { g.v = (g.ly - e.clientY) / dt; g.ly = e.clientY; g.lt = e.timeStamp; } put(Math.max(floor(), Math.min(sheetEl.offsetHeight, g.from + dy)));
  });
  addEventListener('pointerup', end); addEventListener('pointercancel', end); sheetEl.addEventListener('dragstart', e => e.preventDefault());
  const flip = v => { sheet(v); if (mode === 'list') keep = !v; };
  hand.onclick = e => { e.stopPropagation(); flip(!low); };
  sheetEl.addEventListener('click', e => { if (!NARROW.matches || hand.contains(e.target)) return; if (low && !e.target.closest('button')) { e.preventDefault(); e.stopPropagation(); flip(false); } else if (!low && e.target.closest('.head') && !e.target.closest('button,a')) flip(true); }, true);
  new ResizeObserver(() => { if (!g?.on) sheet(low); }).observe(sheetEl); NARROW.addEventListener('change', () => sheet(low)); sheet(true);
}
// На телефоне объёмный рельеф нужен только при наклоне: плоская карта без него легче
let maplibregl; const PHONE = matchMedia('(pointer: coarse)').matches, lift = on => { if (PHONE && map && !!map.getTerrain() !== on) map.setTerrain(on ? { source: 'dem', exaggeration: 1.5 } : null); };
let chosen; const tidy = () => { if (!map) return; if (area && mode === 'list' && !map.isMoving() && !isOpen(map, area)) setArea(null); declutter(map, PLACES, pins, chosen, mode === 'trip' ? STOPS.map(s => s.id) : null, area); };
function overview(d, area = ALL) { const far = area === ALL, phone = innerWidth < 800; const c = map.cameraForBounds(area, { padding: far && innerWidth < 360 ? { top: 104, bottom: 70, left: 46, right: 92 } : far ? { top: phone ? 130 : 190, bottom: phone ? 44 : 110, left: phone ? 50 : 70, right: phone ? 50 : 90 } : { top: 100, bottom: 30, left: 30, right: 30 } }); map.easeTo({ center: c.center, zoom: c.zoom, bearing: 0, pitch: 0, duration: ms(d) }); }

// Маршрут одной линией: s — путь в проекции карты (по нему рисуется линия), km — по дорогам
const merc = ([x, y]) => [x / 360, Math.log(Math.tan(Math.PI / 4 + y * Math.PI / 360)) / 2 / Math.PI];
let pts, S, ends, KM, STOPS, LEN, TOTAL, AREA, RING = TRIPS[0].ids;
function setTrip(ids, back = false) {
  const p = plan(ids, back), path = [HOME, ...p.stops.map(s => s.id)], ring = HOME === 'bishkek' && back && ids.join() === RING.join(); STOPS = path.map((id, i) => ({ id, name: nameOf(id).replace('Башня ', '').replace('Каньон ', ''), night: p.stops[i - 1]?.night }));
  pts = []; S = []; ends = [0]; KM = ring ? ROUTE.km : p.stops.map(s => s.km);
  const legs = ring ? ROUTE.legs : path.slice(1).map((id, i) => { const l = road(path[i], id).line(); return l.length > 1 ? l : [byId(path[i])?.at || START.at, byId(id)?.at || START.at]; });
  for (const leg of legs) { for (const p of leg) { const q = pts.at(-1); if (q && q[0] === p[0] && q[1] === p[1]) continue; const a = q && merc(q), b = merc(p); S.push(q ? S.at(-1) + Math.hypot(b[0] - a[0], b[1] - a[1]) : 0); pts.push(p); } ends.push(S.at(-1)); }
  LEN = S.at(-1); TOTAL = KM.reduce((a, b) => a + b, 0); AREA = boundsOf(pts.map(at => ({ at })));
  $('#ride').href = 'live.html#' + pack(ids, back) + ',go'; $('#name').textContent = title(ids); $('#all').textContent = Math.round(TOTAL); $('#stops').innerHTML = STOPS.map(s => `<li>${s.name}</li>`).join(''); $('#stops').classList.toggle('many', STOPS.length > 6);
  map?.getSource('route').setData({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: pts } });
}
setTrip(RING);

// Где человек сейчас: карта начинается отсюда. Точные координаты остаются на устройстве
// Открытая область: в панели только её места
let area = null;
let edge = () => { }; // обводка открытой области, появится вместе с границами
function setArea(a) { const was = area; area = a; edge(a?.id); $('#list h1').textContent = a ? a.full : tt`Куда поедем?`; $('#areas').hidden = !a; cards(); $('#cards').scrollLeft = 0; if (a || was) { keep = !!a; if (mode === 'list') sheet(!a, true); } }
function toArea(a, d = 1400) { run++; map.stop(); setArea(a); map.fitBounds(a.box, { padding: innerWidth < 800 ? { top: 136, bottom: 40, left: 45, right: 80 } : { top: 190, bottom: 60, left: 80, right: 130 }, maxZoom: 13, pitch: 0, bearing: 0, duration: ms(d) }); }
let near, here, meAt = START.t ? START.at : null, moved = false;
function cards() { const all = area?.list || PLACES; $('#cards').innerHTML = ''; for (const p of START.t || area ? [...all].sort((a, b) => a.km - b.km) : all) { const c = document.createElement('button'); c.type = 'button'; c.className = 'card'; c.innerHTML = `<img src="img/s/${pic(p.id)}.webp" alt="">${p.name}<span>${START.t ? fromMe(p) : p.dist}</span>`; c.onclick = () => map && openPlace(p, c.firstChild); $('#cards').append(c); } }
function toMe(d = 1600) { const l = [...PLACES].map(p => p.at).sort((a, b) => between(meAt, a) - between(meAt, b)).slice(0, 3), x = [0, 1].map(k => Math.max(.004, ...l.map(a => Math.abs(a[k] - meAt[k])))), c = map.cameraForBounds([[meAt[0] - x[0], meAt[1] - x[1]], [meAt[0] + x[0], meAt[1] + x[1]]], { padding: { top: 120, bottom: 40, left: 40, right: 40 }, maxZoom: 14 }); map.easeTo({ center: meAt, zoom: c.zoom, bearing: 0, pitch: 0, duration: ms(d) }); }
const dotMe = () => { here ? here.setLngLat(meAt) : here = hereDot(maplibregl, map, meAt); };
let seeking; const seek = tap => seeking ||= (async () => {
  if (!meAt || tap) say(tt`Ищу вас на карте`, 0); let c; const quiet = !tap && !!meAt;
  try { c = await where({ enableHighAccuracy: !!tap, maximumAge: 60000 }); } catch (e) { if (!quiet) say(e.code === 1 ? tt`Геолокация закрыта. Разрешите её в настройках браузера, и карта начнётся с вас` : tt`Не удалось вас найти. Попробуйте ещё раз под открытым небом`, 5000); return false; }
  const at = [c.longitude, c.latitude]; if (Math.min(...PLACES.map(p => between(at, p.at))) > 600) { if (!quiet) say(tt`Вы пока далеко от Кыргызстана, показываю всю карту`, 4000); return false; }
  const jump = !meAt || between(at, meAt) > .5; meAt = at; dotMe(); if (!quiet) say(tt`Вы здесь`, 1600);
  if (unknown() || stale()) locate().then(r => { if (r === 'new') { reDist(); cards(); if (mode === 'list') setTrip(RING); } }).catch(() => { }); return jump || tap;
})().finally(() => { seeking = null; });

async function start() {
  const minSplash = wait(seen ? 0 : ms(1300)), goal = byId(location.hash.slice(1)), hide = () => $('#splash')?.classList.add('off'); if (seen) say(tt`Загружаю карту`, 0);
  cards(); drag();
  try {
    const [style, gl] = await Promise.all([sapStyle({ route: pts, streets: true }), maps()]); maplibregl = gl; if (PHONE && !goal) delete style.terrain;
    const m = new maplibregl.Map({ container: 'map', style, center: goal ? goal.at : meAt || [75.5, 41.6], zoom: goal ? goal.zoom - 3 : meAt ? 9 : 4.6, minZoom: 4, maxZoom: 18, maxPitch: 75, pixelRatio: RATIO, attributionControl: { compact: true } });
    await new Promise((ok, no) => { m.once('style.load', ok); setTimeout(() => no(new Error('timeout')), 20000); }); map = m; foldCredits(map); full = fullMap(map, $('#stage'), { host: $('main') }); aim(true);
  } catch (e) { console.error('Карта не загрузилась:', e); await minSplash; hide(); say(tt`Карта не загрузилась. Проверьте интернет и обновите страницу`, 0); return; }
  for (const n of ['dragstart', 'zoomstart', 'rotatestart', 'pitchstart']) map.on(n, e => { if (e.originalEvent) moved = true; if (e.originalEvent) mode === 'trip' ? pause(true) : run++; });
  const needle = () => { const b = map.getBearing(); $('#north').hidden = Math.abs(b) < 1; $('#north svg').style.transform = `rotateX(${Math.min(25, map.getPitch() / 2)}deg) rotate(${-b}deg)`; };
  map.on('rotate', needle); map.on('pitch', needle); needle();
  $('#north').onclick = () => { if (trip && !trip.end && !paused) { map.setBearing(0); return; } run++; map.easeTo({ bearing: 0, duration: ms(500) }); };
  map.on('pitchstart', e => { if (e.originalEvent) lift(true); }); map.on('moveend', () => { if (map.getPitch() < 3) lift(false); });
  map.on('pitchend', () => $('#tilt').setAttribute('aria-pressed', map.getPitch() > 5));
  for (const p of PLACES) pins[p.id] = makePin(maplibregl, map, p, () => openPlace(p), true);
  const regions = {}; for (const a of AREAS) regions[a.id] = areaPin(maplibregl, map, a, () => { if (mode !== 'list') { mark(); show('list'); } toArea(a); });
  Object.defineProperty(pins, 'areas', { value: regions }); // не место: в перебор меток не попадает
  import('./borders.js').then(b => { edge = b.addBorders(map, NIGHT); edge(area?.id); }).catch(e => console.warn('Границы не загрузились:', e)); // без границ карта работает
  near = nearby({ lift: () => sheet(false, true), map, gl: maplibregl, show, say, ms, city: START.at, me: () => meAt, seek, leave: home, line: l => { if (l) map.getSource('route').setData({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: l } }); draw(l ? 1 : 0); } });
  $('#poi').innerHTML = KINDS.map(([k, n, i]) => `<button type="button" data-k="${k}" ${['eat', 'bed', 'cash', 'fuel'].includes(k) ? '' : 'hidden'}>${icon(i, 20)}${n}</button>`).join('') + `<button type="button" data-more>${tt`Ещё`}</button>`; if (meAt) dotMe();
  map.on('move', tidy); map.on('moveend', tidy); tidy(); await minSplash; hide(); if (seen) $('#say').classList.remove('on'); else await wait(ms(300));
  if (goal) openPlace(goal); else if (location.hash.startsWith('#trip')) { const t = unpack(location.hash.slice(6)); if (t.ids.length) { await needLines(t.ids, t.back); setTrip(t.ids, t.back); } startTrip(); } else { meAt ? toMe(1800) : overview(2200); $('#poi').hidden = false; seek().then(ok => { if (ok && mode === 'list' && !moved) toMe(); }); }
  for (const p of PLACES) pins[p.id].classList.remove('wait'); for (const a of AREAS) { pins.areas[a.id].classList.remove('wait'); await wait(ms(70)); }
}
function home() { run++; history.replaceState(null, '', location.pathname); clearTrip(); mark(); show('list'); if (area) toArea(area); else if (meAt) toMe(); else overview(1600); }

// Фото перелетает из метки или карточки в панель
function flyPhoto(from, to) {
  if (CALM || !from) return; const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), g = to.cloneNode(); if (NARROW.matches) b.y -= sheetEl.getBoundingClientRect().bottom - innerHeight; // шторка ещё едет: берём место, где фото остановится
  g.className = 'fly'; g.removeAttribute('id');
  Object.assign(g.style, { left: b.left + 'px', top: b.top + 'px', width: b.width + 'px', height: b.height + 'px', transformOrigin: '0 0' }); document.body.append(g); to.style.opacity = 0;
  g.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width},${a.height / b.height})` }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)' }).onfinish = () => { to.style.opacity = ''; g.remove(); };
}
function openPlace(p, from) {
  full?.close();
  run++; from = from || pins[p.id].querySelector('img'); const box = from.cloneNode(), r = from.getBoundingClientRect(); box.getBoundingClientRect = () => r;
  clearTrip(); show('place');
  $('#place').innerHTML = `<a class="ph" href="place.html#${p.id}" tabindex="-1" aria-hidden="true"><img src="img/${pic(p.id)}.webp" alt=""></a><h1><a href="place.html#${p.id}">${p.name}</a></h1><span class="km">${p.km < 1 ? (HOME === 'bishkek' ? tt`В центре Бишкека` : tt`Совсем рядом с вами`) : START.from + ' ' + p.dist + (` ${tt`по дороге`}`)}</span><p>${p.text} <a class="more" href="place.html#${p.id}">${tt`Подробнее`}</a></p><button type="button" class="shut" aria-label="${tt`Все места`}">${icon('x', 22)}</button><div class="acts"><a class="main" href="live.html#${p.id},go">${tt`Поехали`}</a><button type="button" class="soft">${tt`Построить путь`}</button></div>`;
  const [back, way] = $('#place').querySelectorAll('button'); back.onclick = home; way.onclick = () => build([p.id], 'trip=' + p.id, way);
  sheet(false, true); flyPhoto(box, $('#place img')); mark(p.id);
  const to = { center: p.at, zoom: p.zoom, pitch: 64, bearing: p.look }; lift(true); CALM ? map.jumpTo(to) : map.flyTo({ ...to, duration: 3200, curve: 1.3 });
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
  const SPAN = Math.min(34000, Math.max(9000, TOTAL * 30)); let last = performance.now(), pb = map.getPadding().bottom || 0, k = 1, km = 0, held = false;
  const frame = now => {
    if (trip !== t || t.end) return; const dt = Math.min(60, now - last); last = now; requestAnimationFrame(frame);
    if (paused) { held = true; return; }
    if (held) { held = false; const c = map.getCenter(); cam[0] = c.lng; cam[1] = c.lat; }
    if (t.hold > 0) t.hold -= dt; else t.d = Math.min(ends[t.leg + 1], t.d + dt * LEN / SPAN);
    while (k < S.length - 1 && S[k] < t.d) k++;
    const f = (t.d - S[k - 1]) / (S[k] - S[k - 1] || 1), a = pts[k - 1], b = pts[k], at = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    const e = 1 - Math.exp(-dt / 350); cam[0] += (at[0] - cam[0]) * e; cam[1] += (at[1] - cam[1]) * e; pb += (sh - pb) * e; map.jumpTo({ center: cam, padding: bottom(pb) }); if (t.hold > 0) return;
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
$('#stop').onclick = home; $('#home').onclick = () => { if (!map) return; setArea(null); home(); overview(1600); };
$('#areas').onclick = () => { if (!map) return; run++; setArea(null); overview(1400); };
$('#loc').innerHTML = icon('loc', 26); $('#loc').onclick = async () => { if (!map) return; run++; const at = map.getCenter().toArray(); if (mode === 'list' && meAt && map.getZoom() > 8 && between(at, meAt) < 1) { say(tt`Вся карта`, 1600); setArea(null); overview(1600); return; } if (await seek(true)) { if (mode === 'list') { setArea(null); toMe(); } else map.easeTo({ center: meAt, zoom: Math.max(14, map.getZoom()), duration: ms(1000) }); } else if (mode === 'list') overview(1200); };
$('#poi').onclick = e => { const b = e.target.closest('button'); if (!b || !near) return; if ('more' in b.dataset) { const h = [...$('#poi').children].filter(x => x.hidden); h.forEach(x => { x.hidden = false; }); b.remove(); h[0].focus({ preventScroll: true }); h[0].scrollIntoView({ inline: 'center', block: 'nearest', behavior: CALM ? 'auto' : 'smooth' }); return; } full?.close(); run++; clearTrip(); mark(); for (const x of $('#poi').children) x.setAttribute('aria-pressed', x === b); near.open(b.dataset.k); b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: CALM ? 'auto' : 'smooth' }); };
$('#play').onclick = () => trip?.end ? startTrip() : pause(!paused);
$('#tilt').onclick = () => { if (!map) return; if (mode !== 'trip') run++; if (map.getPitch() <= 5) lift(true); map.easeTo({ pitch: map.getPitch() > 5 ? 0 : 60, duration: ms(900) }); };
start();

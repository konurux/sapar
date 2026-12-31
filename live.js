// В дороге: навигатор с голосом, рассказы о местах рядом, штамп по прибытии
import { tt, LANG, VOICE } from './i18n.js';
import { pageMap, isDark, maps } from './map-style.js';
import { PLACES, makePin, foldCredits, boundsOf } from './places.js';
import { GUIDE } from './guide.js';
import { HOME, START, byId, nameOf, title, draft, unpack, pack, plan, hours, kms, best } from './trip.js';
import { $, icon, suns, say, CALM } from './ui.js';
import { get, set } from './store.js';
import { sunTimes, hm } from './sun.js';
import { hitLake, lake, lakeName, LAKE_ALL } from './lake.js';
import { STAMP, putStamp, between } from './stamps.js';
import { later } from './party.js';
import { needLines, gate } from './roads.js';
import { ALONG, track } from './along.js';
import * as Nav from './nav.js';

const auto = /,go$/.test(location.hash); if (auto) history.replaceState(null, '', location.hash.slice(0, -3)); // «Поехали» на карте: сразу в путь
let t = location.hash.length > 1 ? unpack(location.hash.slice(1)) : draft(); t.ids = t.ids.filter(byId);
await Promise.race([needLines(t.ids, t.back), new Promise(r => setTimeout(r, auto ? 1500 : 5000))]);
const free = !t.ids.length, T = free ? null : track(t.ids, t.back), talk = window.speechSynthesis, path = [...t.ids, ...(t.back ? [HOME] : [])], spotOf = id => id === HOME ? START.at : gate(byId(id));
const OWN = PLACES.filter(p => free || t.ids.includes(p.id)), SPOTS = [...ALONG.filter(a => !OWN.some(p => between(a.at, p.at) < 6)), ...OWN.map(p => ({ id: p.id, name: p.name, at: p.at, r: Math.max(STAMP[p.id][3], 2.5), text: GUIDE[p.id].story.slice(0, 2), place: true }))];
let maplibregl, map, me, lock, watch = null, frame = null, run = 0, driving = false, voice = get('voice', true);
let N, pos, rest, told, heard = new Set(), miss, wrong, asking, askedAt, failed, arrived, follow, held = 0, queue = 0, cam, aim, fix, from, shown = '';

const mins = s => { const m = Math.max(1, Math.round(s / 60)), h = Math.floor(m / 60), r = Math.round(m % 60 / 5) * 5; return m < 60 ? tt`${m} мин` : r === 60 ? tt`${h + 1} ч` : r ? tt`${h} ч ${r} мин` : tt`${h} ч`; }, dist = km => Nav.metres(km, tt`м`, tt`км`);

function idle(msg) {
  const p = free ? null : plan(t.ids, t.back);
  $('#panel').innerHTML = `<div class="hi"><i data-sun="ride"></i><div><h1>${free ? tt`Поеду с вами` : title(t.ids)}</h1><p class="mut">${free ? tt`Расскажу о местах, мимо которых проезжаете.` : tt`${kms(p.km)} км, за рулём около ${hours(p.min)}`}</p></div></div>
  <section style="padding-top:6px">${msg ? `<p class="warn" style="margin:0 0 14px">${msg}</p>` : ''}<div class="btns"><button type="button" class="btn pri" id="go">${icon('loc', 22)}${tt`Поехали`}</button><button type="button" class="btn" id="show">${icon('play', 20, 'currentColor')}${tt`На примере`}</button></div>
  <p class="mut small" style="margin-top:14px">${free ? tt`Нужна геолокация. В дороге ваше место никуда не отправляется.` : tt`Нужна геолокация. Чтобы подсказывать повороты, отправлю ваши точные координаты сервису дорог OSRM: в начале пути и когда вы свернёте с маршрута.`} ${tt`Держите страницу открытой: в фоне браузер перестаёт следить за дорогой.`}</p><p class="mut small" style="margin-top:8px">${tt`За рулём не смотрите в экран, достаточно слушать. Знаки и правила важнее моих подсказок.`}</p>
  ${free ? `<a class="link" href="route.html" style="display:inline-block;margin-top:4px">${tt`Выбрать маршрут`}</a>` : ''}</section>`; suns(); $('#go').onclick = go; $('#show').onclick = example;
}

// Экран поездки: карта на весь экран, поворот сверху, остальное внизу
function open() {
  run++; driving = true; N = pos = me = cam = aim = fix = null; rest = [...path]; told = new Map(); heard.clear(); miss = wrong = held = queue = askedAt = 0; asking = failed = arrived = closing = false; shown = ''; follow = true;
  $('#live').classList.add('drive'); document.documentElement.classList.add('still'); if (!history.state?.drive) history.pushState({ drive: 1 }, '');
  $('#turn')?.remove(); $('#rmap').insertAdjacentHTML('beforeend', `<div id="turn"><i data-sun="think" class="sun-s"></i><div><b>${tt`Ищу вас`}</b></div></div><div id="fast" hidden><b></b><small>${tt`км/ч`}</small></div>`); $('#me').hidden = true;
  $('#panel').innerHTML = `<div class="eta"><div><p id="left">${free ? '' : tt`Считаю дороги`}</p><p class="mut" id="to"></p></div><button type="button" class="ib" id="vo"></button><button type="button" class="ib" id="all" aria-label="${tt`Весь путь`}">${icon('route', 24)}</button><button type="button" class="ib bye" id="stop" aria-label="${tt`Закончить`}">${icon('x', 24)}</button></div>
  <progress id="bar" max="1" value="0" ${free ? 'hidden' : ''}></progress><div class="under"><p class="mut small" id="air"></p><button type="button" class="link" id="skip" hidden>${tt`Пропустить остановку`}</button></div>
  <section id="tale" hidden><i class="sun-s" data-sun="happy"></i><div><h2></h2><p></p><a class="link" hidden>${tt`Подробнее`}</a></div></section>`; suns(); mute();
  $('#stop').onclick = close; $('#vo').onclick = () => { voice = !voice; set('voice', voice); if (!voice) talk?.cancel(); mute(); say(voice ? tt`Голос включён` : tt`Голос выключен`); }; $('#all').onclick = () => { release(); if (map && N) map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 }).fitBounds(boundsOf(N.pts.slice(pos?.i || 0).map(at => ({ at }))), { padding: pads(40), bearing: 0, pitch: 0, duration: CALM ? 0 : 900 }); };
  $('#skip').onclick = () => { if (rest.length < 2 || !fix) return; say(tt`Пропускаем: ${nameOf(rest[0])}`); rest.shift(); askedAt = 0; reroute(); };
}
const mute = () => { const b = $('#vo'); b.innerHTML = icon(voice ? 'sound' : 'mute', 24); b.setAttribute('aria-pressed', voice); b.setAttribute('aria-label', tt`Голос`); };
const release = () => { follow = false; $('#me').hidden = false; }, pads = n => ({ top: 130 + n, bottom: (innerWidth < 860 ? $('#panel').offsetHeight : 0) + n, left: n, right: n });
function shut() { // убрать всё, что запущено
  run++; driving = false; if (watch !== null) navigator.geolocation.clearWatch(watch); watch = null; cancelAnimationFrame(frame); frame = null; talk?.cancel(); lock?.release?.().catch(() => { }); lock = null; me?.remove(); me = null;
}
function leave(msg) {
  shut(); $('#live').classList.remove('drive'); document.documentElement.classList.remove('still'); $('#turn')?.remove(); $('#fast')?.remove(); $('#me').hidden = true; idle(typeof msg === 'string' ? msg : ''); scrollTo(0, 0);
  if (map) { map.resize(); map.jumpTo({ pitch: 0, bearing: 0, padding: { top: 0, bottom: 0, left: 0, right: 0 } }); draw(T); overview(); }
}
let why = '', closing = false; const close = msg => { if (closing) return; closing = true; why = typeof msg === 'string' ? msg : ''; history.state?.drive ? history.back() : leave(why); };
addEventListener('popstate', () => { if (driving) { leave(why); why = ''; } }); addEventListener('pageshow', e => { if (e.persisted) leave(); });
async function awake() { try { lock = await navigator.wakeLock?.request('screen'); } catch { } }
document.addEventListener('visibilitychange', () => { if (!document.hidden && watch !== null) awake(); });

function go() {
  if (!navigator.geolocation) return idle(tt`Этот браузер не умеет определять место.`);
  open(); talk?.cancel(); speak(Nav.words(tongue()).start); awake(); loop(); const id = run; let first = true;
  watch = navigator.geolocation.watchPosition(p => { if (id !== run) return; const c = p.coords; step([c.longitude, c.latitude], { alt: c.altitude, v: c.speed, dir: c.heading, acc: c.accuracy }); first = false; },
    e => { if (id === run && (e.code === 1 || first)) close(e.code === 1 ? tt`Геолокация закрыта. Разрешите её в настройках браузера и попробуйте снова.` : tt`Не удалось поймать сигнал. Выйдите под открытое небо и попробуйте снова.`); }, { enableHighAccuracy: true, maximumAge: 1000, timeout: 30000 });
}
async function example() {
  open(); talk?.cancel(); speak(Nav.words(tongue()).start); say(tt`Это пример, штампы не ставятся`, 3500); const id = run, ids = free ? ['burana', 'issykkul', 'jetioguz', 'skazka'] : path; if (free) rest = [...ids];
  let n; try { n = await Nav.ask([START.at, ...ids.map(spotOf)], ids); } catch { n = Nav.rough(T || track(ids, false)); } if (id !== run) return; N = n; draw(N); let km = 0; $('#bar').hidden = false;
  loop((now, dt) => { // у поворотов едем медленно, по прямой быстро
    if (now > held) { const d = Nav.nextTurn(N, km).km - km; km = Math.min(N.km, km + dt / 1000 * (N.rough ? Math.max(1, N.km / 90) : d < .55 ? .045 : Math.min(4, .045 + (d - .55) * 1.2))); }
    step(Nav.pointAt(N, km), { demo: true, v: 14 }); if (km >= N.km && now > held) { say(tt`Приехали. Пример закончился`, 3500); close(); }
  });
}

// Дорога от места, где человек сейчас, через оставшиеся остановки
async function reroute(first) {
  const now = performance.now(); if (asking || free || !rest.length || (askedAt && (now - askedAt < (failed ? 30000 : 12000) || (!failed && between(from, fix.at) < .06)))) return; asking = true; askedAt = now; from = fix.at; const id = run;
  if (!first) { banner('', tt`Перестраиваю маршрут`); speak(Nav.words(tongue()).again, 1); } else banner('', tt`Строю путь от вас`);
  try { const n = await Nav.ask([fix.at, ...rest.map(spotOf)], [...rest], fix.v > 4 ? fix.dir : null); if (id !== run) return; N = n; pos = null; told = new Map(); failed = false; miss = wrong = 0; draw(N); step(fix.at, fix); }
  catch (e) {
    if (id !== run) return; console.warn('Дорога:', e.message); failed = true;
    if (!N) { N = Nav.rough(T); draw(N); say(tt`Нет связи с сервисом дорог. Веду по сохранённой линии, без поворотов`, 5000); step(fix.at, fix); } else if (!N.rough) banner('', tt`Нет связи. Вернитесь на дорогу маршрута`);
  } finally { if (id === run) asking = false; }
}

function step(at, o) {
  if (!driving) return; const now = performance.now(), v = o.v > 0 ? o.v : 0, was = fix; let dir = v > 1.5 && o.dir != null && !isNaN(o.dir) ? o.dir : was && between(was.at, at) > .012 ? Nav.bearing(was.at, at) : was?.dir ?? null; fix = { ...o, at, v, dir };
  if (!was && !o.demo) {
    const near = Math.min(...PLACES.map(p => between(at, p.at))); if (near > 600) return close(tt`Вы далеко от мест гида, поэтому вести пока некуда. Посмотрите поездку на примере.`);
    if (!free) reroute(true);
  }
  let show = at; if (N) {
    const s = Nav.locate(N, at, pos), lim = N.rough ? 15 : Math.min(.12, Math.max(.05, (o.acc || 0) * .0012));
    if (s.off < lim) {
      pos = s; miss = 0; const road = Nav.ahead(N, s.km); if (!N.rough) { show = s.at; if (road != null) { wrong = v > 3 && dir != null && !o.demo && Math.abs(Nav.turnBy(road, dir)) > 120 ? wrong + 1 : 0; dir = road; } }
      const q = Nav.prompt(N, s.km, v, told, tongue(), nameOf); if (q) { if (!(q.soft && now < queue)) speak(q.text, q.now ? 2 : 1); if (q.stop) come(q.stop, o, true); }
      progress(s);
    } else { miss++; if (!pos) progress({ km: 0, sec: 0 }); } // ещё стоим во дворе: показываем, куда поедем
    for (const id of rest.slice(0, 1)) if (id !== HOME && between(at, byId(id).at) < (miss ? Math.min(.4, STAMP[id][3]) : .08)) come(id, o);
    if (!o.demo && !arrived && (miss > 2 || wrong > 3 || N.rough)) reroute();
  } else if (free) {
    const l = PLACES.map(p => [p, between(at, p.at)]).sort((a, b) => a[1] - b[1])[0]; banner('', l[0].name, tt`Ближайшее место, по прямой ${kms(l[1])} км`); $('#left').textContent = tt`Еду с вами`; $('#to').textContent = tt`Расскажу о местах рядом`;
  }
  const S = sunTimes(at), T0 = Date.now(), day = T0 > S.rise && T0 < S.set, set1 = hm(day ? S.set : T0 < S.rise ? S.rise : sunTimes(at, new Date(T0 + 864e5)).rise); $('#air').textContent = [o.alt != null && tt`Высота ${Math.round(o.alt)} м`, day ? tt`закат в ${set1}` : tt`рассвет в ${set1}`].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase());
  $('#fast').hidden = !!o.demo || o.v == null; $('#fast b').textContent = Math.round(v * 3.6);
  const d = N && pos ? Nav.nextTurn(N, pos.km).km - pos.km : 9, z = o.demo && d > .8 ? Math.max(11.5, 15.5 - Math.log2(d + .2)) : (v < 8 ? 17 : v < 17 ? 16.4 : v < 25 ? 15.6 : 15) + (v >= 8 && d < .3 ? .6 : 0);
  aim = { at: show, dir: dir ?? aim?.dir ?? 0, z }; if (!cam) cam = { ...aim }; puck();
  const spot = get('tales', true) && now > queue && (d / Math.max(v, 8) * 1000 > 25 || o.demo) && SPOTS.filter(x => !heard.has(x.id) && between(at, x.at) < x.r).sort((a, b) => between(at, a.at) - between(at, b.at))[0]; if (spot) tell(spot, o.demo);
  if (!o.demo) { const l = hitLake(at, o.acc); for (const p of PLACES) if (putStamp(p.id, at, o.acc)) { say(tt`Новый штамп: ${p.name}`, 4500); later(p.id); } if (l.length) say(tt`Иссык-Куль: ${l.map(lakeName).join(', ')}, ${lake().n} из ${LAKE_ALL}`, 5000); }
}
// Остановка достигнута
function come(id, o, told1) {
  if (!rest.includes(id)) return; if (!told1) speak(Nav.words(tongue()).here(nameOf(id)), 1); rest.splice(0, rest.indexOf(id) + 1); if (id !== HOME && N && !o.demo) { const s = N.stops.find(x => x.id === id), gap = s?.at ? between(s.at, byId(id).at) : 0; if (gap > 1.5 && between(fix.at, byId(id).at) > 1) say(tt`Дорога на карте кончилась. До места ещё ${kms(gap)} км по местной дороге`, 7000); }
  if (!rest.length) { arrived = true; banner('arrive', tt`Вы на месте`, nameOf(id)); $('#left').textContent = tt`Приехали`; $('#to').textContent = nameOf(id); $('#bar').value = 1; }
}
function progress(s) {
  if (arrived) return; const stop = N.stops.find(x => rest.includes(x.id) && x.km >= s.km - .05) || N.stops.at(-1), sec = Math.max(0, stop.sec - s.sec);
  $('#left').textContent = mins(sec); $('#to').textContent = tt`${dist(Math.max(0, stop.km - s.km))} до «${nameOf(stop.id)}», в ${hm(new Date(Date.now() + sec * 1000))}`; $('#bar').value = s.km / N.km; $('#skip').hidden = rest.length < 2 || !!fix.demo;
  const n = Nav.nextTurn(N, s.km), d = Math.max(0, n.km - s.km), u = N.turns[n.n + 1];
  if (n.kind === 'arrive') banner('arrive', dist(d), nameOf(n.id)); else banner(n.kind, dist(d), Nav.short(n.kind) + (n.name ? ', ' + n.name : ''), u && u.kind !== 'arrive' && u.km - n.km < .15 && d < .5 ? tt`потом сразу ${Nav.short(u.kind).toLowerCase()}` : '');
}
function banner(kind, big, sub = '', then = '') {
  const b = $('#turn'), k = [kind, big, sub, then].join('|'); if (!b || (shown === k && b.dataset.on)) return; shown = k; b.dataset.on = 1; b.innerHTML = `${kind ? `<i>${Nav.arrow(kind)}</i>` : ''}<div><b></b><span></span><small></small></div>`; const [x, y, w] = [...b.lastElementChild.children]; x.textContent = big; y.textContent = sub; w.textContent = then; b.classList.toggle('long', !kind);
}

// Камера едет за человеком: направление движения всегда вверх
function puck() {
  if (!map || me) return; const e = document.createElement('div'); e.className = 'puck'; e.innerHTML = `<svg viewBox="0 0 80 80" aria-hidden="true"><path d="M40 1l15 20a25 25 0 00-30 0z"/></svg><i>${SAPAR.ride}</i>`; me = new maplibregl.Marker({ element: e }).setLngLat(aim.at).addTo(map);
}
function loop(tick) {
  let last = performance.now(); const id = run, f = now => {
    if (id !== run) return; frame = requestAnimationFrame(f); const dt = Math.min(100, now - last); last = now; tick?.(now, dt); if (id !== run || !aim || !map || !me) return;
    const e = CALM ? 1 : 1 - Math.exp(-dt / (tick ? 160 : 420)), far = between(cam.at, aim.at) > 1.5, g = far ? 1 : e, turn = Nav.turnBy(cam.dir, aim.dir), slow = CALM ? 1 : 1 - Math.exp(-dt / 500), still = !far && !tick && between(cam.at, aim.at) < .0004 && Math.abs(turn) < .3 && Math.abs(aim.z - cam.z) < .01;
    if (still && !fresh) return; fresh = false; cam = { at: [cam.at[0] + (aim.at[0] - cam.at[0]) * g, cam.at[1] + (aim.at[1] - cam.at[1]) * g], dir: (cam.dir + turn * slow + 360) % 360, z: cam.z + (aim.z - cam.z) * slow };
    me.setLngLat(cam.at); if (follow) { const H = $('#map').clientHeight, low = innerWidth < 860 ? $('#panel').offsetHeight : 0; map.jumpTo({ center: cam.at, zoom: cam.z, bearing: cam.dir, pitch: 52, padding: { top: Math.round(H * .42), bottom: low, left: 0, right: 0 } }); }
    me.getElement().firstElementChild.style.transform = `rotate(${cam.dir - map.getBearing()}deg)`;
  }; frame = requestAnimationFrame(f);
}
let fresh = true;

// Голос. Подсказка о повороте важнее рассказа
const voices = l => talk.getVoices().filter(z => z.lang.toLowerCase().startsWith(l)), tongue = () => LANG === 'ky' && !(talk && voices('ky').length) ? 'ru' : LANG; // кыргызского голоса в телефонах почти нет, тогда повороты по-русски
let keep, story = false, waiting = ''; const locked = () => navigator.userActivation?.hasBeenActive === false; // браузер молчит, пока страницы не коснулись
document.addEventListener('click', () => { if (!waiting) return; const x = waiting; waiting = ''; $('#vo')?.classList.remove('ask'); if (driving) speak(x); }, true);
function utter(text, lang, done) {
  const u = keep = new SpeechSynthesisUtterance(text), v = voices(lang); u.lang = lang === LANG ? VOICE : 'ru-RU'; if (v[0]) u.voice = v.find(z => /milena|google/i.test(z.name)) || v[0]; u.onend = u.onerror = done || null; return u;
}
function speak(text, rank = 0) {
  if (!voice || !talk) return; if (locked()) { waiting = text; const b = $('#vo'); b?.classList.add('ask'); return; } const u = utter(text, tongue()); if (rank && (story || rank > 1) && (talk.speaking || talk.pending)) { talk.cancel(); story = false; queue = Math.min(queue, performance.now() + 6000); setTimeout(() => { if (driving && voice) talk.speak(u); }, 60); } else talk.speak(u);
}
function tell(x, demo) {
  heard.add(x.id); const b = $('#tale'), a = $('a', b); b.hidden = false; $('h2', b).textContent = x.name; $('p', b).textContent = x.text.join(' '); a.hidden = !x.place; if (x.place) a.href = 'place.html#' + x.id; b.classList.remove('in'); void b.offsetWidth; b.classList.add('in');
  const now = performance.now(), read = demo ? 4500 : 20000; queue = now + read; held = demo ? now + read : 0; if (!voice || !talk || (talk.getVoices().length && !voices(LANG).length)) return;
  if (locked()) return; const cap = now + 25000; if (demo) held = queue = cap; const u = utter(x.text.join(' ').replace(/(XII|XI|XIX|XX) век(а|е)/g, (_, n, e) => ({ XI: 'одиннадцат', XII: 'двенадцат', XIX: 'девятнадцат', XX: 'двадцат' })[n] + (e === 'е' ? 'ом веке' : 'ого века')), LANG, () => { story = false; if (held === cap) held = queue = performance.now() + 500; }); u.rate = .97; story = true; talk.speak(u);
}

const draw = n => map?.getSource('way').setData({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: n ? n.pts.map(p => [p[0], p[1]]) : [[0, 0], [0, 0]] } });
function overview() { if (!map) return; map.fitBounds(boundsOf(T ? T.pts.map(p => ({ at: p })) : PLACES), { padding: 48, duration: 0 }); }
talk?.getVoices(); addEventListener('pagehide', shut); $('#back').onclick = () => { location.href = free ? 'index.html' : 'route.html#' + pack(t.ids, t.back); };
new ResizeObserver(() => { fresh = true; document.documentElement.style.setProperty('--ph', $('#panel').offsetHeight + 'px'); }).observe($('#panel'));
addEventListener('hashchange', () => location.reload()); if (history.state?.drive) history.replaceState(null, ''); idle(); if (auto) { go(); if (driving && !free) say([voice && talk && locked() && tt`Коснитесь экрана, чтобы включить голос`, tt`Чтобы подсказывать повороты, отправляю ваши координаты сервису дорог OSRM`].filter(Boolean).join('. '), 8000); }
try {
  maplibregl = await maps(); const m = await pageMap(maplibregl, 'map', { cooperativeGestures: false, maxZoom: 18, maxPitch: 60, bounds: [[74.1, 41.45], [78.75, 43.1]] }, { streets: true }); foldCredits(m);
  const top = m.getStyle().layers.find(l => l.type === 'symbol').id, wide = k => ['interpolate', ['linear'], ['zoom'], 8, 5 * k, 14, 8 * k, 17, 15 * k]; m.addSource('way', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  for (const [id, k, c] of [['way-edge', 1.5, isDark() ? '#081733' : '#fff'], ['way', 1, isDark() ? '#FF8FA8' : '#C2304C']]) m.addLayer({ id, type: 'line', source: 'way', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-width': wide(k), 'line-color': c } }, top);
  for (const p of PLACES) { const e = makePin(maplibregl, m, p, () => { if (driving) say(p.name); else location.href = 'place.html#' + p.id; }); e.classList.remove('wait'); e.classList.toggle('dim', !free && !t.ids.includes(p.id)); }
  for (const n of ['dragstart', 'zoomstart', 'rotatestart', 'pitchstart']) m.on(n, e => { if (e.originalEvent && driving) release(); });
  $('#me').onclick = () => { follow = fresh = true; $('#me').hidden = true; }; map = m; draw(driving && N ? N : T); if (driving && aim) puck(); else overview();
} catch (e) { console.error('Карта не загрузилась:', e); $('#map').innerHTML = `<p class="mut" style="padding:160px 16px">${tt`Карта не загрузилась. Голос и рассказы работают и без неё.`}</p>`; }

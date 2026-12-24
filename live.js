// В дороге: положение, сколько осталось, рассказы о местах рядом, штамп по прибытии
import { tt, LANG, VOICE } from './i18n.js';
import * as maplibregl from 'https://cdn.jsdelivr.net/npm/maplibre-gl@6.23.1/dist/maplibre-gl.mjs';
import { pageMap } from './map-style.js';
import { PLACES, makePin, foldCredits, boundsOf } from './places.js';
import { GUIDE } from './guide.js';
import { HOME, byId, nameOf, title, unpack, pack, plan, days, kms, hours } from './trip.js';
import { $, $$, icon, suns, say, CALM } from './ui.js';
import { get, set } from './store.js';
import { sunTimes, hm } from './sun.js';
import { hitLake, lake, lakeName, LAKE_ALL } from './lake.js';
import { STAMP, putStamp, between } from './stamps.js';
import { needLines } from './roads.js';
import { ALONG, track, snap, pointAt } from './along.js';

let t = location.hash.length > 1 ? unpack(location.hash.slice(1)) : get('route', { ids: [], back: true }); t.ids = (t.ids || []).filter(byId);
await Promise.race([needLines(t.ids, t.back), new Promise(r => setTimeout(r, 5000))]);
const free = !t.ids.length, T = free ? null : track(t.ids, t.back), talk = window.speechSynthesis;
let map, me, watch = null, demo = null, voice = get('voice', true), told = new Set(), last = 0, lock, follow = true, held = 0, queue = 0;
const OWN = PLACES.filter(p => free || t.ids.includes(p.id)), SPOTS = [...ALONG.filter(a => !OWN.some(p => between(a.at, p.at) < 6)), ...OWN.map(p => ({ id: p.id, name: p.name, at: p.at, r: Math.max(STAMP[p.id][3], 2.5), text: GUIDE[p.id].story.slice(0, 2), place: true }))];

function idle(msg) {
  const p = free ? null : plan(t.ids, t.back);
  $('#panel').innerHTML = `<div class="hi"><i data-sun="ride"></i><div><h1>${free ? tt`Поеду с вами` : title(t.ids)}</h1><p class="mut">${free ? tt`Расскажу о местах, мимо которых проезжаете.` : tt`${days(p.days)}, ${kms(p.km)} км`}</p></div></div>
  <section style="padding-top:6px">${msg ? `<p class="warn" style="margin:0 0 14px">${msg}</p>` : ''}<div class="btns"><button type="button" class="btn pri" id="go">${icon('loc', 22)}${tt`Поехали`}</button><button type="button" class="btn" id="show">${icon('play', 20, 'currentColor')}${tt`На примере`}</button></div>
  <p class="mut small" style="margin-top:14px">${tt`Нужна геолокация. В дороге ваше место никуда не отправляется. Держите страницу открытой: в фоне браузер перестаёт следить за дорогой.`}</p><p class="mut small" style="margin-top:8px">${tt`За рулём не смотрите в экран, рассказ можно просто слушать.`}</p>
  ${free ? `<a class="link" href="route.html" style="display:inline-block;margin-top:4px">${tt`Выбрать маршрут`}</a>` : ''}</section>`; suns(); $('#go').onclick = go; $('#show').onclick = example;
}
function going() {
  $('#panel').innerHTML = `<section style="padding-top:18px"><p class="mut" id="to"></p><p id="left" role="status"></p><progress id="bar" max="1" value="0" ${free ? 'hidden' : ''}></progress>
  <div class="trio"><div class="gps"><small>${tt`Высота`}</small><b id="alt">${tt`нет данных`}</b></div><div class="gps"><small>${tt`Скорость`}</small><b id="spd">${tt`нет данных`}</b></div><div><small id="sl">${tt`Закат`}</small><b id="sn"></b></div></div></section>
  <section id="tale" hidden><i class="sun-s" data-sun="happy"></i><div><h2></h2><p></p><a class="link" hidden>${tt`Подробнее`}</a></div></section>
  <section style="padding-bottom:24px"><div class="btns"><button type="button" class="btn" id="vo" aria-pressed="${voice}"></button><button type="button" class="btn" id="stop">${tt`Закончить`}</button></div></section>`; suns(); mute(); $('#stop').onclick = () => { stop(); idle(); overview(); };
  $('#vo').onclick = () => { voice = !voice; set('voice', voice); if (!voice) talk?.cancel(); mute(); };
}
const mute = () => { $('#vo').setAttribute('aria-pressed', voice); $('#vo').innerHTML = icon(voice ? 'pause' : 'play', 22) + (voice ? tt`Рассказывать молча` : tt`Рассказывать вслух`); };
function stop() { if (watch !== null) navigator.geolocation.clearWatch(watch); watch = null; cancelAnimationFrame(demo); demo = null; talk?.cancel(); lock?.release?.().catch(() => { }); lock = null; me?.remove(); me = null; told.clear(); last = 0; held = 0; queue = 0; follow = true; }
async function awake() { try { lock = await navigator.wakeLock?.request('screen'); } catch { } }
document.addEventListener('visibilitychange', () => { if (!document.hidden && watch !== null) awake(); });

function go() {
  if (!navigator.geolocation) return idle(tt`Этот браузер не умеет определять место.`);
  talk?.cancel(); going(); $('#left').textContent = tt`Ищу вас`; awake(); let first = true;
  watch = navigator.geolocation.watchPosition(p => { const c = p.coords; step([c.longitude, c.latitude], { alt: c.altitude, spd: c.speed, acc: c.accuracy, first }); first = false; }, e => { if (e.code === 1 || first) { stop(); idle(e.code === 1 ? tt`Геолокация закрыта. Разрешите её в настройках браузера и попробуйте снова.` : tt`Не удалось поймать сигнал. Выйдите под открытое небо и попробуйте снова.`); } }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 });
}
function example() {
  talk?.cancel(); going(); $$('.trio .gps').forEach(x => x.hidden = true); say(tt`Это пример, штампы не ставятся`, 3500); const D = T || track(['burana', 'issykkul', 'jetioguz', 'skazka'], true); let km = 0, prev = performance.now();
  const tick = now => { if (now > held) km += Math.min(now - prev, 100) / 1000 * Math.max(6, D.km / 75); prev = now; if (km >= D.km) { step(pointAt(D, D.km), { demo: true }); held = 0; say(tt`Приехали. Пример закончился`, 3500); stop(); idle(); overview(); return; } step(pointAt(D, km), { demo: true, T: D }); demo = requestAnimationFrame(tick); }; held = 0; demo = requestAnimationFrame(tick);
}
function step(at, o) {
  if (!$('#left')) return; const D = T || o.T, s = D && snap(D, at, last);
  if (s && s.off < 15) {
    last = s.km; const n = D.stops.find(x => x.km > s.km + .7) || D.stops.at(-1), d = Math.max(0, n.km - s.km), i = D.stops.indexOf(n), leg = { km: n.km - (D.stops[i - 1]?.km || 0), min: n.min - (D.stops[i - 1]?.min || 0) };
    $('#to').textContent = (`${tt`Дальше:`} `) + nameOf(n.id); $('#left').textContent = d < 1 ? tt`Вы рядом` : tt`${kms(d)} км, ${hours(d / leg.km * leg.min)}`; $('#bar').hidden = false; $('#bar').value = s.km / D.km;
  } else {
    const l = PLACES.map(p => [p, between(at, p.at)]).sort((a, b) => a[1] - b[1])[0]; $('#to').textContent = free ? tt`Ближайшее место` : tt`Вы в стороне от маршрута. Ближе всего`; $('#left').textContent = tt`${l[0].name}, по прямой ${kms(l[1])} км`; $('#bar').hidden = true;
  }
  if (o.alt != null) $('#alt').textContent = Math.round(o.alt) + (` ${tt`м`}`); if (o.spd != null && o.spd >= 0) $('#spd').textContent = Math.round(o.spd * 3.6) + (` ${tt`км/ч`}`);
  const S = sunTimes(at), now = Date.now(), day = now > S.rise && now < S.set; $('#sl').textContent = day ? tt`Закат` : tt`Рассвет`; $('#sn').textContent = hm(day ? S.set : now < S.rise ? S.rise : sunTimes(at, new Date(now + 864e5)).rise);
  if (map) { if (!me) { const e = document.createElement('div'); e.className = 'rider'; e.innerHTML = SAPAR.ride; me = new maplibregl.Marker({ element: e }).setLngLat(at).addTo(map); map.jumpTo({ center: at, zoom: 9 }); } me.setLngLat(at); if (follow) o.demo ? map.jumpTo({ center: at }) : map.easeTo({ center: at, zoom: Math.max(map.getZoom(), 10), duration: CALM ? 0 : 800 }); }
  const spot = performance.now() > queue && SPOTS.filter(x => !told.has(x.id) && between(at, x.at) < x.r).sort((a, b) => between(at, a.at) - between(at, b.at))[0]; if (spot) tell(spot, o.demo);
  if (!o.demo) for (const p of PLACES) if (putStamp(p.id, at, o.acc)) say(tt`Новый штамп: ${p.name}`, 4500);
  if (!o.demo) { const l = hitLake(at, o.acc); if (l.length) say(tt`Иссык-Куль: ${l.map(lakeName).join(', ')}, ${lake().n} из ${LAKE_ALL}`, 5000); }
}
function tell(x, isDemo) {
  told.add(x.id); const b = $('#tale'), a = $('a', b); b.hidden = false; $('h2', b).textContent = x.name; $('p', b).textContent = x.text.join(' '); a.hidden = !x.place; if (x.place) a.href = 'place.html#' + x.id; b.classList.remove('in'); void b.offsetWidth; b.classList.add('in');
  const now = performance.now(), read = isDemo ? 4500 : 20000; queue = now + read; held = isDemo ? now + read : 0; if (!voice || !talk) return;
  const v = talk.getVoices().filter(z => z.lang.toLowerCase().startsWith(LANG)); if (talk.getVoices().length && !v.length) return; const u = new SpeechSynthesisUtterance((x.text.join(' ')).replace(/XI века?/g, 'одиннадцатого века').replace(/XX века/g, 'двадцатого века').replace(/XIX века/g, 'девятнадцатого века').replace('XII века', 'двенадцатого века')); u.lang = VOICE; if (v[0]) u.voice = v.find(z => /milena|google/i.test(z.name)) || v[0]; u.rate = .97;
  const cap = now + 25000; if (isDemo) held = queue = cap; u.onend = u.onerror = () => { if (held === cap) held = queue = performance.now() + 500; }; talk.speak(u);
}
function overview() { if (!map) return; const c = T ? T.pts.map(p => ({ at: p })) : PLACES; map.fitBounds(boundsOf(c), { padding: 48, duration: 0 }); }
talk?.getVoices(); addEventListener('pagehide', stop); $('#back').onclick = () => { location.href = free ? 'index.html' : 'route.html#' + pack(t.ids, t.back); };
addEventListener('hashchange', () => location.reload()); idle();
try {
  const m = await pageMap(maplibregl, 'map', { cooperativeGestures: false, bounds: [[74.1, 41.45], [78.75, 43.1]] }); foldCredits(m);
  if (T) { const dark = document.documentElement.dataset.theme === 'dark', top = m.getStyle().layers.find(l => l.type === 'symbol').id; m.addSource('way', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: T.pts.map(p => p.slice(0, 2)) } } }); m.addLayer({ id: 'way', type: 'line', source: 'way', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-width': 5, 'line-color': dark ? '#FFC93C' : '#14161A' } }, top); }
  for (const p of PLACES) { const e = makePin(maplibregl, m, p, () => { location.href = 'place.html#' + p.id; }); e.classList.remove('wait'); e.classList.toggle('dim', !free && !t.ids.includes(p.id)); }
  m.on('dragstart', () => { follow = false; $('#me').hidden = false; }); $('#me').onclick = () => { follow = true; $('#me').hidden = true; if (me) m.easeTo({ center: me.getLngLat(), zoom: 10 }); }; map = m; if (!me) overview();
} catch (e) { console.error('Карта не загрузилась:', e); $('#map').innerHTML = `<p class="mut" style="padding:80px 16px">${tt`Карта не загрузилась. Рассказы работают и без неё.`}</p>`; }

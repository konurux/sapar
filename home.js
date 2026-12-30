import { tt, tr, lc } from './i18n.js';
import { pageMap, maps } from './map-style.js';
import { PLACES, CATS, FAR, find, boundsOf, makePin, declutter, foldCredits, cityPin, CITY, CITY_BOX } from './places.js';
import { $, $$, wait, CALM, row, repaint, icon, esc, clearable } from './ui.js';
import { way, lakeMap, roundText } from './way.js';
import { facts, nextQuest, patchSvg, stepName } from './quests.js';
import { places, HOME, START, kms, plan } from './trip.js';
import { TRIPS } from './guide.js';
import { openStart, startDot } from './start.js';
import { fullMap } from './full.js';

const EAST = [[71.8, 39.6], [78.7, 42.9]], EMPTY = { q: '', cat: '', max: 1e9, saved: false, all: false };
// Без поиска карта показывает страну, а если выбран другой старт, окрестности старта
const near = PLACES.filter(p => !p.city).map(p => ({ p, d: Math.hypot((p.at[0] - START.at[0]) * .74, p.at[1] - START.at[1]) })).sort((a, b) => a.d - b.d).slice(0, 6), BASE = HOME === 'bishkek' || near[2].d > 3 ? EAST : boundsOf([START, ...near.map(x => x.p)]);
const store = { get: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { } } };
let state = { ...EMPTY }, map, pins = {}, shown = PLACES;
try { state = { ...EMPTY, ...JSON.parse(store.get('sapar.find')) }; } catch { }

if (store.get('sapar.seen')) $('#splash').remove(); else { $('#splash i').innerHTML = SAPAR.intro; const off = () => $('#splash').classList.add('off'); $('#splash').onclick = off; setTimeout(off, CALM ? 0 : 1300); store.set('sapar.seen', 1); }

function quest() {
  const f = facts(), x = nextQuest(f); $('#quest').hidden = !x; if (!x) return; const at = x.d.indexOf(false);
  $('#quest').innerHTML = `<a class="quest" href="pass.html#q=${x.q.id}"><i class="patch">${patchSvg(x.q, f)}</i><span><b>${x.n ? tt`Квест` : tt`Начните с квеста`} «${x.q.name}»</b><span>${tt`${x.n ? `${tt`Готово ${x.n} из ${x.d.length}.`} ` : ''}Дальше: ${stepName(x.q.steps[at])}`}</span></span>${icon('fwd', 18)}</a>`;
}
quest(); addEventListener('kept', quest); addEventListener('saved', quest); addEventListener('pageshow', e => { if (e.persisted) quest(); });

document.addEventListener('click', e => { if (e.target.closest('[data-reset]')) { state = { ...EMPTY }; $('#q').value = ''; cross(); hints(false); render(); } });
addEventListener('saved', () => { if (state.saved) render(); });

function render() {
  const { q, cat, max, saved, all } = state, on = !!(q.trim() || cat || max < FAR || saved || all), list = find(state); shown = on ? list : PLACES;
  $('#results').hidden = !on; $('#story').hidden = on;
  if (on) { $('#count').textContent = all && list.length === PLACES.length ? tt`Все места` : list.length ? (`${tt`Нашлось`} `) + places(list.length) : tt`Ничего`; $('#count').classList.toggle('hidden', !list.length); $('#rows').innerHTML = list.map(p => row(p)).join(''); $('#none').hidden = !!list.length; }
  $$('#chips button').forEach(b => b.setAttribute('aria-pressed', b.value === cat)); $('#open').classList.toggle('on', max < FAR || saved);
  $('#max').value = max; $('#only').checked = saved; $('#maxl').textContent = max < FAR ? tt`Не дальше ${max} км ${lc(START.from)} по дороге` : tt`Любое расстояние`;
  $('#apply').textContent = list.length ? tt`Показать ${places(list.length)}` : tt`Ничего не нашлось`;
  store.set('sapar.find', JSON.stringify(state)); clearTimeout(render.t); render.t = setTimeout(focus, 220, on);
}
function focus(on) {
  if (!map) return; const town = on && shown.length > 2 && shown.every(p => p.city); for (const p of PLACES) pins[p.id].classList.toggle('gone', !shown.includes(p)); if (!shown.length) return;
  const c = map.cameraForBounds(town ? CITY_BOX : on ? boundsOf(shown) : BASE, { padding: { top: 84, bottom: 44, left: 44, right: 44 }, maxZoom: town ? 13 : 10 }); map.easeTo({ ...c, bearing: 0, pitch: 0, duration: CALM ? 0 : 900 });
}

$('#chips').innerHTML = ['', CITY, ...CATS].map(c => `<button type="button" value="${c}">${c ? tr(c) : tt`Все`}</button>`).join('');
$('#chips').onclick = e => { const b = e.target.closest('button'); if (!b) return; state.cat = b.value; if (!b.value) state.all = false; b.scrollIntoView({ behavior: CALM ? 'auto' : 'smooth', inline: 'center', block: 'nearest' }); render(); };
$('#max').max = FAR; $('#city span').textContent = START.name; if (HOME !== 'bishkek') $('#nearh').textContent = START.t ? tt`Ближе всего к вам` : tt`Ближе всего`; if (location.hash === '#from') { history.replaceState(null, '', location.pathname); setTimeout(openStart, 300); }
// Подсказки прямо под полем: их видно и с открытой клавиатурой
const box = $('#hints'), q = $('#q'); let at = -1;
function hints(on = true) {
  at = -1; const text = q.value.trim(), list = on && text ? find({ q: text }).slice(0, 5) : []; box.hidden = !on || !text; q.setAttribute('aria-expanded', !box.hidden); q.removeAttribute('aria-activedescendant'); if (box.hidden) return;
  box.innerHTML = list.length ? list.map((p, i) => `<a role="option" id="h${i}" aria-selected="false" tabindex="-1" href="place.html#${p.id}"><img src="img/s/${p.id}.webp" alt=""><span><b>${p.name}</b><small>${p.cat}, ${p.dist}</small></span>${icon('fwd', 18)}</a>`).join('') : `<p class="mut">${tt`По запросу «${esc(text)}» ничего нет. Проверьте буквы или попробуйте другое слово.`}</p>`;
}
q.value = state.q; const cross = clearable(q); const lift = () => { if (innerWidth < 860 && $('#find').getBoundingClientRect().top > 24) $('#find').scrollIntoView({ block: 'start' }); }; // поле наверх, чтобы клавиатура не закрыла подсказки
q.oninput = () => { state.q = q.value; hints(); render(); lift(); };
q.onfocus = () => { hints(); setTimeout(lift, 150); };
q.onkeydown = e => {
  const l = $$('a', box); if (e.key === 'Escape' && !box.hidden) { e.preventDefault(); hints(false); } if (box.hidden || !l.length) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); at = e.key === 'ArrowDown' ? (at + 1) % l.length : (at < 1 ? l.length : at) - 1; l.forEach((a, i) => a.setAttribute('aria-selected', i === at)); q.setAttribute('aria-activedescendant', 'h' + at); }
  if (e.key === 'Enter' && at >= 0) { e.preventDefault(); l[at].click(); }
};
document.addEventListener('pointerdown', e => { if (!e.target.closest('#find .line,#hints')) hints(false); });
$('#find').onsubmit = e => { e.preventDefault(); hints(false); q.blur(); };
$('#all').onclick = () => { state.all = true; render(); $('#results').scrollIntoView({ behavior: CALM ? 'auto' : 'smooth', block: 'nearest' }); };
$('#open').onclick = () => $('#filters').showModal(); $('#filters').onclick = e => { if (e.target === $('#filters')) $('#filters').close(); };
$('#max').oninput = e => { state.max = +e.target.value >= FAR ? 1e9 : +e.target.value; render(); }; $('#only').onchange = e => { state.saved = e.target.checked; render(); };
$('#near').innerHTML = find({}).filter(p => !p.city).slice(0, 4).map(p => row(p)).join('');
$$('.tile').forEach(t => { const p = PLACES.find(x => t.hash === '#' + x.id); t.querySelector('b').textContent = p.name; t.querySelector('span').textContent = `${p.cat}, ${p.dist}`; });
// Бишкек: столица открывает главную
const town = PLACES.filter(p => p.city), days1 = TRIPS.filter(t => t.ids.every(id => town.some(p => p.id === id)));
$('#town').innerHTML = `<button type="button" class="cap" data-town><img src="img/manas.webp" alt="" fetchpriority="high"><span><b>${tr(CITY)}</b><span>${tt`Площади, парки, театры и базары. Почти всё в центре, пройти можно пешком.`}</span><em>${icon('map', 18)}${tt`Все ${town.length} на карте`}</em></span></button>
  <div class="strip">${['oak', 'philharmonic', 'bazaar', 'opera', 'mosque', 'victory', 'erkindik', 'dordoy', 'museum', 'circus'].map(id => town.find(p => p.id === id)).map(p => `<a class="tile" href="place.html#${p.id}"><img src="img/s/${p.id}.webp" alt="" loading="lazy"><b>${p.name}</b><span>${p.cat}</span></a>`).join('')}</div>
  <div class="ways">${days1.map(t => `<a href="route.html#${t.ids}">${icon('route', 22)}<span><b>${t.name}</b><span>${places(t.ids.length)}, ${tt`${kms(plan(t.ids).km)} км`}</span></span>${icon('fwd', 18)}</a>`).join('')}</div>`;
function openTown() { state = { ...EMPTY, cat: CITY }; q.value = ''; cross(); render(); $('#chips [aria-pressed=true]').scrollIntoView({ inline: 'center', block: 'nearest' }); scrollTo({ top: 0, behavior: CALM ? 'auto' : 'smooth' }); }
$('[data-town]').onclick = openTown;
const ring = () => { const w = way(); $('#round').innerHTML = `<a id="ring" href="round.html">${lakeMap(w)}<span><b>${tt`Вокруг Иссык-Куля`}</b><span>${roundText(w)}</span><em>${icon('fwd', 18)}${w.at ? tt`Играть дальше` : tt`Начать путь`}</em></span></a>`; }; ring();
addEventListener('pageshow', e => { if (e.persisted) { hints(false); repaint(); render(); ring(); } });
render();

try { // сначала содержимое и главное фото, потом карта
  const hero = $('.cap img'); if (!hero.complete) await Promise.race([new Promise(ok => { hero.onload = hero.onerror = ok; }), wait(2500)]);
  const maplibregl = await maps(), m = await pageMap(maplibregl, 'map', { bounds: BASE, fitBoundsOptions: { padding: { top: 84, bottom: 44, left: 44, right: 44 } } }); map = m; foldCredits(map); fullMap(m, $('#mapbox'));
  for (const p of PLACES) pins[p.id] = makePin(maplibregl, map, p, () => { location.href = 'place.html#' + p.id; }, p.city);
  pins.city = cityPin(maplibregl, map, openTown);
  startDot(maplibregl, map); const tidy = () => declutter(map, shown, pins); map.on('move', tidy); tidy(); focus(shown !== PLACES);
  while ($('#splash') && !$('#splash').classList.contains('off')) await wait(100);
  pins.city.classList.remove('wait'); for (const p of PLACES) { pins[p.id].classList.remove('wait'); if (!p.city) await wait(CALM ? 0 : 35); }
} catch (e) { console.error('Карта не загрузилась:', e); $('#mapbox').classList.add('fail'); }

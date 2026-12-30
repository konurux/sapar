import { tt, tr, lc } from './i18n.js';
import { pageMap, maps } from './map-style.js';
import { PLACES, reDist, fromMe, CATS, FAR, find, boundsOf, makePin, declutter, foldCredits, cityPin, CITY, CITY_BOX, LAKE, LAKE_BOX } from './places.js';
import { $, $$, wait, CALM, say, suns, row, repaint, icon, esc, clearable } from './ui.js';
import { places, hours, HOME, START, CITIES, kms, plan } from './trip.js';
import { road } from './roads.js';
import { openStart, startDot } from './start.js';
import { unknown, stale, locate, reason, ASK } from './locate.js';
import { fullMap } from './full.js';

const EAST = [[71.8, 39.6], [78.7, 42.9]], EMPTY = { q: '', cat: '', max: 1e9, saved: false, all: false };
// Без поиска карта показывает страну, а если выбран другой старт, окрестности старта
const base = () => { if (START.t) { const l = [...PLACES].sort((a, b) => a.km - b.km).slice(0, 4), d = [0, 1].map(k => Math.max(.004, ...l.map(p => Math.abs(p.at[k] - START.at[k])))); return [[START.at[0] - d[0], START.at[1] - d[1]], [START.at[0] + d[0], START.at[1] + d[1]]]; }
  const near = PLACES.filter(p => !p.city).map(p => ({ p, d: Math.hypot((p.at[0] - START.at[0]) * .74, p.at[1] - START.at[1]) })).sort((a, b) => a.d - b.d).slice(0, 6); return HOME === 'bishkek' || near[2].d > 3 ? EAST : boundsOf([START, ...near.map(x => x.p)]); };
const store = { get: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { } } };
let GL, dot, state = { ...EMPTY }, map, pins = {}, shown = PLACES;
try { state = { ...EMPTY, ...JSON.parse(store.get('sapar.find')) }; } catch { }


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
  if (!map) return; const town = on && shown.length > 2 && shown.every(p => p.city), lake = on && state.cat === LAKE && !state.q.trim(); for (const p of PLACES) pins[p.id].classList.toggle('gone', !shown.includes(p)); if (!shown.length) return;
  const c = map.cameraForBounds(town ? CITY_BOX : lake ? LAKE_BOX : on ? boundsOf(shown) : base(), { padding: { top: 84, bottom: 44, left: 44, right: 44 }, maxZoom: town || (!on && START.t) ? 13 : 10 }); map.easeTo({ ...c, bearing: 0, pitch: 0, duration: CALM ? 0 : 900 });
}

$('#chips').innerHTML = ['', CITY, LAKE, ...CATS].map(c => `<button type="button" value="${c}">${c ? tr(c) : tt`Все`}</button>`).join('');
$('#chips').onclick = e => { const b = e.target.closest('button'); if (!b) return; state.cat = b.value; if (!b.value) state.all = false; b.scrollIntoView({ behavior: CALM ? 'auto' : 'smooth', inline: 'center', block: 'nearest' }); render(); };
if (location.hash === '#from') { history.replaceState(null, '', location.pathname); setTimeout(openStart, 300); }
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
// Ближайшее к человеку: первым делом на странице. Расстояния везде считаем от того же места
const away = p => { const r = road(HOME, p.id); return p.km < 1 ? fromMe(p) : `${fromMe(p)}, ${hours(r.min)}`; };
function paintNear(busy) {
  const me = !!START.t; $('#max').max = FAR; $('#city span').textContent = START.name; $('#nearh').textContent = me ? tt`Рядом с вами` : HOME === 'bishkek' ? tt`Рядом с Бишкеком` : tt`Ближе всего`;
  $('#mine').innerHTML = busy ? `<i data-sun="think"></i><span>${ASK}</span>` : me ? `<span>${START.approx ? tt`Расстояния от вас, примерно: сервис дорог не ответил.` : tt`Расстояния по дороге от вашего места.`}</span><button type="button" class="link" data-me>${tt`Обновить`}</button>` : `<span>${reason() || tt`Сейчас считаю: ${lc(START.from)}.`}</span><button type="button" class="btn pri" data-me>${icon('loc', 20)}${tt`Показать рядом со мной`}</button>`; suns($('#mine'));
  $('#near').innerHTML = find({}).filter(p => me || !p.city).slice(0, 4).map(p => row(p, me ? away(p) : '')).join('');
  area('#town', CITY, 'manas', tt`Площади, парки, театры и базары. Почти всё в центре, пройти можно пешком.`, pickOf(p => p.city, ['oak', 'philharmonic', 'bazaar', 'opera', 'mosque', 'victory', 'erkindik', 'dordoy', 'museum', 'circus']), true);
  area('#shore', LAKE, 'issykkul', tt`Пляжи севера, каньоны юга, ущелья и Каракол на востоке.`, pickOf(p => p.lake, ['skazka', 'alakul', 'bokonbaevo', 'jetioguz', 'ruhordo', 'karakolgorge', 'santash', 'trinity', 'barskoon', 'tamchy', 'petro', 'karakol']));
}
async function findMe(force) {
  if (force || unknown()) paintNear(true); let r = 'no'; try { r = await locate(force); } catch { }
  if (r === 'new') { reDist(); if (map) { dot?.remove(); dot = startDot(GL, map); } render(); } paintNear(); if (force && r === 'no') say(reason() || tt`Не удалось вас найти`, 4000);
}
$('#mine').onclick = e => { if (e.target.closest('[data-me]')) findMe(true); };
// Два района: столица и озеро. У каждого крупное фото и лента мест
const area = (box, cat, img, text, list, first) => {
  $(box).innerHTML = `<button type="button" class="cap"><img src="img/${img}.webp" alt="" ${first ? 'fetchpriority="high"' : 'loading="lazy"'}><span><b>${tr(cat)}</b><span>${text}</span><em>${icon('map', 18)}${tt`Все ${list.length} на карте`}</em></span></button>
  <div class="strip">${list.slice(0, 12).map(p => `<a class="tile" href="place.html#${p.id}"><img src="img/s/${p.id}.webp" alt="" loading="lazy"><b>${p.name}</b><span>${START.t ? fromMe(p) : p.cat}</span></a>`).join('')}</div>`; $(box + ' .cap').onclick = () => openArea(cat); };
const pickOf = (on, ids) => { const l = PLACES.filter(on); return [...ids.map(id => l.find(p => p.id === id)), ...l.filter(p => !ids.includes(p.id))]; };
paintNear(); if (unknown() || stale()) findMe();
function openArea(cat) { state = { ...EMPTY, cat }; q.value = ''; cross(); render(); $('#chips [aria-pressed=true]').scrollIntoView({ inline: 'center', block: 'nearest' }); scrollTo({ top: 0, behavior: CALM ? 'auto' : 'smooth' }); }
const openTown = () => openArea(CITY);
{ const h = location.hash; if (['#city', '#lake', '#search', '#all'].includes(h)) { history.replaceState(null, '', location.pathname); if (h === '#search') { state = { ...EMPTY }; q.value = ''; cross(); setTimeout(() => q.focus(), 60); } else { state = { ...EMPTY, cat: { '#city': CITY, '#lake': LAKE }[h] || '' }; q.value = ''; cross(); } } }
addEventListener('pageshow', e => { if (e.persisted) { hints(false); repaint(); render(); } });
render();

try { // сначала содержимое и главное фото, потом карта
  const hero = $('.cap img'); if (!hero.complete) await Promise.race([new Promise(ok => { hero.onload = hero.onerror = ok; }), wait(2500)]);
  const maplibregl = await maps(), m = await pageMap(maplibregl, 'map', { bounds: base(), fitBoundsOptions: { maxZoom: 13, padding: { top: 84, bottom: 44, left: 44, right: 44 } } }); map = m; foldCredits(map); fullMap(m, $('#mapbox'));
  for (const p of PLACES) pins[p.id] = makePin(maplibregl, map, p, () => { location.href = 'place.html#' + p.id; }, p.city);
  pins.city = cityPin(maplibregl, map, openTown);
  GL = maplibregl; dot = startDot(GL, map); const tidy = () => declutter(map, shown, pins); map.on('move', tidy); tidy(); focus(shown !== PLACES);
  pins.city.classList.remove('wait'); for (const p of PLACES) { pins[p.id].classList.remove('wait'); if (!p.city) await wait(CALM ? 0 : 35); }
} catch (e) { console.error('Карта не загрузилась:', e); $('#mapbox').classList.add('fail'); }

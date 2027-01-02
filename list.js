import { tt, tr, lc } from './i18n.js';
import { PLACES, reDist, fromMe, CATS, FAR, find, CITY, LAKE, AREAS, areaOf } from './places.js';
import { $, $$, CALM, say, suns, row, repaint, icon, esc, clearable } from './ui.js';
import { places, hours, HOME, START, CITIES, kms, plan, tours, days, pack } from './trip.js';
import { road } from './roads.js';
import { SWIM, WATER } from './swim.js';
import { warmFold, cold } from './warm.js';
import { skiFold, SKI_WORD } from './ski.js';
import { eatFold, hillsFold, HILL_WORD } from './eat.js';
import { kidsFold, KIDS_WORD } from './kids.js';
import { doFold, DO_WORD } from './do.js';
import { shoreBox, fillShores } from './shore.js';
import { hotBox, off, today } from './season.js';
import { openStart } from './start.js';
import { unknown, stale, locate, reason, ASK } from './locate.js';
import { pic } from './winter.js';

const EMPTY = { q: '', cat: '', max: 1e9, saved: false, all: false };
const store = { get: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { } } };
let state = { ...EMPTY }, skiing = false, eating = false, kids = false, doing = false; // пришли именно за лыжами: список баз сразу раскрыт
try { state = { ...EMPTY, ...JSON.parse(store.get('sapar.find')) }; } catch { }


document.addEventListener('click', e => { if (e.target.closest('[data-reset]')) { state = { ...EMPTY }; $('#q').value = ''; cross(); hints(false); render(); } });
addEventListener('saved', () => { if (state.saved) render(); });

// Не по сезону: в строке пометка, в списке ниже остальных
const line = p => row(p, off(p.id) ? `${p.cat}, ${p.dist}<em class="off">${tt`сейчас не сезон`}</em>` : ''), ripe = l => [...l.filter(p => !off(p.id)), ...l.filter(p => off(p.id))];
// Озеро большое, и берега у него разные: список делим, чтобы было проще выбрать, куда ехать
const COAST = [[tt`Северный берег`, tt`Пляжи, катера и летние курорты. Сюда едут купаться.`, ['balykchy', 'tamchy', 'issykkul', 'cholpon', 'ruhordo', 'petro', 'bosteri', 'semenov']],
  [tt`Восточный край`, tt`Горы, ущелья и горячие источники. Удобно жить в Караколе и выезжать на день.`, ['pristan', 'karakol', 'malbazaar', 'trinity', 'karakolgorge', 'alakul', 'altynarashan', 'jetioguz', 'santash']],
  [tt`Южный берег`, tt`Каньоны, водопады и солёное озеро. Здесь тише, чем на севере.`, ['saltlake', 'bokonbaevo', 'kajisay', 'skazka', 'tamgatash', 'barskoon', 'juuku']]];
const coasts = list => { const rest = list.filter(p => !COAST.some(c => c[2].includes(p.id))); return COAST.map(([n, t, ids]) => { const l = list.filter(p => ids.includes(p.id)); return l.length ? `<div class="coast"><h3>${n}</h3><p class="mut">${t}</p></div>${ripe(l).map(line).join('')}` : ''; }).join('') + rest.map(line).join(''); };

// Что на озере сейчас. Вода и сезон: travelto.ru, kaktus.media, лыжи: kgnomad.com
function season(d = new Date()) {
  const m = d.getMonth() + 1, t = m * 100 + d.getDate();
  return m === 12 || m < 4 ? tt`Сейчас зима. Купаться холодно, но озеро не замерзает, а у Каракола катаются на лыжах. Вечером греются в горячих источниках.` : t < 615 ? tt`Пляжный сезон ещё не начался. Вода холодная, зато на берегу тихо и свободно.` : m < 9 ? tt`Сейчас пляжный сезон. Теплее всего вода с конца июля по август, жильё бронируйте заранее.` : m < 10 ? tt`Бархатный сезон. В начале сентября ещё купаются, к концу месяца вода остывает.` : tt`Купаться уже холодно. Зато людей мало, и в каньонах не жарко.`;
}
// Готовые поездки, где почти все остановки у озера: сначала короткие, зимой первыми лыжи
const lakeTrips = () => { const near = PLACES.filter(p => areaOf(p) === 'lake').map(p => p.id); return tours(99).filter(t => { const n = t.ids.filter(x => near.includes(x)).length; return n && n >= t.ids.length - 1; }).sort((a, b) => !!b.ski - !!a.ski || a.days - b.days); };
const swimFold = () => `<details class="fold" id="swims"${[5, 6, 7, 8].includes(new Date().getMonth()) ? ' open' : ''}><summary>${tt`Где купаться`}</summary><p class="mut">${WATER}</p>${Object.keys(SWIM).map(id => row(PLACES.find(p => p.id === id), SWIM[id][0])).join('')}</details>`;
const strip = l => `<div class="strip">${l.map(t => `<a class="tile" href="route.html#${pack(t.ids, false)}"><img src="img/s/${pic(t.img || t.ids[0])}.webp" alt="" loading="lazy"><b>${t.name}</b><span>${days(t.days)}, ${tt`${kms(t.km)} км`}</span></a>`).join('')}</div>`;
// Чуйская область близко к столице: сверху поездки, которые укладываются в один день
const chuyTop = () => { const l = tours(1).filter(t => t.ids.every(x => areaOf(PLACES.find(p => p.id === x)) === 'chuy')).sort((a, b) => a.km - b.km); return (l.length ? `<h3 class="go">${tt`Поездки на один день`}</h3>${strip(l)}` : '') + skiFold(skiing) + doFold(doing) + hillsFold(eating); };
const lakeTop = () => `<p class="mut">${season()}</p>${shoreBox()}<h3 class="go">${tt`Готовые поездки`}</h3>${strip(lakeTrips())}
  ${(cold() ? [warmFold, swimFold] : [swimFold, warmFold]).map(f => f()).join('')}${eatFold()}`;

function render() {
  const { q, cat, max, saved, all } = state, on = !!(q.trim() || cat || max < FAR || saved || all), list = find(state), region = !q.trim() && AREAS.find(a => a.id === ({ [CITY]: 'city', [LAKE]: 'lake' }[cat] || cat));
  $('#results').hidden = !on; $('#story').hidden = on;
  if (on) { $('#count').textContent = all && list.length === PLACES.length ? tt`Все места` : region && list.length ? `${cat === LAKE ? region.name : region.full}, ${places(list.length)}` : list.length ? (`${tt`Нашлось`} `) + places(list.length) : tt`Ничего`; $('#count').classList.toggle('hidden', !list.length); $('#rows').innerHTML = cat === LAKE && !q.trim() ? (max >= FAR && !saved ? lakeTop() : '') + coasts(list) : (cat === 'chuy' && !q.trim() && max >= FAR && !saved ? chuyTop() : cat === CITY && !q.trim() && max >= FAR && !saved ? kidsFold(kids) : KIDS_WORD.test(q.toLowerCase()) ? kidsFold(true) : SKI_WORD.test(q.toLowerCase()) ? skiFold(true) : HILL_WORD.test(q.toLowerCase()) ? hillsFold(true) : DO_WORD.test(q.toLowerCase()) ? doFold(true) : '') + (q.trim() ? list : ripe(list)).map(line).join(''); const extra = !!$('#rows').querySelector('.fold'); $('#none').hidden = !!list.length || extra; if (extra && !list.length) $('#count').classList.add('hidden'); fillShores($('#shores')); }
  $$('#chips button').forEach(b => b.setAttribute('aria-pressed', b.value === cat)); $('#open').classList.toggle('on', max < FAR || saved);
  $('#max').value = max; $('#only').checked = saved; $('#maxl').textContent = max < FAR ? tt`Не дальше ${max} км ${lc(START.from)} по дороге` : tt`Любое расстояние`;
  $('#apply').textContent = list.length ? tt`Показать ${places(list.length)}` : tt`Ничего не нашлось`;
  store.set('sapar.find', JSON.stringify(state));
}
$('#chips').innerHTML = ['', CITY, LAKE, ...CATS].map(c => `<button type="button" value="${c}">${c ? tr(c) : tt`Все`}</button>`).join('');
$('#chips').onclick = e => { const b = e.target.closest('button'); if (!b) return; state.cat = b.value; if (!b.value) state.all = false; b.scrollIntoView({ behavior: CALM ? 'auto' : 'smooth', inline: 'center', block: 'nearest' }); render(); };
if (location.hash === '#from') { history.replaceState(null, '', location.pathname); setTimeout(openStart, 300); }
// Подсказки прямо под полем: их видно и с открытой клавиатурой
const box = $('#hints'), q = $('#q'); let at = -1;
function hints(on = true) {
  at = -1; const text = q.value.trim(), list = on && text ? find({ q: text }).slice(0, 5) : []; box.hidden = !on || !text; q.setAttribute('aria-expanded', !box.hidden); q.removeAttribute('aria-activedescendant'); if (!list.length && [KIDS_WORD, SKI_WORD, HILL_WORD, DO_WORD].some(r => r.test(text.toLowerCase()))) { box.hidden = true; q.setAttribute('aria-expanded', false); } if (box.hidden) return;
  box.innerHTML = list.length ? list.map((p, i) => `<a role="option" id="h${i}" aria-selected="false" tabindex="-1" href="place.html#${p.id}"><img src="img/s/${pic(p.id)}.webp" alt=""><span><b>${p.name}</b><small>${p.cat}, ${p.dist}</small></span>${icon('fwd', 18)}</a>`).join('') : `<p class="mut">${tt`По запросу «${esc(text)}» ничего нет. Проверьте буквы или попробуйте другое слово.`}</p>`;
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
  $('#mine').innerHTML = busy ? `<i data-sun="think"></i><span>${ASK}</span>` : me ? `<span>${START.approx ? tt`Расстояния от вас, примерно: сервис дорог не ответил.` : tt`По дороге на машине.`}</span><button type="button" class="link" data-me>${tt`Обновить`}</button>` : `<span>${reason() || tt`Сейчас считаю: ${lc(START.from)}.`}</span><button type="button" class="btn pri" data-me>${icon('loc', 20)}${tt`Показать рядом со мной`}</button>`; suns($('#mine'));
  $('#near').innerHTML = find({}).filter(p => (me || !p.city) && !off(p.id)).slice(0, 4).map(p => row(p, me ? away(p) : '')).join('');
  paintHot();
  area('#town', CITY, 'manas', tt`Площади, парки, театры и базары. Почти всё в центре, пройти можно пешком.`, pickOf(p => areaOf(p) === 'city', ['oak', 'philharmonic', 'bazaar', 'opera', 'mosque', 'victory', 'erkindik', 'dordoy', 'museum', 'circus']), true);
  area('#shore', LAKE, 'issykkul', tt`Пляжи севера, каньоны юга, ущелья и Каракол на востоке.`, pickOf(p => areaOf(p) === 'lake', ['skazka', 'cholpon', 'saltlake', 'alakul', 'bokonbaevo', 'jetioguz', 'ruhordo', 'karakolgorge', 'santash', 'trinity', 'barskoon', 'tamchy', 'petro', 'karakol']));
}
// Горячее зависит от дня: если страница пролежала открытой до завтра, обновляем
let shown = 0; const paintHot = () => { shown = +today(); $('#hot').innerHTML = hotBox(p => START.t ? away(p) : p.dist); };
document.addEventListener('visibilitychange', () => { if (!document.hidden && shown !== +today()) { paintNear(); render(); } });
async function findMe(force) {
  if (force || unknown()) paintNear(true); let r = 'no'; try { r = await locate(force); } catch { }
  if (r === 'new') { reDist(); render(); } paintNear(); if (force && r === 'no') say(reason() || tt`Не удалось вас найти`, 4000);
}
$('#mine').onclick = e => { if (e.target.closest('[data-me]')) findMe(true); };
// Два района: столица и озеро. У каждого крупное фото и лента мест
const area = (box, cat, img, text, list, first) => {
  $(box).innerHTML = `<button type="button" class="cap"><img src="img/${pic(img)}.webp" alt="" ${first ? 'fetchpriority="high"' : 'loading="lazy"'}><span><b>${tr(cat)}</b><span>${text}</span><em>${tt`Все ${places(list.length)}`}${icon('fwd', 18)}</em></span></button>
  <div class="strip">${ripe(list).slice(0, 12).map(p => `<a class="tile" href="place.html#${p.id}"><img src="img/s/${pic(p.id)}.webp" alt="" loading="lazy"><b>${p.name}</b><span>${START.t ? fromMe(p) : p.cat}</span></a>`).join('')}</div>`; $(box + ' .cap').onclick = () => openArea(cat); };
const pickOf = (on, ids) => { const l = PLACES.filter(on); return [...ids.map(id => l.find(p => p.id === id)), ...l.filter(p => !ids.includes(p.id))]; };
// Остальные области страны, те же, что на карте
$('#lands').innerHTML = `<h2>${tt`Другие области`}</h2><div class="lands">${AREAS.filter(a => !['city', 'lake'].includes(a.id)).map(a => `<button type="button" class="tile" value="${a.id}"><img src="img/${a.id === 'chuy' ? '' : 's/'}${pic(a.img)}.webp" alt="" loading="lazy"><b>${a.full}</b><span>${places(a.list.length)}</span></button>`).join('')}</div>`;
$('#lands').onclick = e => { const b = e.target.closest('button'); if (b) openArea(b.value); };
paintNear(); if (unknown() || stale()) findMe();
function openArea(cat) { state = { ...EMPTY, cat }; q.value = ''; cross(); render(); $('#chips [aria-pressed=true]')?.scrollIntoView({ inline: 'center', block: 'nearest' }); scrollTo({ top: 0, behavior: CALM ? 'auto' : 'smooth' }); }
if (['#ski', '#hills', '#do', '#chuy'].includes(location.hash)) { skiing = location.hash === '#ski'; eating = location.hash === '#hills'; doing = location.hash === '#do'; history.replaceState(null, '', location.pathname); state = { ...EMPTY, cat: 'chuy' }; q.value = ''; cross(); }
{ const h = location.hash; if (['#city', '#kids', '#lake', '#search', '#all'].includes(h)) { kids = h === '#kids'; history.replaceState(null, '', location.pathname); if (h === '#search') { state = { ...EMPTY }; q.value = ''; cross(); setTimeout(() => q.focus(), 60); } else { state = { ...EMPTY, cat: { '#city': CITY, '#kids': CITY, '#lake': LAKE }[h] || '' }; q.value = ''; cross(); } } }
addEventListener('pageshow', e => { if (e.persisted) { hints(false); repaint(); render(); } });
render();


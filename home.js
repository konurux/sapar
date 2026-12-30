// Главная: куда поехать, что взять в дорогу и во что поиграть. Карта и поиск живут в «Местах»
import { tt, tr } from './i18n.js';
import { PLACES, CITY, LAKE } from './places.js';
import { $, CALM, icon } from './ui.js';
import { way, grandSvg, roundText } from './way.js';
import { lake, lakeText, LAKE_ALL } from './lake.js';
import { get, set } from './store.js';
import { places, days, kms, plan, title, pack, draft, isWinter, byId, best, nameOf, HOME, START } from './trip.js';
import { GUIDE, TRIPS } from './guide.js';
import { weather, deg } from './weather.js';
import './start.js';

const store = { get: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { } } };
if (store.get('sapar.seen')) $('#splash').remove(); else { $('#splash i').innerHTML = SAPAR.intro; const off = () => $('#splash').classList.add('off'); $('#splash').onclick = off; setTimeout(off, CALM ? 0 : 1300); store.set('sapar.seen', 1); }
$('#city span').textContent = START.name;

// Сколько дней, такие и поездки. Дни считаем вместе с дорогой домой
let { n, summer } = { n: 2, summer: !isWinter(), ...get('pick', {}) };
const TOURS = TRIPS.map(t => { const ids = HOME === 'bishkek' ? t.ids : best(t.ids, true), p = plan(ids, true); return { ...t, ids, days: p.days, km: p.km, min: p.min }; });
function tours() {
  $('#days').innerHTML = [1, 2, 3, 5, 7].map(x => `<button type="button" data-n="${x}" aria-pressed="${x === n}">${x}</button>`).join('');
  const l = TOURS.filter(t => t.days <= n && (summer || !t.ids.some(x => GUIDE[x].summer))).sort((a, b) => b.days - a.days).slice(0, 6), [a, ...rest] = l, FACE = ['ruhordo', 'jetioguz', 'alaarcha', 'skazka', 'alakul', 'sonkul', 'arslanbob', 'trinity', 'manas', 'boom', 'burana'], img = t => t.img || FACE.find(x => t.ids.includes(x)) || t.ids[0], sub = t => tt`${days(t.days)}, ${kms(t.km)} км`;
  $('#plan').innerHTML = (a ? `<a class="cap" href="route.html#${pack(a.ids, false)}"><img src="img/${img(a)}.webp" alt="" fetchpriority="high"><span><b>${a.name}</b><span>${a.ids.length > 6 ? tt`${a.ids.slice(0, 5).map(nameOf).join(', ')} и ещё ${a.ids.length - 5}` : a.ids.map(nameOf).join(', ')}</span><em>${icon('route', 18)}${sub(a)}</em></span></a>
  ${rest.length ? `<div class="strip">${rest.map(t => `<a class="tile" href="route.html#${pack(t.ids, false)}"><img src="img/s/${img(t)}.webp" alt=""><b>${t.name}</b><span>${sub(t)}</span></a>`).join('')}</div>` : ''}` : `<p class="warn">${tt`За ${days(n)} готовой поездки отсюда нет. Возьмите больше дней или соберите свою по фото.`}</p>`)
    + `<p class="mut small">${tt`Дни посчитаны вместе с дорогой домой.`} ${summer ? '' : tt`Места за высокими перевалами не показываю: их закрывает снег.`} <button type="button" class="link" data-season>${summer ? tt`Еду не летом` : tt`Еду летом`}</button></p>`;
}
$('#first').addEventListener('click', e => { const b = e.target.closest('[data-n],[data-season]'); if (!b) return; if (b.dataset.n) n = +b.dataset.n; else summer = !summer; set('pick', { n, summer }); tours(); $(b.dataset.n ? `#days [data-n="${n}"]` : '#plan [data-season]').focus({ preventScroll: true }); });

// Поездка, которую человек уже собирает
function go() {
  const t = draft(); $('#go').hidden = !t.ids.length; if (!t.ids.length) return; const p = plan(t.ids, t.back);
  $('#go').innerHTML = `<a class="trip on" href="route.html#${pack(t.ids, t.back)}"><span class="fan">${[t.ids[0], t.ids[1] || t.ids[0]].map(x => `<img src="img/s/${x}.webp" alt="">`).join('')}</span><span><small>${tt`Ваша поездка`}</small><b>${title(t.ids)}</b><small>${tt`${days(p.days)}, ${kms(p.km)} км`}</small></span>${icon('fwd', 18)}</a>`;
}
// Два направления с погодой прямо сейчас
const town = PLACES.filter(p => p.city).length, shore = PLACES.filter(p => p.lake).length;
$('#two').innerHTML = [['city', 'manas', CITY, town, [74.6038, 42.8766], 770], ['lake', 'issykkul', LAKE, shore, byId('issykkul').at, GUIDE.issykkul.alt]].map(([h, img, name, n]) => `<a class="cap" href="places.html#${h}"><img src="img/${img}.webp" alt="" fetchpriority="high"><span><b>${tr(name)}</b><span>${places(n)}</span><em hidden></em></span></a>`).join('') + `<a class="btn" href="places.html#all">${icon('map', 22)}${tt`Все места на карте`}</a>`;
[[[74.6038, 42.8766], 770], [byId('issykkul').at, GUIDE.issykkul.alt]].forEach(([at, alt], i) => weather(at, alt).then(w => { const e = $('#two').children[i].querySelector('em'); e.textContent = `${deg(w.now)}, ${w.sky}`; e.hidden = false; }).catch(() => { }));

// Главный штамп: игра и отметки на месте в одном рисунке
function game() { const w = way(), l = lake(); $('#round').innerHTML = `<a id="ring" class="lv-${l.level.key}" href="round.html">${grandSvg()}<span><b>${tt`Вокруг Иссык-Куля`}</b><span>${l.n ? `${tt`Собрано ${l.n} из ${LAKE_ALL}`}. ${lakeText()}` : roundText(w)}</span><em>${icon('fwd', 18)}${w.at ? tt`Играть дальше` : tt`Начать путь`}</em></span></a>`; }
// Место дня: каждый день новое. Зимой не зовём туда, куда не проехать
const list = PLACES.filter(p => !(isWinter() && GUIDE[p.id].summer)), d = list[Math.floor((Date.now() + 6 * 36e5) / 864e5) * 7 % list.length];
$('#day').innerHTML = `<a class="big" href="place.html#${d.id}"><img src="img/${d.id}.webp" alt="" loading="lazy"><h2>${tt`Место дня: ${d.name}`}</h2><p>${d.text}</p></a>`;

const all = () => { tours(); go(); game(); }; all();
addEventListener('pageshow', e => { if (e.persisted) all(); });

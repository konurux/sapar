// Главная: сколько дней и куда поехать. Карта и поиск живут в «Местах»
import { tt } from './i18n.js';

import { $, CALM, icon } from './ui.js';

import { get, set } from './store.js';
import { places, days, kms, full, tours, title, pack, draft, isWinter, nameOf, START } from './trip.js';
import { cost } from './cost.js';

import './start.js';

const store = { get: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { } } };
if (store.get('sapar.seen')) $('#splash').remove(); else { $('#splash i').innerHTML = SAPAR.intro; const off = () => $('#splash').classList.add('off'); $('#splash').onclick = off; setTimeout(off, CALM ? 0 : 1300); store.set('sapar.seen', 1); }
$('#city span').textContent = START.name;

// Сколько дней, такие и поездки. Дни считаем вместе с дорогой домой
let { n, summer } = { n: 2, summer: !isWinter(), ...get('pick', {}) };
function show() {
  $('#days').innerHTML = [1, 2, 3, 5, 7].map(x => `<button type="button" data-n="${x}" aria-pressed="${x === n}">${x}</button>`).join('');
  const l = tours(n, summer).slice(0, 6), [a, ...rest] = l, FACE = ['ruhordo', 'jetioguz', 'alaarcha', 'skazka', 'alakul', 'sonkul', 'arslanbob', 'trinity', 'manas', 'boom', 'burana'], img = t => t.img || FACE.find(x => t.ids.includes(x)) || t.ids[0], sub = t => tt`${days(t.days)}, ${kms(t.km)} км`;
  $('#plan').innerHTML = (a ? `<a class="cap" href="route.html#${pack(a.ids, false)}"><img src="img/${img(a)}.webp" alt="" fetchpriority="high"><span><b>${a.name}</b><span>${a.ids.length > 6 ? tt`${a.ids.slice(0, 5).map(nameOf).join(', ')} и ещё ${a.ids.length - 5}` : a.ids.map(nameOf).join(', ')}</span><span class="ems"><em>${icon('route', 18)}${sub(a)}</em><em>${tt`около ${cost(a.ids).about} сом с человека`}</em></span></span></a>
  ${rest.length ? `<div class="strip">${rest.map(t => `<a class="tile" href="route.html#${pack(t.ids, false)}"><img src="img/s/${img(t)}.webp" alt=""><b>${t.name}</b><span>${sub(t)}</span></a>`).join('')}</div>` : ''}` : `<p class="warn">${tt`За ${days(n)} готовой поездки отсюда нет. Возьмите больше дней или соберите свою по фото.`}</p>`)
    + `<p class="mut small">${tt`Дни посчитаны вместе с дорогой домой.`} ${summer ? '' : tt`Места за высокими перевалами не показываю: их закрывает снег.`} <button type="button" class="link" data-season>${summer ? tt`Еду не летом` : tt`Еду летом`}</button></p>`;
}
$('#first').addEventListener('click', e => { const b = e.target.closest('[data-n],[data-season]'); if (!b) return; if (b.dataset.n) n = +b.dataset.n; else summer = !summer; set('pick', { n, summer }); show(); $(b.dataset.n ? `#days [data-n="${n}"]` : '#plan [data-season]').focus({ preventScroll: true }); });

// Поездка, которую человек уже собирает
function go() {
  const t = draft(); $('#go').hidden = !t.ids.length; if (!t.ids.length) return; const p = full(t.ids);
  $('#go').innerHTML = `<a class="trip on" href="route.html#${pack(t.ids, t.back)}"><span class="fan">${[t.ids[0], t.ids[1] || t.ids[0]].map(x => `<img src="img/s/${x}.webp" alt="">`).join('')}</span><span><small>${tt`Ваша поездка`}</small><b>${title(t.ids)}</b><small>${tt`${days(p.days)}, ${kms(p.km)} км`}</small></span>${icon('fwd', 18)}</a>`;
}
const all = () => { show(); go(); }; all();
addEventListener('pageshow', e => { if (e.persisted) all(); });

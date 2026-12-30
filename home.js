// Главная: сколько дней и куда поехать. Карта и поиск живут в «Местах»
import { tt } from './i18n.js';
import { $, CALM, icon } from './ui.js';
import { get, set } from './store.js';
import { places, days, kms, full, tours, title, pack, draft, isWinter, nameOf, START } from './trip.js';
import { cost, FEE, budget, val } from './cost.js';
import { waiting } from './party.js';
import './start.js';

const store = { get: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { } } };
if (store.get('sapar.seen')) $('#splash').remove(); else { $('#splash i').innerHTML = SAPAR.intro; const off = () => $('#splash').classList.add('off'); $('#splash').onclick = off; setTimeout(off, CALM ? 0 : 1300); store.set('sapar.seen', 1); }
$('#city span').textContent = START.name;

// Сколько дней, такие и поездки. Дни считаем вместе с дорогой домой
let { n, summer } = { n: 2, summer: !isWinter(), ...get('pick', {}) };
function show() {
  $('#days').innerHTML = [1, 2, 3, 5, 7].map(x => `<button type="button" data-n="${x}" aria-pressed="${x === n}">${x}</button>`).join('');
  const l = tours(n, summer).slice(0, 6), FACE = ['ruhordo', 'jetioguz', 'alaarcha', 'skazka', 'alakul', 'sonkul', 'arslanbob', 'trinity', 'manas', 'boom', 'burana'], img = t => t.img || FACE.find(x => t.ids.includes(x)) || t.ids[0];
  // Что входит в цену: видно сразу, без захода в план
  const incl = t => [tt`Бензин`, t.days > 1 && tt`ночёвки`, tt`еда`, t.ids.some(x => FEE[x]) && tt`вход в парк`].filter(Boolean).join(', ');
  // Поездки листаются пальцем, вся карточка ведёт в план
  const slide = (t, i) => `<li><a class="slide" href="route.html#${pack(t.ids, false)}"><img src="img/${img(t)}.webp" alt="" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}><span class="txt"><b>${t.name}</b><span>${t.ids.length > 4 ? tt`${t.ids.slice(0, 3).map(nameOf).join(', ')} и ещё ${t.ids.length - 3}` : t.ids.map(nameOf).join(', ')}</span><span class="nums"><em>${days(t.days)}</em><em>${tt`${kms(t.km)} км`}</em><em>${tt`около ${cost(t.ids).about} сом с человека`}</em><small>${incl(t)}</small></span><i class="cta">${tt`Построить маршрут`}${icon('fwd', 20)}</i></span></a></li>`;
  $('#plan').innerHTML = (l.length ? `<ul class="deck${l.length < 2 ? ' one' : ''}">${l.map(slide).join('')}</ul>` : `<p class="warn">${tt`За ${days(n)} готовой поездки отсюда нет. Возьмите больше дней или соберите свою по фото.`}</p>`)
    + `<p class="mut small">${tt`Дни вместе с дорогой домой. Цена с человека, людей в машине: ${Math.max(1, Math.round(val(budget().men)))}.`} ${summer ? '' : tt`Места за высокими перевалами не показываю: их закрывает снег.`} <button type="button" class="link" data-season>${summer ? tt`Еду не летом` : tt`Еду летом`}</button></p>`;
}
$('#first').addEventListener('click', e => { const b = e.target.closest('[data-n],[data-season]'); if (!b) return; if (b.dataset.n) n = +b.dataset.n; else summer = !summer; set('pick', { n, summer }); show(); $(b.dataset.n ? `#days [data-n="${n}"]` : '#plan [data-season]').focus({ preventScroll: true }); });

// Поездка, которую человек уже собирает
function go() {
  const t = draft(); $('#go').hidden = !t.ids.length; if (!t.ids.length) return; const p = full(t.ids);
  $('#go').innerHTML = `<a class="trip on" href="route.html#${pack(t.ids, t.back)}"><span class="fan">${[t.ids[0], t.ids[1] || t.ids[0]].map(x => `<img src="img/s/${x}.webp" alt="">`).join('')}</span><span><small>${tt`Ваша поездка`}</small><b>${title(t.ids)}</b><small>${tt`${days(p.days)}, ${kms(p.km)} км`}</small></span>${icon('fwd', 18)}</a>`;
}
const all = () => { show(); go(); }; all();
addEventListener('pageshow', e => { if (e.persisted) all(); });
waiting();

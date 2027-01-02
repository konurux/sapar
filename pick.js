// Листаем фото: «хочу» или «мимо», потом Сапар собирает поездку под число дней
import { tt, lc } from './i18n.js';
import { PLACES } from './places.js';
import { GUIDE } from './guide.js';
import { byId, best, plan, full, pack, title, days, kms, hours, nameOf, isWinter, START, HOME } from './trip.js';
import { $, $$, icon, suns, say, wait, CALM } from './ui.js';
import { get, set } from './store.js';
import { unknown, locate, ASK } from './locate.js';
import { off, hot, seasonAt, WHEN, HIKE } from './season.js';
import { pic } from './winter.js';

let { n, when } = { n: 3, when: 'now', ...get('pick', {}) }, deck = [], likes = [], done = [], why = {};
// Что успеть за n дней: начинаем с каждого из ближних мест и добавляем то, что меньше всего удлиняет дорогу
const fit = (ids, n) => {
  let top = null; const see = x => { const b = best(x, true), p = plan(b, true); return p.days <= n ? { ids: b, p } : null; }, better = (a, b) => !b || a.ids.length > b.ids.length || a.ids.length === b.ids.length && a.p.min < b.p.min;
  for (const s of [...ids].sort((a, b) => byId(a).km - byId(b).km).slice(0, 8)) { let cur = see([s]); while (cur) { if (better(cur, top)) top = cur; let nx = null; for (const x of ids) if (!cur.ids.includes(x)) { const c = see([...cur.ids, x]); if (c && better(c, nx)) nx = c; } cur = nx; } } return top;
};
// Закрытое в это время не показываем, а то, что сейчас лучше всего, ставим первым
const date = () => new Date(seasonAt(when).at + 'T12:00:00'), pool = () => { const d = date(); return PLACES.filter(p => !off(p.id, d) && plan([p.id], true).days <= n); };
const ripe = l => hot(date(), 99).filter((x, i, h) => l.includes(x.id) && h.findIndex(y => y.id === x.id) === i).map(x => [x.id, x.why]), mix = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);

function start() {
  $('#pick').innerHTML = `<div class="hi"><i data-sun="happy"></i><div><h1>${tt`Соберём поездку по фото`}</h1><p class="mut">${tt`Листайте места, а я уложу понравившиеся в ваши дни.`}</p></div></div>
  <section><h2>${tt`Сколько дней?`}</h2><div class="seg" role="group" aria-label="${tt`Сколько дней`}">${[1, 2, 3, 5, 7].map(x => `<button type="button" data-n="${x}" aria-pressed="${x === n}">${x}</button>`).join('')}</div></section>
  <section><h2>${tt`Когда едете?`}</h2><div class="seg many" role="group" aria-label="${tt`Когда едете`}">${WHEN.map(([k, t]) => `<button type="button" data-s="${k}" aria-pressed="${k === when}">${t}</button>`).join('')}</div>${!off('sonkul', date()) ? '' : `<p class="mut small" style="margin-top:10px">${tt`Места за высокими перевалами не показываю: их закрывает снег.`}</p>`}</section>
  <section><div class="btns"><button type="button" class="btn pri" id="go">${tt`Листать места`}</button><button type="button" class="btn" id="luck">${icon('dice', 22)}${tt`Удивить меня`}</button></div></section>`; suns();
  const from = (how, run) => async e => { // сначала узнаём, откуда ехать
    if (!unknown()) { run(); return; } const b = e.currentTarget; $$('.btns button').forEach(x => { x.disabled = true; }); b.textContent = tt`Ищу вас`; $('.btns').insertAdjacentHTML('afterend', `<p class="mut small" role="status" style="margin-top:12px">${ASK}</p>`);
    if (await locate() === 'new') { sessionStorage.setItem('sapar.pickgo', how); location.reload(); return; } run();
  };
  const go = () => { const a = (HOME === 'bishkek' ? pool() : pool().sort((x, y) => x.km - y.km)).map(p => p.id); const top = ripe(a); why = Object.fromEntries(top); const f = top.slice(0, 5).map(x => x[0]), b = a.filter(x => !f.includes(x)); deck = [...f, ...b.slice(0, 4), ...mix(b.slice(4))].slice(0, 14); if (!deck.length) { say(tt`За один день отсюда ни до чего не доехать. Возьмите больше дней`, 4000); return; } likes = []; done = []; swipe(); }, luck = () => finish(lucky(), true);
  $('#go').onclick = from('go', go); $('#luck').onclick = from('luck', luck);
  const next = sessionStorage.getItem('sapar.pickgo'); if (next) { sessionStorage.removeItem('sapar.pickgo'); next === 'luck' ? luck() : go(); }
}
function swipe() {
  $('#pick').innerHTML = `<div class="top"><button type="button" class="ib" id="quit" aria-label="${tt`К началу`}">${icon('back')}</button><h1 id="cnt" role="status"></h1><button type="button" class="ib" id="undo" aria-label="${tt`Вернуть карточку`}">${icon('undo')}</button></div><div id="deck"></div><div class="vote"><button type="button" class="btn" id="no">${icon('x')}${tt`Мимо`}</button><button type="button" class="btn pri" id="yes">${icon('heart')}${tt`Хочу`}</button></div>`;
  $('#quit').onclick = start; $('#no').onclick = () => vote(false); $('#yes').onclick = () => vote(true); $('#undo').onclick = () => { const l = done.pop(); if (!l) return; deck.unshift(l[0]); likes = likes.filter(x => x !== l[0]); cards(); }; cards();
}
function cards() {
  $('#cnt').textContent = tt`Осталось ${deck.length}, выбрано ${likes.length}`; $('#undo').disabled = !done.length;
  $('#deck').innerHTML = deck.slice(0, 3).reverse().map(id => { const p = byId(id); return `<article data-id="${id}"><img src="img/${pic(id)}.webp" alt="" draggable="false" style="object-position:${GUIDE[id].where}"><em class="yes">${tt`Хочу`}</em><em class="no">${tt`Мимо`}</em><div>${why[id] ? `<b class="why">${why[id]}</b>` : ''}<h2>${p.name}</h2><p>${p.text}</p><small>${p.km < 1 ? `${p.cat}, ${p.dist}` : tt`${p.cat}, ${p.dist} ${lc(START.from)}`}</small></div></article>`; }).join('');
  const c = $('#deck article:last-child'); let x0 = null, dx = 0; if (!c) return;
  c.onpointerdown = e => { if (e.button) return; x0 = e.clientX; c.setPointerCapture(e.pointerId); c.style.transition = 'none'; };
  c.onpointermove = e => { if (x0 === null) return; dx = e.clientX - x0; c.style.transform = `translateX(${dx}px) rotate(${dx / 22}deg)`; $('.yes', c).style.opacity = Math.max(0, dx / 90); $('.no', c).style.opacity = Math.max(0, -dx / 90); };
  c.onpointerup = c.onpointercancel = () => { if (x0 === null) return; x0 = null; c.style.transition = ''; if (Math.abs(dx) > 90) vote(dx > 0); else { c.style.transform = ''; $$('em', c).forEach(m => m.style.opacity = 0); } dx = 0; };
}
// «Удивить меня»: два сезонных места и случайные, без долгих походов
function lucky() { const a = pool().map(p => p.id).filter(x => !HIKE[x]), t = mix(ripe(a).map(x => x[0])).slice(0, 2); return [...t, ...mix(a.filter(x => !t.includes(x)))].slice(0, 2 + n); }
let lock = false;
async function vote(ok) {
  if (lock || !deck.length) return; lock = true; const id = deck[0], c = $('#deck article:last-child'); done.push([id, ok]); if (ok) likes.push(id);
  $(ok ? '.yes' : '.no', c).style.opacity = 1; c.style.transform = `translateX(${ok ? 130 : -130}%) rotate(${ok ? 16 : -16}deg)`; await wait(CALM ? 0 : 260); deck.shift(); lock = false; if (!$('#deck')) return; deck.length ? cards() : finish(likes);
}
addEventListener('keydown', e => { if (!$('#deck')) return; if (e.key === 'ArrowRight') vote(true); if (e.key === 'ArrowLeft') vote(false); });
async function finish(ids, luck) {
  if (!ids.length) { $('#pick').innerHTML = `<div class="empty"><i class="sun-l" data-sun="sorry" style="width:150px;height:150px"></i><h2>${tt`Ничего не приглянулось`}</h2><p class="mut">${tt`Попробуйте ещё раз или доверьтесь мне.`}</p><button type="button" class="btn pri" id="re">${tt`Начать заново`}</button></div>`; suns(); $('#re').onclick = start; return; }
  $('#pick').innerHTML = `<div class="empty"><i class="sun-l" data-sun="think"></i><h2 role="status">${tt`Укладываю в ${days(n)}`}</h2></div>`; suns(); scrollTo(0, 0); await wait(CALM ? 50 : 900);
  const t = fit(ids, n), all = plan(best(ids, true), true); if (t) { t.ids = best(t.ids, true); t.p = full(t.ids); }
  if (!t) { const one = ids.map(id => ({ ids: [id], p: plan([id], true) })).sort((a, b) => a.p.days - b.p.days || a.p.min - b.p.min)[0]; $('#pick').innerHTML = `<div class="empty"><i class="sun-l" data-sun="sorry" style="width:150px;height:150px"></i><h2>${tt`За ${days(n)} не успеть`}</h2><p class="mut">${tt`Ближайшее из выбранного: ${nameOf(one.ids[0])}. На дорогу туда и обратно нужно ${days(one.p.days)}.`}</p><a class="btn pri" href="route.html#${pack(one.ids, false)}">${tt`Открыть маршрут`}</a><button type="button" class="btn" id="re">${tt`Выбрать заново`}</button></div>`; suns(); $('#re').onclick = start; return; }
  const out = ids.filter(x => !t.ids.includes(x));
  $('#pick').innerHTML = `<div class="hi"><i data-sun="ride"></i><div><h1>${luck ? tt`Поезжайте сюда` : tt`Готово, едем`}</h1><p class="mut">${tt`${days(t.p.days)}, ${kms(t.p.km)} км, за рулём около ${hours(t.p.min)}`}</p></div></div>
  <p class="mut small" style="padding:0 16px">${tt`Дни посчитаны вместе с дорогой домой.`}</p>
  <section style="padding-top:8px"><ol class="film">${t.p.stops.filter(s => byId(s.id)).map(s => `<li><a href="place.html#${s.id}"><img src="img/${pic(s.id)}.webp" alt="" style="object-position:${GUIDE[s.id].where}"><b>${nameOf(s.id)}</b><small>${tt`День ${s.day}${s.night ? tt`, ночёвка` : ''}`}</small></a></li>`).join('')}</ol>
  ${out.length ? `<p class="warn">${tt`Не поместилось: ${out.map(nameOf).join(', ')}. На все места нужно ${days(all.days)}.`}</p>` : ''}
  <div class="btns" style="margin-top:16px"><a class="btn pri" href="route.html#${pack(t.ids, false)}">${icon('route', 22)}${tt`Открыть маршрут`}</a><button type="button" class="btn" id="re">${icon(luck ? 'dice' : 'undo', 22)}${luck ? tt`Другую` : tt`Заново`}</button></div></section>`;
  suns(); $('#re').onclick = () => { if (!luck) return start(); finish(lucky(), true); };
}
$('#pick').addEventListener('click', e => { const b = e.target.closest('[data-n],[data-s]'); if (!b) return; if (b.dataset.n) n = +b.dataset.n; else when = b.dataset.s; set('pick', { ...get('pick', {}), n, when, summer: when === 'now' ? !isWinter() : when === 'summer' }); start(); if (b.dataset.s) $(`[data-s=${when}]`).focus({ preventScroll: true }); else $(`[data-n="${n}"]`).focus({ preventScroll: true }); });
start();

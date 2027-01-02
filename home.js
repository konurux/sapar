// Главная: короткий опрос и поездка под ответы. Карта и поиск живут в «Местах»
import { tt } from './i18n.js';
import { $, $$, CALM, icon, say, suns } from './ui.js';
import { get, set } from './store.js';
import { byId, days, kms, full, title, pack, draft, isWinter, nameOf, START } from './trip.js';
import { planHtml } from './plan-view.js';
import { waiting } from './party.js';
import { WHEN } from './season.js';
import './start.js';
import { src } from './winter.js';
import { notice } from './fresh.js';

const store = { get: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { } } };
if (store.get('sapar.seen')) $('#splash').remove(); else { $('#splash i').innerHTML = SAPAR.intro; const off = () => $('#splash').classList.add('off'); $('#splash').onclick = off; setTimeout(off, CALM ? 0 : 1300); store.set('sapar.seen', 1); }
$('#city span').textContent = START.name;

// Четыре вопроса, и поездка собрана под человека. Готовых дней здесь нет: план считает тот же планировщик, что у Акыла
const WHO = { one: { men: 1 }, two: { men: 2 }, kids: { men: 3, kids: true }, many: { men: 4 } };
const MOOD = [['mountain', 'alaarcha', tt`Горы`], ['lake', 'issykkul', tt`Озеро`], ['canyon', 'skazka', tt`Каньоны`], ['history', 'burana', tt`История`], ['town', 'bazaar', tt`Город и базары`], ['odd', 'chonkemin', tt`Где тихо`]];
const PEOPLE = [['one', tt`Один`, tt`Еду сам или сама`], ['two', tt`Вдвоём`, tt`С другом или с парой`], ['kids', tt`С детьми`, tt`Меньше часов за рулём`], ['many', tt`Компанией`, tt`Четверо и больше`]];
const RIDE = [[1, 'car', tt`На машине`, tt`Своя или прокат`], [0, 'walk', tt`Без машины`, tt`Автобусы и маршрутки`]];
const LAST = 4, a = { n: 0, want: [], who: '', car: null, when: 'now', ...get('pick', {}) }, keep = () => set('pick', { ...a, summer: a.when === 'now' ? !isWinter() : a.when === 'summer' });
const sure = i => [a.n, true, a.who, a.car !== null][i], ready = () => [0, 1, 2, 3].every(sure);
let step = 0, edit = false, shown = [], now = null; const engine = () => import('./planner.js');
const wants = () => a.want.flatMap(w => w === 'town' ? ['city', 'food'] : [w]);
const order = P => ({ days: a.n, want: wants(), ids: [], drop: [], not: [], ...WHO[a.who], car: !!a.car, ...P.seasonAt(a.when), ...((!a.want.length || a.want.includes('town')) && a.n !== 2 && a.n !== 3 ? { base: true } : {}) });
const top = (h, p = '') => `<div class="qt">${step ? `<button type="button" class="ib" data-back aria-label="${tt`Назад`}">${icon('back')}</button>` : ''}<h1 tabindex="-1">${h}</h1></div>${p ? `<p class="mut">${p}</p>` : ''}`;
const QUIZ = [
  () => `${top(tt`Сколько у вас дней?`, tt`Вместе с дорогой домой`)}<div class="nums6" role="group">${[1, 2, 3, 4, 5, 7].map(x => `<button type="button" data-n="${x}" aria-pressed="${x === a.n}"><b>${x}</b><span>${days(x).replace(/^\d+ /, '')}</span></button>`).join('')}</div>`,
  () => `${top(tt`Чего хочется?`, a.n < 2 ? tt`На день лучше что-то одно` : tt`Выберите одно или два`)}<div class="moods" role="group">${MOOD.map(([k, id, t]) => { const no = k === 'lake' && a.n < 2; return `<button type="button" data-mood="${k}" aria-pressed="${!no && a.want.includes(k)}"><img src="${src(id, 's/')}" alt=""><span><b>${t}</b>${no ? `<small>${tt`Нужно два дня`}</small>` : ''}</span><i>${icon('ok', 18)}</i></button>`; }).join('')}</div><button type="button" class="btn pri broad" data-next>${a.want.length ? tt`Дальше` : tt`Всего понемногу`}</button>`,
  () => `${top(tt`С кем едете?`)}<div class="picks" role="group">${PEOPLE.map(([k, t, s]) => `<button type="button" data-who="${k}" aria-pressed="${k === a.who}"><span><b>${t}</b><small>${s}</small></span>${icon('fwd', 20)}</button>`).join('')}</div>`,
  () => `${top(tt`На чём поедете?`)}<div class="picks" role="group">${RIDE.map(([v, i, t, s]) => `<button type="button" data-car="${v}" aria-pressed="${a.car !== null && !!v === a.car}">${icon(i, 30)}<span><b>${t}</b><small>${s}</small></span>${icon('fwd', 20)}</button>`).join('')}</div>`];
const KIND = { mountain: 'Горы', lake: 'Озёра', canyon: 'Каньоны', history: 'История' }, FACE = ['jetioguz', 'alaarcha', 'skazka', 'sonkul', 'arslanbob', 'burana', 'konorchek', 'ruhordo', 'issykata', 'chonkemin', 'manas'];
function result(r) {
  const l = r.plan.list, all = l.flatMap(d => d.ids), like = a.want.map(w => KIND[w]).filter(Boolean), good = [...FACE.filter(x => all.includes(x)), ...all], face = good.find(x => like.includes(byId(x).kind)) || good[0], n = l.length, one = r.trip || (l[0].map && n === 1 ? all : null);
  const name = r.trip ? (all.length < 3 ? all.map(nameOf).join(', ') : tt`${nameOf(face)}, ${nameOf(all.find(x => x !== face))} и ещё ${all.length - 2}`) : n === 1 ? l[0].t || title(all) : all.every(x => byId(x).city || byId(x).km < 150) ? tt`Вокруг Бишкека` : all.length < 3 ? all.map(nameOf).join(', ') : tt`${nameOf(all[0])} и ещё ${all.length - 1}`;
  const go = one ? [`route.html#${pack(one, false)}`, tt`Построить маршрут`] : l[0].map ? [`route.html#${pack(l[0].ids, false)}`, tt`Первый день на карте`] : [`place.html#${all[0]}`, tt`Как доехать`];
  const chip = (i, t) => `<button type="button" data-edit="${i}">${t}</button>`, mood = MOOD.filter(m => a.want.includes(m[0])).map(m => m[2]).join(', ') || tt`Всего понемногу`;
  return `${top(tt`Готово, едем`)}<div class="mine-q"><div class="answers" role="group" aria-label="${tt`Изменить ответы`}">${chip(0, days(a.n))}${chip(1, mood)}${chip(2, PEOPLE.find(p => p[0] === a.who)[1])}${chip(3, RIDE.find(x => !!x[0] === a.car)[2])}<select data-season aria-label="${tt`Когда едете`}">${WHEN.map(([k, t]) => `<option value="${k}"${k === a.when ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
  <a class="slide" href="${go[0]}"><img src="${src(face)}" alt=""><span class="txt"><b>${name}</b><span class="nums"><em>${days(n)}</em>${r.trip ? `<em>${tt`${kms(full(r.trip).km)} км`}</em>` : ''}<em>${tt`около ${r.plan.sum} сом с человека`}</em></span><i class="cta">${go[1]}${icon('fwd', 20)}</i></span></a>
  <button type="button" class="btn broad" data-more>${icon('dice', 22)}${tt`Другой вариант`}</button></div>
  <div class="days-q">${r.say.slice(1).map(s => `<p>${s}</p>`).join('')}${planHtml(r.plan, false)}${r.tail.map(s => `<p class="mut">${s}</p>`).join('')}</div>`;
}
const draw = (h, focus) => { $('#qbox').innerHTML = h; $('#quiz').className = `q${step}`; $('#quiz .dawn').dataset.step = step; if (focus) { const y = $('#quiz').getBoundingClientRect().top; if (y < 0) scrollTo({ top: 0, behavior: 'instant' }); $('#qbox h1').focus({ preventScroll: true }); } };
async function paint(focus) {
  if (step < LAST) { draw(QUIZ[step](), focus); return; }
  try { const P = await engine(); if (step !== LAST) return; if (!now) { now = P.suit(order(P)); shown = [now.plan.list.flatMap(d => d.ids).sort().join()]; } draw(result(now), focus); }
  catch { step = 3; draw(QUIZ[3](), focus); say(tt`Не получилось собрать поездку: проверьте интернет и нажмите ещё раз`, 4000); }
}
// Шаг живёт в истории браузера: жест «назад» возвращает к прошлому вопросу
function to(i) { step = i; history.pushState({ q: i, edit }, ''); paint(true); }
function done(i) { keep(); now = null; if (edit && ready()) { edit = false; to(LAST); } else to(i + 1); }
addEventListener('popstate', e => { step = e.state?.q || 0; edit = !!e.state?.edit; if (step === LAST && !ready()) step = 0; now = null; paint(true); });
$('#quiz').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.n) { a.n = +d.n; if (a.n < 2) a.want = a.want.filter(w => w !== 'lake').slice(0, 1); engine().catch(() => {}); done(0); }
  else if (d.mood === 'lake' && a.n < 2) { a.n = 2; a.want = ['lake']; keep(); await paint(); $('[data-mood=lake]')?.focus({ preventScroll: true }); say(tt`До озера далеко, поэтому поставил два дня`, 4000); }
  else if (d.mood) { a.want = a.want.includes(d.mood) ? a.want.filter(w => w !== d.mood) : [...a.want, d.mood].slice(a.n < 2 ? -1 : -2); $$('[data-mood]').forEach(x => x.setAttribute('aria-pressed', a.want.includes(x.dataset.mood))); $('[data-next]').textContent = a.want.length ? tt`Дальше` : tt`Всего понемногу`; }
  else if ('next' in d) done(1);
  else if (d.who) { a.who = d.who; done(2); }
  else if (d.car) { a.car = d.car === '1'; done(3); }
  else if (d.edit) { edit = true; to(+d.edit); }
  else if ('back' in d) { if (history.state?.q) history.back(); else { step = 0; paint(true); } }
  else if ('more' in d) { const P = await engine(), r = P.other(order(P), shown); if (r) { shown.push(r.key); now = r; draw(result(r)); } else if (shown.length > 1) { now = null; await paint(); } else say(tt`Под эти ответы вариант один. Измените дни или пожелания`, 3500); $('[data-more]')?.focus({ preventScroll: true }); }
});

$('#quiz').addEventListener('change', async e => { if (!e.target.matches('[data-season]')) return; a.when = e.target.value; keep(); now = null; await paint(); $('[data-season]')?.focus({ preventScroll: true }); });

// Вопрос Акылу прямо с главной: открываем чат, и он сразу отвечает. Пустое поле просто открывает чат
$('.akyl form').onsubmit = e => { e.preventDefault(); const f = $('.akyl input'), q = f.value.trim(); if (q) set('ask', { q }); f.value = ''; location.href = 'ask.html' + (q ? '#ask' : ''); };

// Поездка, которую человек уже собирает
function go() {
  const t = draft(); $('#go').hidden = !t.ids.length; if (!t.ids.length) return; const p = full(t.ids);
  $('#go').innerHTML = `<a class="trip on" href="route.html#${pack(t.ids, t.back)}"><span class="fan">${[t.ids[0], t.ids[1] || t.ids[0]].map(x => `<img src="${src(x, 's/')}" alt="">`).join('')}</span><span><small>${tt`Ваша поездка`}</small><b>${title(t.ids)}</b><small>${tt`${days(p.days)}, ${kms(p.km)} км`}</small></span>${icon('fwd', 18)}</a>`;
}
if (history.state?.q) { step = history.state.q; edit = !!history.state.edit; if (step === LAST && !ready()) step = 0; }
paint(); suns(); go(); addEventListener('pageshow', e => { if (e.persisted) go(); });
waiting();
// Короткое объявление хозяина из админки
const note = () => { $('#note').textContent = notice(); $('#note').hidden = !notice(); }; note(); addEventListener('fresh', note);

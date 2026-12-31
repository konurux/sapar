import { tt, VOICE } from './i18n.js';
import { answer, plain, SOS, NAME } from './brain.js';
import { alive, live } from './mind.js';
import { byId, nameOf, pack, days } from './trip.js';
import { $, icon, suns, wait, say, esc, CALM } from './ui.js';
import { GUIDE } from './guide.js';
import { get, set } from './store.js';
import { readyFor } from './rates.js';

// С чего начать: что умеет Акыл и готовый вопрос к каждому умению
const ASKS = [['route', tt`Собрать поездку`, tt`Я в Бишкеке на 3 дня, до 5000 сомов`], ['heart', tt`Выбрать место`, tt`Хочу в горы, но машины нет`], ['car', tt`Узнать дорогу`, tt`Как доехать до Каракола?`], ['eat', tt`Поесть и переночевать`, tt`Где недорого поесть в Бишкеке?`]], FIRST = ASKS.map(a => a[2]);
$('#asks').innerHTML = ASKS.map(([i, t, q]) => `<button type="button" data-q="${q}">${icon(i, 24)}<b>${t}</b><span>${q}</span></button>`).join('');
let log = get('chat', []), ctx = {}, busy = false, loud = false; const from = byId(location.hash.slice(1));
if (from) ctx.place = from.id; else ctx.place = log.at(-1)?.place; ctx.t = log.at(-1)?.t;

const card = id => { const p = byId(id); return `<a href="place.html#${id}"><img src="img/s/${id}.webp" alt=""><b>${p.name}</b><span>${p.cat}, ${p.dist}</span></a>`; };
const spot = id => `<a href="place.html#${id}">${nameOf(id)}</a>`;
// План складной: сверху видно всю поездку и сумму, подробности дня по нажатию
const planHtml = p => `<section class="plan"><header><h2>${tt`План на ${days(p.list.length)}`}</h2><p>${tt`Примерно ${p.sum} сомов на человека`}</p></header>${p.list.map((d, i) => `<details><summary>${d.ids.length ? `<img src="img/s/${d.ids[0]}.webp" alt="">` : `<i>${icon('bed', 24)}</i>`}<span><small>${tt`День ${i + 1}`}</small><b>${d.t || d.ids.map(nameOf).slice(0, 2).join(', ')}${!d.t && d.ids.length > 2 ? ` ${tt`и ещё ${d.ids.length - 2}`}` : ''}</b></span>${icon('dn', 22)}</summary><div>${d.ids.length ? `<p class="spots">${d.ids.map(spot).join(', ')}</p>` : ''}<p>${d.note[0].toUpperCase() + d.note.slice(1)}.</p>${d.go ? `<p>${d.go}</p>` : ''}${d.eat ? `<p>${tt`Поесть`}: ${d.eat}.</p>` : ''}${d.sleep ? `<p>${tt`Ночь`}: ${d.sleep}.</p>` : ''}${d.map ? `<a class="btn" href="route.html#${pack(d.ids, false)}">${icon('map', 20)}${tt`День на карте`}</a>` : ''}</div></details>`).join('')}
  <details class="sums"><summary><i>${icon('money', 24)}</i><span><b>${tt`Из чего цена`}</b></span>${icon('dn', 22)}</summary><dl class="bill">${p.rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v === '?' ? tt`не знаю` : tt`${v} сомов`}</dd></div>`).join('')}</dl></details></section>`;
const html = m => m.me ? `${m.pic ? `<img class="mine" src="${m.pic.src}" width="${m.pic.w}" height="${m.pic.h}" alt="${tt`Ваше фото`}">` : ''}<p class="me">${esc(m.me)}</p>` : `<div class="bot"><p class="by"><i data-sun="${m.mood || 'small'}"></i>${tt`Акыл`}</p><div class="bub">${m.say.map(s => `<p>${esc(s)}</p>`).join('')}${m.plan ? planHtml(m.plan) : ''}${(m.tail || []).map(s => `<p>${esc(s)}</p>`).join('')}${m.calls ? `<div class="btns">${m.calls.map(n => `<a class="btn pri" href="tel:${n}">${tt`Позвонить ${n}`}</a>`).join('')}</div>` : ''}${m.cards?.length ? `<div class="duo">${m.cards.map(card).join('')}</div>` : ''}${m.trip ? `<div class="btns"><a class="btn pri" href="route.html#${pack(m.trip, false)}">${icon('route', 20)}${tt`Открыть маршрут`}</a></div>` : ''}${m.link ? `<div class="btns"><a class="btn pri" href="${m.link[1]}">${m.link[0]}</a></div>` : ''}${m.credit ? `<p class="mut small">${m.credit}</p>` : ''}</div></div>`;
// Приветствие и разговор это два разных вида страницы
const view = on => { $('#hello').hidden = on; $('#bar').hidden = !on; document.body.classList.toggle('talking', on); };
function chips(list) { $('#sugg').innerHTML = (list || []).map(t => `<button type="button">${t}</button>`).join(''); $('#sugg').scrollLeft = 0; $('#sugg').hidden = !list?.length; }
function add(m) { view(true); $('#talk').insertAdjacentHTML('beforeend', html(m)); suns($('#talk')); }
// Длинный ответ показываем с начала, короткий целиком внизу
const land = (m, soft) => { const el = $('#talk').lastElementChild; m.plan || el.offsetHeight > innerHeight * .55 ? el.scrollIntoView({ block: 'start', behavior: 'instant' }) : soft ? down() : scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }); };
const down = () => scrollTo({ top: document.body.scrollHeight, behavior: CALM ? 'auto' : 'smooth' });

async function ask(q) {
  q = q.trim().slice(0, 300); if (!q || busy) return; busy = true; $('#t').value = ''; typed(); chips(); add({ me: q }); log.push({ me: q });
  $('#talk').insertAdjacentHTML('beforeend', `<div class="think"><i data-sun="think"></i><span>${tt`Акыл думает`}<em></em><em></em><em></em></span></div>`); suns($('#talk')); down();
  await readyFor(plain(q)); let a; if (alive() && !SOS.test(plain(q)) && !NAME.test(plain(q))) try { a = await live(q, log.slice(0, -1), ctx); } catch { /* ответит обычный Акыл */ }
  if (!a) try { [a] = await Promise.all([answer(q, ctx), wait(CALM ? 0 : 700)]); } catch { a = { say: [tt`Не получилось узнать: похоже, нет интернета. Про места и дороги могу ответить и без него.`], mood: 'sorry', chips: FIRST.slice(0, 2) }; }
  $('.think').remove(); ctx.place = a.place || ctx.place; if (a.t) ctx.t = a.t; const m = { say: a.say, plan: a.plan, tail: a.tail, t: ctx.t, cards: a.cards, trip: a.trip, mood: a.mood, credit: a.credit, calls: a.calls, link: a.link, chips: a.chips, place: ctx.place }; log.push(m); log = log.slice(-40); set('chat', log); add(m); chips(m.chips || [tt`Куда съездить на один день?`, tt`Погода на Иссык-Куле`]); land(m, true); busy = false;
  if (loud && window.speechSynthesis) { loud = false; const u = new SpeechSynthesisUtterance([...a.say, ...(a.tail || [])].join(' ')); u.lang = VOICE; speechSynthesis.cancel(); speechSynthesis.speak(u); }
}
/* Фото в чате: место узнаёт само устройство, снимок в сеть не уходит. Дальше можно спрашивать «а когда туда ехать?» */
const MORE = [tt`Как туда добраться?`, tt`Когда туда ехать?`, tt`Что рядом?`];
function shown(pic, { id, list, how }) {
  const p = id && byId(id), names = list.map(nameOf);
  const m = p ? { say: [how === 'at' ? tt`По координатам в снимке это ${p.name}.` : tt`Похоже, это ${p.name}.`, GUIDE[id].story[0]], cards: [id], chips: MORE, mood: 'happy' }
    : names.length ? { say: [tt`Точно не скажу, но похоже на одно из этих мест. Если нет, напишите, где вы снимали.`], cards: list, chips: names }
      : { say: [how === 'far' ? tt`Снимок сделан далеко от мест гида.` : tt`Не узнал это место. Где вы снимали? Назовите город, озеро или дорогу, и я подскажу, что там рядом.`], mood: 'sorry', chips: [] };
  if (id) ctx.place = id; m.place = ctx.place; log.push({ me: tt`Что это за место?`, pic }, m); log = log.slice(-40); set('chat', log); return m;
}
$('#pic').onclick = () => $('#picfile').click();
$('#picfile').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f || busy) return; busy = true; let m, note;
  try {
    const R = await import('./recog.js'), at = await R.gps(f); let c; try { c = R.toCanvas(await createImageBitmap(f, { imageOrientation: 'from-image' }), 1024); } catch { say(tt`Этот файл не открылся. Попробуйте JPG или PNG`, 4000); return; }
    const pic = R.small(c); chips(); add({ me: tt`Что это за место?`, pic });
    $('#talk').insertAdjacentHTML('beforeend', `<div class="think"><i data-sun="think"></i><span></span></div>`); note = $('.think span'); note.textContent = tt`Смотрю на снимок`; suns($('#talk')); down();
    try { const r = await R.whatIs(c, at, 0, v => { if (v >= 1) set('model', true); note.textContent = v < 1 ? tt`Загружаю модель, ${Math.round(v * 100)}%` : tt`Смотрю на снимок`; }); if (r.id) R.keep(c, r.id); m = shown(pic, r); }
    catch (x) { console.error('Распознавание:', x); m = { say: [tt`Модель не загрузилась. Проверьте интернет и попробуйте ещё раз.`], mood: 'sorry', chips: [] }; }
    $('.think').remove(); add(m); chips(m.chips); land(m, true);
  } finally { busy = false; }
};
$('#sugg').onclick = e => { const b = e.target.closest('button'); if (b) ask(b.textContent); };
$('#asks').onclick = e => { const b = e.target.closest('button'); if (b) b.dataset.back ? again() : ask(b.dataset.q); };
$('#say-it').onsubmit = e => { e.preventDefault(); ask($('#t').value); };
// Новый разговор можно отменить: прошлый лежит рядом, пока не задан новый вопрос
let old; function fresh() { if (busy) return; old = log; log = []; set('chat', log); ctx = {}; $('#talk').innerHTML = ''; view(false); chips(); $('#asks [data-back]')?.remove(); if (old.length) $('#asks').insertAdjacentHTML('beforeend', `<button type="button" data-back="1">${icon('undo', 20)}${tt`Вернуть прошлый разговор`}</button>`); scrollTo(0, 0); $('#asks button').focus({ preventScroll: true }); }
function again() { log = old; set('chat', log); ctx = { place: log.at(-1)?.place, t: log.at(-1)?.t }; $('#asks [data-back]').remove(); past(); }
function past() { log.forEach(add); chips(log.at(-1).chips || FIRST.slice(0, 2)); land(log.at(-1), false); }
$('#new').onclick = fresh;
// Пустое поле: микрофон. Начали писать: кнопка отправки
const Rec = window.SpeechRecognition || window.webkitSpeechRecognition, typed = () => { const on = !Rec || !!$('#t').value.trim(); $('.send').hidden = !on; $('#mic').hidden = on; };
$('#t').oninput = typed; typed(); try { localStorage.setItem('sapar.akyl', 1); } catch { }

const sent = location.hash === '#photo' && get('ask', null);
if (sent) { set('ask', null); history.replaceState(null, '', 'ask.html'); shown(sent.img, sent); past(); }
else if (from) { add({ say: [tt`${from.name}. Что рассказать?`], cards: [from.id] }); chips([tt`Как туда добраться?`, tt`Когда туда ехать?`, tt`Что туда взять?`, tt`Какая там погода?`, tt`Что рядом?`]); }
else if (log.length) past();
if (alive()) $('#hello').insertAdjacentHTML('beforeend', `<p class="mut small">${tt`Отвечает языковая модель. Личные данные не пишите.`}</p>`);

// Голос: распознаёт сам браузер
let rec;
$('#mic').onclick = () => {
  window.speechSynthesis?.cancel(); rec = new Rec(); rec.lang = VOICE; rec.interimResults = true; let text = '', bad = '';
  $('#heard').textContent = ''; $('#ear').hidden = false; $('#stop').focus();
  rec.onresult = e => { text = [...e.results].map(r => r[0].transcript).join(' '); $('#heard').textContent = text; };
  rec.onerror = e => { bad = e.error; };
  rec.onend = () => { $('#ear').hidden = true; $('#mic').focus(); if (text) { loud = true; ask(text); } else if (/not-allowed|service/.test(bad)) say(tt`Разрешите микрофон в настройках браузера`, 4000); else if (bad === 'network') say(tt`Для голоса нужен интернет`, 4000); else say(tt`Ничего не услышал, попробуйте ещё раз`); };
  try { rec.start(); } catch { $('#ear').hidden = true; }
};
$('#stop').onclick = () => rec?.stop(); addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#ear').hidden) rec?.abort(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });

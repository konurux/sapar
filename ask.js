import { tt, VOICE } from './i18n.js';
import { answer } from './brain.js';
import { byId, pack } from './trip.js';
import { $, icon, suns, wait, say, esc, CALM } from './ui.js';
import { get, set } from './store.js';

const FIRST = [tt`Куда съездить на один день?`, tt`Что посмотреть вокруг Иссык-Куля?`, tt`Когда открыт перевал на Сон-Куль?`, tt`Как вести себя в гостях в юрте?`];
let log = get('chat', []), ctx = {}, busy = false, loud = false; const from = byId(location.hash.slice(1));
if (from) ctx.place = from.id; else ctx.place = log.at(-1)?.place;

const card = id => { const p = byId(id); return `<a href="place.html#${id}"><img src="img/s/${id}.webp" alt=""><b>${p.name}</b><span>${p.cat}, ${p.dist}</span></a>`; };
const html = m => m.me ? `<p class="me">${esc(m.me)}</p>` : `<div class="bot">${m.mood ? `<i class="sun-m" data-sun="${m.mood}" style="display:block"></i>` : ''}${m.say.map(s => `<p>${esc(s)}</p>`).join('')}${m.calls ? `<div class="btns">${m.calls.map(n => `<a class="btn pri" href="tel:${n}">${tt`Позвонить ${n}`}</a>`).join('')}</div>` : ''}${m.cards?.length ? `<div class="duo">${m.cards.map(card).join('')}</div>` : ''}${m.trip ? `<div class="btns"><a class="btn pri" href="route.html#${pack(m.trip, false)}">${icon('route', 20)}${tt`Открыть маршрут`}</a></div>` : ''}${m.link ? `<div class="btns"><a class="btn pri" href="${m.link[1]}">${m.link[0]}</a></div>` : ''}${m.credit ? `<p class="mut small">${m.credit}</p>` : ''}</div>`;
function chips(list, first) { $('#sugg').className = 'sugg' + (first ? ' first' : ''); $('#sugg').innerHTML = (list || []).map(t => `<button type="button">${t}</button>`).join(''); $('#sugg').hidden = !list?.length; }
function add(m) { $('#hello').hidden = true; $('#talk').insertAdjacentHTML('beforeend', html(m)); suns($('#talk')); }
const down = () => scrollTo({ top: document.body.scrollHeight, behavior: CALM ? 'auto' : 'smooth' });

async function ask(q) {
  q = q.trim().slice(0, 300); if (!q || busy) return; busy = true; $('#t').value = ''; chips(); add({ me: q }); log.push({ me: q });
  $('#talk').insertAdjacentHTML('beforeend', `<div class="think"><i data-sun="think"></i><span>${tt`Думаю`}</span></div>`); suns($('#talk')); down();
  let a; try { [a] = await Promise.all([answer(q, ctx), wait(CALM ? 0 : 700)]); } catch { a = { say: [tt`Не получилось узнать: похоже, нет интернета. Про места и дороги могу ответить и без него.`], mood: 'sorry', chips: FIRST.slice(0, 2) }; }
  $('.think').remove(); ctx.place = a.place || ctx.place; const m = { say: a.say, cards: a.cards, trip: a.trip, mood: a.mood, credit: a.credit, calls: a.calls, link: a.link, chips: a.chips, place: ctx.place }; log.push(m); log = log.slice(-40); set('chat', log); add(m); chips(m.chips || [tt`Куда съездить на один день?`, tt`Погода на Иссык-Куле`]); down(); busy = false;
  if (loud && window.speechSynthesis) { loud = false; const u = new SpeechSynthesisUtterance(a.say.join(' ')); u.lang = VOICE; speechSynthesis.cancel(); speechSynthesis.speak(u); }
}
$('#sugg').onclick = e => { const b = e.target.closest('button'); if (b) b.dataset.new ? fresh() : ask(b.textContent); };
$('#say-it').onsubmit = e => { e.preventDefault(); ask($('#t').value); };
function fresh() { log = []; set('chat', log); ctx = {}; $('#talk').innerHTML = ''; $('#hello').hidden = false; chips(FIRST, true); scrollTo(0, 0); }

if (from) { $('#hello').hidden = true; add({ say: [tt`${from.name}. Что рассказать?`], cards: [from.id] }); chips([tt`Как туда добраться?`, tt`Когда туда ехать?`, tt`Что туда взять?`, tt`Какая там погода?`, tt`Что рядом?`]); }
else if (log.length) { log.forEach(add); chips([...(log.at(-1).chips || FIRST.slice(0, 2))]); $('#sugg').insertAdjacentHTML('beforeend', `<button type="button" data-new="1">${tt`Начать заново`}</button>`); requestAnimationFrame(() => scrollTo(0, document.body.scrollHeight)); }
else chips(FIRST, true);

// Голос: распознаёт сам браузер
const Rec = window.SpeechRecognition || window.webkitSpeechRecognition; let rec;
if (!Rec) $('#mic').hidden = true;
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

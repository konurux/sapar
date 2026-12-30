import { tt } from './i18n.js';
import { PLACES } from './places.js';
import { byId, places, kms, plural, best, pack } from './trip.js';
import { GUIDE } from './guide.js';
import { QUESTS, AWARDS, facts, has, rug, patchSvg, medal } from './quests.js';
import { road } from './roads.js';
import { $, $$, icon, say, suns, CALM } from './ui.js';
import { get, set } from './store.js';
import { sunTimes, hm } from './sun.js';
import { SHORES, LEVELS, LAKE_ALL, lake, lakeSvg, lakeName, hitLake, byLake, nextShore } from './lake.js';
import { way, lakeMap, roundText } from './way.js';
import { STAMP, INK, stampSvg, stamps, putStamp, onSpot, blurry, dateOf, between, where, rank, nextRank, TASKS } from './stamps.js';

const ink = id => INK[document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'][STAMP[id][2]], tilt = i => [-7, 5, -3, 8, -5, 4, -8, 3, 6, -4][i % 10];
const TABS = [['quests', tt`Квесты`], ['stamps', tt`Штампы`], ['awards', tt`Ачивки`]], view = () => { const h = location.hash.slice(1); return h === 'game' ? h : TABS.find(t => t[0] === h)?.[0] || 'quests'; };
let open = '', sewn = [];
const VIEW = {
  quests(s, f) {
    const w = way(), list = [...QUESTS].sort((a, b) => f.q[a.id].every(Boolean) - f.q[b.id].every(Boolean));
    return `<section class="carpet"><div>${rug(f, CALM ? [] : sewn)}</div><div><h2>${f.quests === QUESTS.length ? tt`Ваш шырдак готов` : tt`Соберите свой шырдак`}</h2><p class="mut">${f.quests === QUESTS.length ? tt`Все девять узоров на месте.` : f.quests ? tt`Готово узоров: ${f.quests} из ${QUESTS.length}. Каждый квест добавляет один.` : tt`За каждый квест на ковре появляется новый узор.`}</p></div></section>
    <section><a id="ring" href="round.html">${lakeMap(w)}<span><b>${tt`Вокруг Иссык-Куля`}</b><span>${roundText(w)}</span></span></a></section>
    <section class="quests">${list.map(q => { const d = f.q[q.id], n = d.filter(Boolean).length, left = q.steps.filter((x, i) => x[0] === 's' && !d[i]).map(x => x[1]);
      return `<details id="q-${q.id}" ${open === q.id ? 'open' : ''}><summary><i class="patch">${patchSvg(q, f)}</i><span><b>${q.name}</b><span>${n === d.length ? tt`Пройден` : tt`${n} из ${d.length}`}</span></span>${icon('dn', 20)}</summary><p class="mut">${q.text}</p><ul>${q.steps.map((x, i) => `<li>${step(x, d[i], f, s)}</li>`).join('')}</ul>${left.length ? `<a class="btn" href="route.html#${pack(best(left), false)}">${icon('route', 22)}${left.length > 1 ? tt`Маршрут по этим местам` : tt`Построить маршрут`}</a>` : ''}</details>`; }).join('')}</section>`;
  },
  stamps: (s, f, fresh) => `<section><button type="button" id="lake" data-st="issykkul" class="lv-${lake().level.key}">${lakeSvg()}<span><b>${tt`Главный штамп`}</b><span>${lakeText()}</span></span></button><p class="mut">${tt`${f.stamps} из ${PLACES.length}. Штамп можно получить только на самом месте: приезжайте и нажмите «Я на месте».`}</p><div id="grid">${PLACES.filter(p => p.id !== 'issykkul').map((p, i) => `<button type="button" data-st="${p.id}" class="${s[p.id] ? 'got' : ''} ${fresh === p.id && !CALM ? 'hit' : ''}" style="--t:${tilt(i)}deg" aria-label="${p.name}: ${s[p.id] ? (`${tt`штамп от`} `) + dateOf(s[p.id].t) : tt`штампа нет`}">${stampSvg(p.id, s[p.id], s[p.id] ? ink(p.id) : 'var(--mut)')}</button>`).join('')}</div></section>`,
  awards(s, f) {
    const on = AWARDS.filter(a => has(a, f)), HOME = ['talk', 'guess', 'own', 'far'], LAKE = ['fish', 'north', 'loop', 'bag', 'find', 'shore', 'keeper'], HARD = ['high', 'tasks', 'rug'], coin = a => { const ok = on.includes(a), v = Math.min(f[a.key], a.max); return `<button type="button" data-aw="${a.id}" class="${ok ? 'got' : ''}">${medal(a, ok)}<b>${a.name}</b><small>${ok ? tt`Получена` : a.max > 1 ? tt`${v} из ${a.max}${a.unit ? ' ' + a.unit : ''}` : tt`Ещё нет`}</small></button>`; };
    return `<section><p class="mut count">${tt`Открыто ${on.length} из ${AWARDS.length}`}</p>${[[tt`Можно из дома`, a => HOME.includes(a.id)], [tt`Вокруг Иссык-Куля`, a => LAKE.includes(a.id)], [tt`В дороге`, a => !HOME.includes(a.id) && !LAKE.includes(a.id) && !HARD.includes(a.id)], [tt`Для упорных`, a => HARD.includes(a.id)]].map(([t, ok]) => `<h2>${t}</h2><div class="medals">${AWARDS.filter(ok).map(coin).join('')}</div>`).join('')}</section>`;
  }
};
const lakeText = () => { const l = lake(); return l.full ? l.level.name : l.n ? tt`${l.level.n ? l.level.name + '. ' : ''}До ${l.next.to} ещё ${l.next.n - l.n}` : tt`Самый ценный в паспорте. Его собирают вокруг всего озера`; };
const tick = on => `<i class="tick${on ? ' on' : ''}">${on ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 12.500l4 4 8-9"/></svg>' : ''}</i>`, state = on => `<span class="hidden">${on ? tt`сделано` : tt`не сделано`}</span>`;
function step(x, on, f, s) {
  if (x[0] === 't') { const [, a, b] = TASKS.find(t => t[0] === x[1]), byStamp = on && !get('tasks', {})[x[1]]; return `<label>${tick(on)}<span><b>${a}</b><span>${b}</span></span><input type="checkbox" value="${x[1]}" ${on ? 'checked' : ''} ${byStamp ? 'disabled' : ''}></label>`; }
  if (x[1] === 'issykkul') return `<button type="button" data-st="issykkul">${tick(on)}<span><b>${byId(x[1]).name}</b><span>${tt`Главный штамп: ${f.lake} из ${LAKE_ALL}`}</span></span>${state(on)}${icon('fwd', 18)}</button>`;
  if (x[0] === 's') { const p = byId(x[1]); return `<button type="button" data-st="${p.id}">${tick(on)}<span><b>${p.name}</b><span>${on ? tt`Штамп от ${dateOf(s[p.id].t)}` : tt`Получите штамп, ${p.dist}${GUIDE[p.id].summer ? tt`, только летом` : ''}`}</span></span>${state(on)}${icon('fwd', 18)}</button>`; }
  return `<a href="${x[4]}">${tick(on)}<span><b>${x[3]}</b><span>${on ? tt`Сделано` : x[2] > 1 ? tt`${Math.min(f[x[1]], x[2])} из ${x[2]}` : tt`Ещё не сделано`}</span></span>${icon('fwd', 18)}</a>`;
}
function draw(fresh) {
  const v = view(); if (v === 'game') return game(); const s = stamps(), f = facts(), n = f.stamps, nx = nextRank(n), y = scrollY;
  $('#pass').dataset.v = v; $('#pass').innerHTML = `<div class="lead"><i class="sun-m" data-sun="${n || f.quests ? 'happy' : 'idle'}"></i><h1>${rank(n)}</h1><p class="pill">${nx ? tt`До звания «${nx[1]}» ещё ${nx[0] - n} ${plural(nx[0] - n, tt`штамп`, tt`штампа`, tt`штампов`)}` : tt`Вы были везде!`}</p>
  <div class="dots"><button type="button" id="here">${icon('loc', 26)}<span>${tt`Я на месте`}</span></button><a href="#game">${icon('img', 26)}<span>${tt`Угадай место`}</span></a><button type="button" id="card" ${n ? '' : 'disabled'}>${icon('share', 26)}<span>${tt`Открытка`}</span></button></div></div>
  <nav class="tabs" aria-label="${tt`Паспорт`}">${TABS.map(([k, t]) => `<a href="#${k}" ${k === v ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav><div class="leaf">${VIEW[v](s, f, fresh)}</div>`;
  sewn = []; suns(); $('#here').onclick = here; $('#card').onclick = card; $$('.quests details').forEach(d => d.ontoggle = () => { const id = d.id.slice(2); if (d.open) { open = id; $$('.quests details[open]').forEach(o => { if (o !== d) o.open = false; }); } else if (open === id) open = ''; }); scrollTo(0, y);
}
function go() { // #q=lake открывает нужный квест
  const q = location.hash.match(/^#q=(\w+)/)?.[1]; const toLake = location.hash === '#lake'; if (toLake) history.replaceState(history.state, '', '#stamps'); if (q) { open = q; history.replaceState(history.state, '', '#quests'); } draw(); if (q) $('#q-' + q)?.scrollIntoView({ block: 'center' }); if (toLake) showLake();
}
addEventListener('hashchange', go); addEventListener('won', e => { sewn = e.detail.filter(x => x.q).map(x => x.q.id); if (view() !== 'game' && !$('#sheet').open) draw(); });
addEventListener('pageshow', e => { if (e.persisted && view() !== 'game') draw(); });

// Угадай место: 10 фото, у каждого 4 ответа, похожие места в первую очередь
const mixed = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function game() {
  const deck = mixed(PLACES).slice(0, 10); let i = 0, right = 0; scrollTo(0, 0);
  const show = () => {
    const p = deck[i], rest = mixed(PLACES.filter(x => x !== p)), opts = mixed([p, ...[...rest.filter(x => x.kind === p.kind), ...rest.filter(x => x.kind !== p.kind)].slice(0, 3)]);
    $('#pass').innerHTML = `<div class="top"><a class="ib" href="#q=prep" aria-label="${tt`Закрыть игру`}">${icon('back')}</a><h1>${tt`Что это за место?`}</h1><span class="mut" style="padding:0 10px">${tt`${i + 1} из ${deck.length}`}</span></div><div class="ask"><img src="img/${p.id}.webp" alt="${tt`Фото места, которое нужно угадать`}" style="object-position:${GUIDE[p.id].where}"><div class="opts">${opts.map(o => `<button type="button" data-o="${o.id}">${o.name}</button>`).join('')}</div><div id="res" role="status"></div></div>`;
    if (deck[i + 1]) new Image().src = `img/${deck[i + 1].id}.webp`;
    $('.opts').onclick = e => { const b = e.target.closest('[data-o]'); if (!b) return; const ok = b.dataset.o === p.id; right += ok; navigator.vibrate?.(ok ? 12 : [30, 40, 30]); $$('.opts button').forEach(x => { x.disabled = true; if (x.dataset.o === p.id) x.classList.add('yes'); }); if (!ok) b.classList.add('no');
      $('#res').innerHTML = `<div class="who"><i class="sun-m" data-sun="${ok ? 'happy' : 'sorry'}"></i><p><b>${ok ? tt`Верно!` : tt`Это ${p.name}`}</b><br>${p.text}</p></div><button type="button" class="btn pri" id="next">${i + 1 < deck.length ? tt`Дальше` : tt`Узнать результат`}</button><p class="mut small">${tt`Фото: ${GUIDE[p.id].by}, Wikimedia Commons`}</p>`; suns($('#res')); $('#next').onclick = () => ++i < deck.length ? show() : end(); $('#next').focus({ preventScroll: true }); $('#next').scrollIntoView({ block: 'nearest' }); };
  };
  const end = () => {
    if (right > get('game', 0)) set('game', right); const text = right === 10 ? tt`Вы знаете страну не хуже меня.` : right >= 8 ? tt`Шаг квеста «Сборы в дорогу» выполнен.` : tt`Для квеста нужно 8. Полистайте места и попробуйте ещё раз.`;
    $('#pass').innerHTML = `<div class="empty"><i class="sun-l" data-sun="${right >= 8 ? 'happy' : 'idle'}"></i><h1>${tt`${right} из ${deck.length}`}</h1><p class="mut" style="max-width:320px">${text}</p><div class="go"><button type="button" class="btn pri" id="again">${tt`Сыграть ещё раз`}</button><a class="btn" href="#q=prep">${tt`Вернуться к квестам`}</a></div></div>`; suns(); $('#again').onclick = game; scrollTo(0, 0);
  };
  show();
}
$('#pass').addEventListener('click', e => {
  const b = e.target.closest('[data-aw]'), g = e.target.closest('[data-q]'); if (g) { const d = $('#q-' + g.dataset.q); d.open = true; d.scrollIntoView({ block: 'center', behavior: CALM ? 'auto' : 'smooth' }); }
  if (!b) return; const a = AWARDS.find(x => x.id === b.dataset.aw), f = facts(), ok = has(a, f), v = Math.min(f[a.key], a.max), d = $('#sheet'), t = get('won', {})[a.id];
  d.innerHTML = `<form method="dialog" class="award">${medal(a, ok)}<h2>${a.name}</h2><p class="mut">${a.how}</p>${ok ? `<p>${tt`Получена${t ? ' ' + dateOf(t) : ''}`}</p>` : a.max > 1 ? `<progress max="${a.max}" value="${v}" aria-label="${tt`Сделано`}"></progress><p>${tt`${v} из ${a.max}${a.unit ? ' ' + a.unit : ''}`}</p>` : ''}<button class="btn">${tt`Закрыть`}</button></form>`; d.onclose = null; d.onclick = x => { if (x.target === d) d.close(); }; d.showModal();
});
// Экран главного штампа. fresh: что засчитали только что
function showLake(fresh = []) {
  const l = lake(), d = $('#sheet'), S = sunTimes([77.0665, 42.6417]), up = fresh.length && l.level.n > l.n - fresh.length, row = (id, name, text) => `<li class="${fresh.includes(id) ? 'new' : ''}">${tick(l.got[id])}<span><b>${name}</b><span>${l.got[id] ? tt`Отмечено ${dateOf(l.got[id])}` : text}</span></span>${state(l.got[id])}</li>`;
  d.innerHTML = `<form method="dialog" class="lake lv-${l.level.key}"><button class="ib shut" aria-label="${tt`Закрыть`}">${icon('x')}</button>${lakeSvg('', CALM ? 0 : fresh.length)}<h2 tabindex="-1" autofocus>${up ? tt`Новый уровень!` : fresh.length ? tt`Есть! ${fresh.map(lakeName).join(', ')}` : tt`Главный штамп`}</h2><p class="mut">${l.full ? tt`${l.level.name}. Вы обошли всё озеро.` : l.n ? lakeText() : tt`Каждое задание зажигает четыре луча. Штамп попадёт в паспорт, когда загорятся все сорок.`}</p>
  <ol class="lv">${LEVELS.slice(1).map(v => `<li class="${l.n >= v.n ? 'on' : ''}"><i style="background:linear-gradient(135deg,${v.disc})"></i><b>${v.n}</b></li>`).join('')}</ol>
  <ul>${SHORES.map(s => row(s.id, s.name, s.side)).join('')}${row('dawn', tt`Рассвет у озера`, tt`Отметьтесь не позже чем через 40 минут после восхода или за 40 минут до него. Сегодня в ${hm(S.rise)}`)}${row('dusk', tt`Закат у озера`, tt`Отметьтесь за 40 минут до заката или не позже чем через 40 минут после. Сегодня в ${hm(S.set)}`)}</ul>
  <div class="btns">${l.full ? `<button type="button" class="btn pri" id="lcard">${icon('share', 22)}${tt`Открытка`}</button>` : `<button type="button" class="btn pri" id="lhere">${icon('loc', 22)}${tt`Я на месте`}</button><a class="btn" href="route.html#burana,issykkul,karakol,jetioguz,barskoon,skazka">${icon('route', 22)}${tt`Маршрут`}</a>`}</div></form>`;
  d.onclose = null; d.onclick = x => { if (x.target === d) d.close(); }; if (!d.open) d.showModal(); d.scrollTop = 0; requestAnimationFrame(() => { d.scrollTop = 0; }); if (up) navigator.vibrate?.([20, 60, 20, 60, 60]);
  const h = $('#lhere'), c = $('#lcard'); if (h) h.onclick = () => { d.close(); here(); }; if (c) c.onclick = () => { d.close(); card(); };
}
async function here() {
  const b = $('#here'); b.disabled = true; b.lastChild.textContent = tt`Ищу вас`;
  try {
    const c = await where({ maximumAge: 0 }), at = [c.longitude, c.latitude], l = PLACES.map(p => [p, between(at, p.at)]).sort((a, b) => a[1] - b[1]), [p, d] = l[0], ok = l.map(x => x[0]).filter(q => onSpot(q.id, at)), shore = hitLake(at, c.accuracy);
    if (!ok.length && shore.length) { draw(); return showLake(shore); }
    if (!ok.length && byLake(at) && !lake().full) { draw(); const x = nextShore(at); return say(c.accuracy > 1000 ? tt`Сигнал слишком неточный. Выйдите под открытое небо и попробуйте ещё раз` : x ? tt`Здесь у озера уже отмечено. Дальше ${x[0].name}, по прямой ${kms(x[1])} км` : tt`Все берега отмечены. Остались рассвет и закат у воды`, 5000); }
    if (!ok.length) { draw(); return say(tt`Ближе всего ${p.name}, по прямой ${kms(d)} км`, 4500); }
    const old = stamps(), fresh = ok.filter(q => putStamp(q.id, at, c.accuracy)), wait = ok.filter(q => !old[q.id] && blurry(q.id, c.accuracy)); draw(fresh[0]?.id);
    say(fresh.length ? tt`Штамп: ${fresh.map(q => q.name).join(', ')}` : wait.length ? tt`Сигнал слишком неточный. Выйдите под открытое небо и попробуйте ещё раз` : tt`${ok[0].name}: штамп уже стоит`, 4500); if (shore.length) showLake(shore);
  } catch (e) { draw(); say(e.code === 1 ? tt`Без геолокации штамп не поставить. Разрешите её в настройках браузера` : tt`Нет сигнала. Выйдите под открытое небо и попробуйте ещё раз`, 5000); }
}
$('#pass').addEventListener('click', e => {
  const b = e.target.closest('[data-st]'); if (!b) return; const id = b.dataset.st; if (id === 'issykkul') return showLake(); const p = byId(id), s = stamps()[id], d = $('#sheet');
  d.innerHTML = `<form method="dialog"><h2>${p.name}</h2><p class="mut" style="margin:6px 0 16px">${s ? tt`Штамп от ${dateOf(s.t)}, получен на месте.` : tt`Штампа пока нет. Он появится, когда вы приедете сюда и нажмёте «Я на месте».`}</p><div class="btns"><a class="btn ${s ? '' : 'pri'}" href="place.html#${id}">${tt`Открыть место`}</a><button class="btn">${tt`Закрыть`}</button></div></form>`;
  d.onclose = null; d.onclick = x => { if (x.target === d) d.close(); }; d.showModal();
});
$('#pass').addEventListener('change', e => { const t = get('tasks', {}); e.target.checked ? t[e.target.value] = Date.now() : delete t[e.target.value]; set('tasks', t); draw(); $(`#pass [value="${e.target.value}"]`).focus({ preventScroll: true }); });

// Открытка 1080×1350 со штампами
const load = svg => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/svg+xml,' + encodeURIComponent(svg); });
export async function picture() {
  const s = stamps(), ids = PLACES.map(p => p.id).filter(x => s[x]), c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d'); await document.fonts.load('700 60px "Golos Text"', 'ЯӨ').catch(() => { });
  x.fillStyle = '#fff'; x.fillRect(0, 0, 1080, 1350); x.fillStyle = '#1A4CB5'; x.fillRect(0, 0, 1080, 250); x.fillStyle = '#fff'; x.font = '700 68px "Golos Text",Arial'; x.fillText(tt`Мой Кыргызстан`, 60, 122); x.font = '500 38px "Golos Text",Arial'; x.fillText(tt`${places(ids.length)} из ${PLACES.length}, звание «${rank(ids.length)}»`, 60, 188);
  const sun = await fetch('icon.svg').then(r => r.text()).then(t => load(t.replace('<svg ', '<svg width="300" height="300" '))); x.drawImage(sun, 850, 35, 180, 180);
  const cols = ids.length < 3 ? ids.length : ids.length < 5 ? 2 : ids.length < 10 ? 3 : ids.length < 17 ? 4 : 5, rows = Math.ceil(ids.length / cols), w = Math.min(960 / cols, 960 / rows), y0 = 290 + (960 - w * rows) / 2;
  for (const [i, id] of ids.entries()) { const r = Math.floor(i / cols), k = Math.min(cols, ids.length - r * cols), im = await load(stampSvg(id, s[id], INK.light[STAMP[id][2]], 'width="480" height="480"')); x.save(); x.translate(540 + (i % cols - (k - 1) / 2) * w, y0 + (r + .5) * w); x.rotate(tilt(PLACES.findIndex(p => p.id === id)) * Math.PI / 180); x.drawImage(im, -w * .44, -w * .44, w * .88, w * .88); x.restore(); }
  x.fillStyle = '#566573'; x.font = '500 32px "Golos Text",Arial'; x.fillText(tt`Сапар, гид по Кыргызстану`, 60, 1310); return new Promise(ok => c.toBlob(ok, 'image/png'));
}
async function card() {
  try { const b = await picture(), f = new File([b], 'sapar.png', { type: 'image/png' }), d = $('#sheet'), u = URL.createObjectURL(b), can = navigator.canShare?.({ files: [f] });
    d.innerHTML = `<form method="dialog"><img src="${u}" alt="${tt`Открытка с вашими штампами`}" style="display:block;width:100%;max-height:62dvh;object-fit:contain;border-radius:8px;background:var(--soft)"><div class="btns" style="margin-top:14px">${can ? `<button type="button" class="btn pri" id="sh">${tt`Отправить`}</button>` : ''}<a class="btn ${can ? '' : 'pri'}" download="sapar.png" href="${u}">${tt`Сохранить картинку`}</a><button class="btn">${tt`Закрыть`}</button></div></form>`; d.onclose = () => URL.revokeObjectURL(u); d.onclick = null; d.showModal(); if (can) $('#sh').onclick = () => navigator.share({ files: [f], title: tt`Мой Кыргызстан` }).catch(() => { });
  } catch (e) { console.error(e); say(tt`Не получилось собрать открытку`); }
}
go();

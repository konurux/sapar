import { tt, dayMonth, LANG, LANGS, setLang } from './i18n.js';
import { PLACES } from './places.js';
import { byId, best, pack, plan, title, days, kms, nameOf, START } from './trip.js';
import './start.js';
import { $, $$, icon, row, say, suns } from './ui.js';
import { get, set } from './store.js';
import { saveOffline } from './offline.js';
import { stamps, rank } from './stamps.js';
import { lake, LAKE_ALL } from './lake.js';
import { toFile, fromFile } from './progress.js';

const top = (t, act = '') => `<div class="top"><a class="ib" href="#" aria-label="${tt`Назад`}">${icon('back')}</a><h1>${t}</h1>${act}</div>`, saved = () => get('saved', []).filter(byId);
const empty = (mood, t, p, a = '') => `<div class="empty"><i class="sun-l" data-sun="${mood}" style="width:140px;height:140px"></i><h2>${t}</h2><p class="mut" style="max-width:320px">${p}</p>${a}</div>`;
const trips = (l, cut) => l.map((t, i) => { const p = plan(t.ids, t.back); return `<div class="trip"><a href="route.html#${pack(t.ids, t.back)}"><span class="fan">${t.ids.slice(0, 2).map(x => `<img src="img/s/${x}.jpg" alt="">`).join('')}</span><span><b>${title(t.ids)}</b><small>${tt`${days(p.days)}, ${kms(p.km)} км`}</small></span></a>${cut ? `<button type="button" class="ib mut" data-trip="${i}" aria-label="${tt`Удалить поездку: ${title(t.ids)}`}">${icon('trash', 22)}</button>` : ''}</div>`; }).join('');
const VIEW = {
  '': () => { const t = get('trips', []), s = saved().length, h = get('history', []).length;
    return `<div class="lead"><h1>${tt`Моё`}</h1><p class="mut">${tt`Всё хранится на этом устройстве, регистрация не нужна.`}</p>
    <div class="dots">${[['pass.html', 'stamp', tt`Паспорт`, rank(Object.keys(stamps()).length)], ['#saved', 'save', tt`Сохранённое`, s || ''], ['#history', 'clock', tt`История`, h || ''], ['#settings', 'gear', tt`Настройки`, '']].map(([u, i, n, v]) => `<a href="${u}">${icon(i, 26)}<span>${n}</span><small>${v}</small></a>`).join('')}</div></div>
    <div class="leaf"><section><h2>${tt`Мои поездки`}</h2>${t.length ? trips(t, true) : `<p class="mut" style="margin:6px 0 14px">${tt`Пока пусто. Соберите маршрут, и он появится здесь.`}</p>`}<div class="btns" style="margin-top:14px"><a class="btn pri" href="route.html" id="new">${icon('plus', 22)}${tt`Новая поездка`}</a></div></section>
    <section class="menu">${[['talk', 'chat', tt`Разговорник`], ['money', 'money', tt`Деньги`], ['light', 'sun', tt`Свет`], ['help', 'heart', tt`Помощь`]].map(([k, i, n]) => `<a class="li" href="tools.html#${k}">${icon(i)}<span>${n}</span>${icon('fwd', 18)}</a>`).join('')}</section></div>`; },
  saved: () => { const s = saved(); return top(tt`Сохранённое`) + (s.length ? `<section style="padding-top:8px">${s.map(id => row(byId(id))).join('')}<div class="btns" style="margin:18px 0 24px"><a class="btn pri" href="route.html#${pack(best(s), false)}">${icon('route', 22)}${tt`Построить маршрут по ним`}</a></div></section>` : empty('idle', tt`Здесь будут ваши места`, tt`Нажмите на закладку рядом с местом, и оно сохранится.`, `<a class="btn pri" href="index.html">${tt`Посмотреть места`}</a>`)); },
  history: () => { const h = get('history', []).filter(x => byId(x.id)), day = t => { const d = new Date(t), n = new Date(), k = Math.round((new Date(n.toDateString()) - new Date(d.toDateString())) / 864e5); return k === 0 ? tt`Сегодня` : k === 1 ? tt`Вчера` : dayMonth(d); }, g = Map.groupBy ? Map.groupBy(h, x => day(x.t)) : h.reduce((m, x) => m.set(day(x.t), [...(m.get(day(x.t)) || []), x]), new Map());
    return top(tt`История просмотров`, h.length ? `<button type="button" class="link" data-clear style="padding:12px 10px">${tt`Очистить`}</button>` : '') + (h.length ? [...g].map(([d, l]) => `<section><h2>${d}</h2>${l.map(x => row(byId(x.id), x.how === 'photo' ? tt`Узнали по фото` : '')).join('')}</section>`).join('') : empty('idle', tt`Пока ничего`, tt`Открытые места будут появляться здесь.`, `<a class="btn pri" href="index.html">${tt`Посмотреть места`}</a>`)); },
  settings: () => { const o = get('offline', null), n = Object.keys(stamps()).length;
    return top(tt`Настройки`) + `<section style="padding-top:18px"><a class="hello" href="pass.html"><i class="sun-m" data-sun="happy"></i><span><b>${rank(n)}</b><small>${tt`Штампов: ${n}. Открыть паспорт`}</small></span>${icon('fwd', 18)}</a></section>
    <section><h2>${tt`Вид`}</h2>${opt('globe', '#6FCB7F', tt`Язык`, LANGS[LANG], 'data-sheet="lang"')}${opt('moon', '#76A9FA', tt`Оформление`, LOOKS[getTheme()], 'data-sheet="look"')}</section>
    <section><h2>${tt`В дороге`}</h2>${opt('loc', '#FFC93C', tt`Откуда считать дорогу`, START.name, 'data-start')}${flip('sound', '#49C2CE', tt`Голос`, tt`Подсказывает повороты`, 'voice')}${flip('book', '#F39A4E', tt`Рассказы по пути`, tt`О местах, мимо которых едете`, 'tales')}</section>
    <section><h2>${tt`Память`}</h2>${opt('down', '#B79CF2', tt`Карта без интернета`, o ? tt`Сохранено ${dayMonth(o.t)}, ${o.mb} МБ` : tt`Не скачана`, 'data-sheet="offline"')}${opt('swap', '#F58FB0', tt`Перенести прогресс`, tt`Файл со штампами и поездками`, 'data-sheet="move"')}</section>
    <section style="padding-bottom:28px"><button type="button" class="opt bye" data-sheet="wipe"><i>${icon('trash', 24)}</i><span><b>${tt`Удалить мои данные`}</b></span></button></section>`; } };
const LOOKS = { auto: tt`Как на устройстве`, light: tt`Светлое`, dark: tt`Тёмное` };
function opt(i, c, name, value, attr) { return `<button type="button" class="opt" ${attr}><i style="--c:${c}">${icon(i, 24)}</i><span><small>${name}</small><b>${value}</b></span>${icon('fwd', 18)}</button>`; }
function flip(i, c, name, sub, key) { return `<label class="opt"><i style="--c:${c}">${icon(i, 24)}</i><span><b>${name}</b><small>${sub}</small></span><input type="checkbox" role="switch" class="flip" data-key="${key}" ${get(key, true) ? 'checked' : ''}></label>`; }
// Окно с выбором или подробностями
let box, part = 0, loading = false;
const list = (l, now, key) => `<div class="picks">${Object.entries(l).map(([v, n]) => `<button type="button" data-${key}="${v}" aria-pressed="${v === now}" ${v === now ? 'autofocus' : ''}>${n}${v === now ? '<em></em>' : ''}</button>`).join('')}</div>`;
const SHEET = {
  lang: () => [tt`Язык`, list(LANGS, LANG, 'lang')], look: () => [tt`Оформление`, list(LOOKS, getTheme(), 'look')],
  offline: () => { const o = get('offline', null); return [tt`Карта без интернета`, `<p class="mut">${tt`Сохранит места, маршруты, помощника и карту страны. Возле мест гида карта подробнее. Погода и подсказки поворотов без сети не работают.`}</p><p id="off" role="status" style="margin:12px 0">${loading ? tt`Скачиваю, ${Math.floor(part * 100)}%` : o ? tt`Сохранено ${dayMonth(o.t)}, ${o.mb} МБ` : tt`Понадобится около 60 МБ, лучше по Wi-Fi.`}</p><progress max="1" value="${part}" ${loading ? '' : 'hidden'}></progress><button type="button" class="btn pri" id="load" ${loading ? 'disabled' : ''}>${icon('down', 22)}${o ? tt`Обновить` : tt`Скачать`}</button>`]; },
  move: () => [tt`Перенести прогресс`, `<p class="mut">${tt`Сохраните файл, чтобы не потерять штампы, квесты, поездки и сохранённые места. На новом телефоне откройте его здесь же. Фото и переписка в файл не попадают.`}</p><button type="button" class="btn pri" id="out">${icon('down', 22)}${tt`Сохранить в файл`}</button><button type="button" class="btn" id="in">${icon('swap', 22)}${tt`Восстановить`}</button><input type="file" id="file" accept=".json,application/json" hidden>`],
  wipe: () => [tt`Удалить мои данные?`, `<p class="mut">${tt`Сотрутся сохранённые места, поездки, история, штампы, квесты, переписка и фото. Они лежат только на этом устройстве, вернуть их нельзя.`}</p><button type="button" class="btn red" id="wipe">${icon('trash', 22)}${tt`Удалить всё`}</button>`]
};
function sheet(k) {
  if (!box) { box = document.createElement('dialog'); box.id = 'opt'; box.setAttribute('aria-labelledby', 'opth'); document.body.append(box); box.onclick = e => { if (e.target === box) box.close(); }; }
  const [h, b] = SHEET[k](); box.dataset.k = k; box.innerHTML = `<h2 id="opth">${h}</h2>${b}<form method="dialog"><button class="btn">${k === 'wipe' ? tt`Оставить` : tt`Закрыть`}</button></form>`; if (!box.open) box.showModal();
  box.querySelectorAll('[data-lang]').forEach(x => { x.onclick = () => x.dataset.lang === LANG ? box.close() : setLang(x.dataset.lang); }); box.querySelectorAll('[data-look]').forEach(x => { x.onclick = () => { setTheme(x.dataset.look); box.close(); draw(false); }; });
  if (k === 'offline') $('#load').onclick = load; if (k === 'move') { $('#out').onclick = save; $('#in').onclick = () => $('#file').click(); $('#file').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) { box.close(); restore(f); } }; }
  if (k === 'wipe') $('#wipe').onclick = () => { for (const x of ['saved', 'trips', 'history', 'chat', 'shots', 'route', 'stamps', 'lake', 'tasks', 'budget', 'pick', 'did', 'won', 'game', 'phrases', 'ready', 'lightAt']) localStorage.removeItem('sapar.' + x); box.close(); say(tt`Данные удалены`); draw(); };
}
function draw(up = true) {
  const k = location.hash.slice(1), v = VIEW[k] ? k : ''; $('#me').innerHTML = VIEW[v](); if (v) { const l = document.createElement('div'), t = $('#me>.top'); l.className = 'leaf'; while (t.nextSibling) l.append(t.nextSibling); t.after(l); } suns(); if (up) scrollTo(0, 0);
  if (v === '') $('#new').onclick = () => set('route', { ids: [], back: false, one: true });
  if (v === 'settings') { $$('#me [data-sheet]').forEach(b => { b.onclick = () => sheet(b.dataset.sheet); }); $$('#me .flip').forEach(b => { b.onchange = () => set(b.dataset.key, b.checked); }); }
}
async function save() {
  const f = toFile(); if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 3e4); say(tt`Файл ${f.name} сохранён в загрузки`, 4500);
}
async function restore(f) {
  try { await fromFile(f); draw(); say(tt`Прогресс восстановлен. Штампов: ${Object.keys(stamps()).length}, Иссык-Куль: ${lake().n} из ${LAKE_ALL}`, 5000); }
  catch (e) { say({ alien: tt`Это не файл Сапара. Выберите файл, который начинается с sapar`, size: tt`Это не файл Сапара. Выберите файл, который начинается с sapar`, newer: tt`Файл из более новой версии. Обновите страницу и попробуйте ещё раз`, changed: tt`Файл повреждён или изменён. Сохраните его на старом телефоне ещё раз`, full: tt`На устройстве не хватило места. Освободите его и попробуйте ещё раз` }[e.message] || tt`Не удалось прочитать файл. Попробуйте ещё раз`, 5500); }
}
async function load() {
  const reg = await navigator.serviceWorker?.getRegistration().catch(() => null); if (!reg) { say(tt`Этот браузер не даёт сохранить сайт. Откройте его в Chrome или Safari`, 4500); return; } if (!navigator.serviceWorker.controller) { say(tt`Обновите страницу и попробуйте ещё раз`, 4000); return; }
  if (loading) return; loading = true; part = 0; const here = () => box?.open && box.dataset.k === 'offline'; sheet('offline');
  try { navigator.storage?.persist?.(); const r = await saveOffline(v => { part = v; if (here()) { $('progress', box).value = v; $('#off').textContent = tt`Скачиваю, ${Math.floor(v * 100)}%`; } }); if (r.bad > r.all * .03) throw new Error('пропущено ' + r.bad); loading = false; set('offline', { t: Date.now(), mb: Math.round(r.bytes / 1e6) }); say(tt`Готово, можно ехать`); if (location.hash === '#settings') draw(false); if (here()) sheet('offline'); }
  catch (e) { loading = false; console.error('Скачивание:', e); const t = tt`Скачалось не всё. Проверьте интернет и нажмите ещё раз.`; if (here()) { sheet('offline'); $('#off').textContent = t; } else say(t, 5000); }
}
$('#me').addEventListener('click', e => { const t = e.target.closest('[data-trip]'); if (t) { const l = get('trips', []); l.splice(+t.dataset.trip, 1); set('trips', l); draw(); say(tt`Поездка удалена`); } if (e.target.closest('[data-clear]')) { set('history', []); draw(); say(tt`История очищена`); } if (e.target.closest('a[href="#"]')) { e.preventDefault(); history.pushState(null, '', location.pathname); draw(); } });
addEventListener('hashchange', () => draw()); addEventListener('popstate', () => draw()); addEventListener('saved', () => { if (location.hash === '#saved') draw(); }); addEventListener('pageshow', e => { if (e.persisted) draw(); }); draw();

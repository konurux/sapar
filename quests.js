// Квесты и ачивки. Всё считается из того, что уже лежит на устройстве: штампы, задания, маршруты, фото.
import { tt, tr } from './i18n.js';
import { get, set } from './store.js';
import { PLACES, CATS } from './places.js';
import { byId, plan } from './trip.js';
import { stamps, between, TASKS } from './stamps.js';
import { GUIDE } from './guide.js';
import { lake, LAKE_ALL } from './lake.js';
import { way, STOPS, MAX } from './way.js';
import { icon } from './icons.js';

// Шаг: s штамп места, t задание из паспорта, a дело в приложении [что считаем, сколько, что сделать, куда нажать]
const R = '#C2304C', B = '#1A4CB5', G = '#1F6B4A', Y = '#FFC42E', W = '#fff';
export const QUESTS = [
  { id: 'prep', name: tt`Сборы в дорогу`, text: tt`Весь квест можно пройти из дома.`, ink: [B, Y], steps: [['a', 'saved', 3, tt`Сохранить 3 места`, 'index.html'], ['a', 'asked', 1, tt`Задать вопрос Нуру`, 'ask.html'], ['a', 'trips', 1, tt`Собрать и сохранить маршрут`, 'pick.html'], ['a', 'talk', 5, tt`Открыть крупно 5 фраз в разговорнике`, 'tools.html#talk'], ['a', 'game', 8, tt`Угадать 8 мест из 10 по фото`, '#game']] },
  { id: 'city', name: tt`День в Бишкеке`, text: tt`Главная площадь, парк, базар и сытный обед.`, ink: [R, W], steps: [['s', 'manas'], ['s', 'museum'], ['s', 'oak'], ['s', 'victory'], ['s', 'finearts'], ['s', 'bazaar'], ['t', 'bargain'], ['t', 'besh']] },
  { id: 'lake', name: tt`Вокруг Иссык-Куля`, text: tt`Полный круг: северный берег, Каракол и красные скалы юга.`, ink: [G, Y], steps: [['s', 'issykkul'], ['t', 'swim'], ['t', 'stone'], ['s', 'karakol'], ['s', 'jetioguz'], ['s', 'skazka'], ['s', 'barskoon']] },
  { id: 'silk', name: tt`Дорога караванов`, text: tt`Минареты, священная гора и каменный приют купцов.`, ink: [Y, R], steps: [['s', 'burana'], ['s', 'tashrabat'], ['s', 'uzgen'], ['s', 'sulayman']] },
  { id: 'nomad', name: tt`Как кочевник`, text: tt`Летние пастбища, лошади и ночь в юрте.`, ink: [B, W], steps: [['s', 'suusamyr'], ['s', 'sonkul'], ['t', 'yurt'], ['t', 'horse'], ['t', 'kymyz'], ['t', 'komuz']] },
  { id: 'gorge', name: tt`Четыре ущелья`, text: tt`Ели, реки и горячие источники.`, ink: [G, W], steps: [['s', 'alaarcha'], ['s', 'chonkemin'], ['s', 'semenov'], ['s', 'altynarashan'], ['t', 'dawn']] },
  { id: 'south', name: tt`Дорога на юг`, text: tt`Из Бишкека через перевалы к ореховым лесам.`, ink: [R, Y], steps: [['s', 'toktogul'], ['s', 'arslanbob'], ['s', 'sarychelek']] },
  { id: 'high', name: tt`Высокая вода`, text: tt`Два дальних озера выше 3000 метров. Едут сюда летом и не спеша, чтобы привыкнуть к высоте. Для Кёль-Суу заранее оформите пропуск.`, ink: [B, Y], steps: [['s', 'kolsuu'], ['s', 'tulparkul']] },
  { id: 'taste', name: tt`За одним столом`, text: tt`Знакомство с людьми и едой.`, ink: [Y, G], steps: [['t', 'hello'], ['t', 'tea'], ['t', 'ashlyan']] }];
export const questOf = id => QUESTS.find(q => q.steps.some(s => s[0] === 's' && s[1] === id));

const LAKES = PLACES.filter(p => p.kind === 'Озёра').length, HIGH = PLACES.filter(p => GUIDE[p.id].alt > 3000).map(p => p.id);
export const AWARDS = [
  ['first', tt`Первый шаг`, tt`Поставить первый штамп в паспорт.`, 'stamp', B, 'stamps', 1],
  ['gps', tt`Был на месте`, tt`Получить 5 штампов.`, 'loc', R, 'gps', 5],
  ['kinds', tt`Всего понемногу`, tt`Штамп в каждой категории: ${CATS.map(c => tr(c).toLowerCase()).join(', ')}.`, 'swap', G, 'cats', CATS.length],
  ['city', tt`Свой в Бишкеке`, tt`Штампы 10 мест столицы.`, 'home', R, 'city', 10],
  ['lakes', tt`Озёрная душа`, tt`Штампы всех ${LAKES} озёр.`, 'wave', B, 'lakes', LAKES],
  ['keeper', tt`Хранитель озера`, tt`Собрать золотой штамп Иссык-Куля: восемь берегов, рассвет и закат у воды.`, 'wave', R, 'lake', LAKE_ALL],
  ['fish', tt`Рыбак из Балыкчы`, tt`Поймать 14 рыб за одну рыбалку в игре «Вокруг Иссык-Куля».`, 'fish', B, 'fish', 14],
  ['north', tt`Северный берег`, tt`Пройти в игре пять станций от Балыкчы до Ананьева.`, 'wave', G, 'way', 5],
  ['loop', tt`Круг замкнут`, tt`Пройти в игре все 14 станций вокруг Иссык-Куля.`, 'ring', R, 'way', STOPS.length],
  ['bag', tt`Полный куржун`, tt`Собрать в игре все 42 звезды.`, 'bag', Y, 'waystars', MAX],
  ['find', tt`Первое золото`, tt`Приехать на любую станцию игры и получить золотую находку.`, 'gem', Y, 'golds', 1],
  ['shore', tt`Золотой берег`, tt`Получить на месте все 14 золотых находок вокруг Иссык-Куля.`, 'gem', R, 'golds', STOPS.length],
  ['high', tt`Выше 3000`, tt`Побывать во всех местах выше 3000 метров: ${HIGH.map(x => byId(x).name).join(', ')}.`, 'peak', G, 'high', HIGH.length],
  ['span', tt`От края до края`, tt`Штампы в двух местах, между которыми 450 км по прямой.`, 'route', R, 'span', 450, tt`км`],
  ['early', tt`Ранняя пташка`, tt`Получить штамп на месте до 7 утра.`, 'sun', R, 'early', 1],
  ['winter', tt`Зимний гость`, tt`Получить штамп на месте с декабря по февраль. Начать проще с Бишкека и Каракола: высокие перевалы зимой закрыты.`, 'snow', B, 'winter', 1],
  ['eye', tt`Зоркий глаз`, tt`Нур узнал по вашим фото 3 разных места.`, 'cam', G, 'photos', 3],
  ['own', tt`Свой путь`, tt`Сохранить маршрут из 5 мест.`, 'map', B, 'stops', 5],
  ['far', tt`Тысяча км`, tt`Сохранить маршрут длиной от 1000 км.`, 'car', R, 'km', 1000, tt`км`],
  ['talk', tt`Салам!`, tt`Открыть крупно 10 фраз в разговорнике.`, 'chat', G, 'talk', 10],
  ['guess', tt`Знаток с дивана`, tt`Угадать 10 мест из 10 по фото.`, 'img', B, 'game', 10],
  ['tasks', tt`Всё попробовал`, tt`Выполнить все ${TASKS.length} заданий из квестов.`, 'heart', R, 'tasks', TASKS.length],
  ['patch', tt`Первый узор`, tt`Пройти любой квест целиком.`, 'plus', G, 'quests', 1],
  ['rug', tt`Мастер шырдака`, tt`Пройти все ${QUESTS.length} квестов и собрать ковёр.`, 'home', Y, 'quests', QUESTS.length]
].map(([id, name, how, glyph, color, key, max, unit]) => ({ id, name, how, glyph, color, key, max, unit }));

/* Подсчёт */
const top = l => l.length ? Math.max(...l) : 0;
function live() { // достигнутое не пропадает, если потом удалить поездку или очистить переписку
  const trips = get('trips', []).map(t => ({ ...t, ids: t.ids.filter(byId) })).filter(t => t.ids.length), old = get('did', {}), now = { saved: get('saved', []).filter(byId).length, asked: get('chat', []).filter(m => m.me).length, trips: trips.length, talk: get('phrases', []).length, game: get('game', 0), photos: new Set(get('shots', []).map(s => s.id)).size, stops: top(trips.map(t => t.ids.length)), km: top(trips.map(t => Math.round(plan(t.ids, t.back).km))) };
  let more = false; for (const k in now) { if (now[k] > (old[k] || 0)) more = true; else now[k] = old[k] || 0; } if (more) set('did', now); return now;
}
const stepOn = (s, f) => s[0] === 's' ? !!f.st[s[1]] : s[0] === 't' ? !!f.tk[s[1]] || (s[1] === 'stone' && !!f.st.petro) : f[s[1]] >= s[2];
export function facts() {
  const st = stamps(), ids = Object.keys(st).filter(byId), tk = get('tasks', {}), on = ids.filter(x => st[x].gps), when = x => new Date(st[x].t), f = { ...live(), st, tk };
  f.stamps = ids.length; f.lake = lake().n; { const w = way(); f.way = Object.keys(w.star).length; f.waystars = w.stars; f.golds = w.golds; f.fish = get('fish', 0); } f.gps = on.length; f.city = ids.filter(x => byId(x).city).length; f.cats = new Set(ids.map(x => byId(x).kind)).size; f.lakes = ids.filter(x => byId(x).kind === 'Озёра').length; f.high = ids.filter(x => HIGH.includes(x)).length;
  f.span = Math.round(top(ids.flatMap(a => ids.map(b => between(byId(a).at, byId(b).at))))); f.early = on.filter(x => { const h = when(x).getHours(); return h >= 3 && h < 7; }).length; f.winter = on.filter(x => [11, 0, 1].includes(when(x).getMonth())).length;
  f.tasks = TASKS.filter(t => stepOn(['t', t[0]], f)).length; f.q = Object.fromEntries(QUESTS.map(q => [q.id, q.steps.map(s => stepOn(s, f))])); f.quests = QUESTS.filter(q => f.q[q.id].every(Boolean)).length; return f;
}
export const has = (a, f) => f[a.key] >= a.max;
// Квест, который ближе всего к концу
export const nextQuest = f => QUESTS.map(q => { const d = f.q[q.id]; return { q, d, n: d.filter(Boolean).length }; }).filter(x => x.n < x.d.length).sort((a, b) => b.n / b.d.length - a.n / a.d.length)[0];
export function stepName(s) { return s[0] === 's' ? byId(s[1]).name : s[0] === 't' ? TASKS.find(t => t[0] === s[1])[1] : s[3]; }

/* Рисунки: узор складывается из четырёх одинаковых углов, угол из двух зеркальных половин */
const HORN = { prep: 'M0 0L15 15C13 34 33 43 40 31C44 21 33 16 28 23M33 5h10', city: 'M0 9H9V0M9 9L22 22M22 22V38H36M34 10L42 18', lake: 'M0 13C10 13 12 24 21 21S33 9 43 13M28 28C27 36 32 42 42 42', silk: 'M0 18L18 0M0 34L17 17M10 42L26 26M26 42H42', nomad: 'M0 14A14 14 0 0010 10L29 29M29 29C29 40 41 43 43 34M0 29h8', gorge: 'M0 22L11 11M4 40L14 24 24 40M32 32L42 42', south: 'M0 0C4 18 14 30 32 32C42 32 44 20 35 18C29 17 27 23 31 26', high: 'M0 10C8 10 10 4 10 0M0 25C8 25 12 18 18 18M8 42C10 30 24 30 26 42M35 35L42 42', taste: 'M0 0L12 12C8 24 14 34 24 24M30 30C28 42 40 46 43 38M0 32v10' };
export function patch(q, share, x = 0, y = 0) {
  const lit = share >= 1 ? 4 : Math.min(3, Math.ceil(share * 4 - .001)), [g, o] = q.ink;
  return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b], i) => { const on = i < lit; return `<g transform="translate(${x + 50} ${y + 50}) scale(${a} ${b})" class="${on ? 'lit' : ''}"><path d="M-.4 -.4H50V50H-.4z" fill="${on ? g : 'var(--soft)'}"/><g fill="none" stroke="${on ? o : 'var(--off)'}" stroke-width="${on ? 6 : 3}" stroke-linecap="round" stroke-linejoin="round"><path d="${HORN[q.id]}"/><path d="${HORN[q.id]}" transform="matrix(0 1 1 0 0 0)"/></g></g>`; }).join('');
}
const share = (q, f) => f.q[q.id].filter(Boolean).length / q.steps.length;
export const patchSvg = (q, f) => `<svg viewBox="0 0 100 100" aria-hidden="true">${patch(q, f ? share(q, f) : 1)}</svg>`;
export function rug(f, fresh = []) {
  const teeth = Array.from({ length: 15 }, (_, i) => `M${i * 20 + 14} 14l10-12 10 12z`).join(''), full = f.quests === QUESTS.length, edge = full ? R : 'var(--off)';
  return `<svg viewBox="0 0 328 328" role="img" aria-label="${tt`Ваш шырдак, готово узоров: ${f.quests} из ${QUESTS.length}`}"><g fill="${edge}">${[0, 90, 180, 270].map(a => `<path d="${teeth}" transform="rotate(${a} 164 164)"/>`).join('')}</g>${QUESTS.map((q, i) => { const x = 14 + i % 3 * 100, y = 14 + Math.floor(i / 3) * 100; return `<g data-q="${q.id}" class="${fresh.includes(q.id) ? 'sewn' : ''}">${patch(q, share(q, f), x, y)}<path d="M${x} ${y}h100v100h-100z" fill="none" stroke="var(--bg)" stroke-width="3"/></g>`; }).join('')}</svg>`;
}
const RAYS = Array.from({ length: 40 }, (_, i) => `<path d="M-2.4 -37L0 ${i % 2 ? -50 : -57}L2.400 -37z" transform="rotate(${i * 9})"/>`).join('');
const OWN = { fish: 'M3 12q7-8 14 0-7 8-14 0zM17 12l4-4v8zM7.500 11.500v.1', ring: 'M12 4a8 8 0 108 8M20 4v5h-5M8.500 13q1.700-1.700 3.500 0t3.500 0', bag: 'M4 6h16v5H4zM5 11l1 9h4l1-9M13 11l1 9h4l1-9', gem: 'M7 5h10l4 5-9 10L3 10zM3 10h18M9 10l3 9 3-9', wave: 'M3 9q3-3 6 0t6 0 6 0M3 15q3-3 6 0t6 0 6 0', peak: 'M3 19L10 6l4 7 2-3 5 9zM8 10l2 2 2-2', snow: 'M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500' };
const COIN = { [B]: ['#2B62CF', '#0F2F78'], [R]: ['#D04562', '#8F1F38'], [G]: ['#2C7F58', '#195539'], [Y]: ['#FFC93C', '#C98F0B'] };
const STAR = Array.from({ length: 16 }, (_, i) => { const t = i * Math.PI / 8, l = i % 2 ? 43.5 : 56; return `${(l * Math.sin(t)).toFixed(1)} ${(-l * Math.cos(t)).toFixed(1)}`; }).join('L'), star = (y, c, k = 1) => `<path d="M${STAR}z" transform="translate(0 ${y}) scale(${k})" fill="${c}" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>`;
export function medal(a, on) { // восьмиконечный узор с лучами флага, закрытый с замком
  const [c, edge] = COIN[a.color], g = OWN[a.glyph] ? `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${OWN[a.glyph]}"/></svg>` : icon(a.glyph);
  if (!on) return `<svg class="medal" viewBox="-60 -60 120 120" aria-hidden="true">${star(-1, 'var(--rim)')}${star(-1, 'var(--coin)', .88)}<g transform="translate(0 -1)" fill="none" stroke="var(--key)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="-13" y="-4" width="26" height="20" rx="5"/><path d="M-7.500 -4v-5a7.500 7.500 0 0115 0v5M0 4v4"/></g></svg>`;
  return `<svg class="medal on" viewBox="-60 -60 120 120" aria-hidden="true">${star(-1, edge)}${star(-1, c, .88)}<g transform="translate(0 -1) scale(.7)"><g class="rays" fill="#fff" opacity=".42">${RAYS}</g></g><circle r="27" cy="-1" fill="${c}"/><g transform="translate(-19 -20) scale(1.583)" style="color:${a.color === Y ? '#0D2049' : '#fff'}">${g}</g></svg>`;
}

/* Поздравления на любой странице */
export function check() {
  const f = facts(), won = get('won', {}), news = []; let diff = false;
  for (const [k, ok, item] of [...QUESTS.map(q => ['q.' + q.id, f.q[q.id].every(Boolean), { q }]), ...AWARDS.map(a => [a.id, has(a, f), { a }])]) { if (ok && !won[k]) { won[k] = Date.now(); news.push(item); diff = true; } if (!ok && won[k]) { delete won[k]; diff = true; } }
  if (diff) set('won', won); return news;
}
let queue = [], busy = false;
function cheer() {
  if (busy || !queue.length) return; busy = true; let art, h, t, to = 'pass.html#awards';
  if (queue.length > 3) { art = medal(AWARDS[0], true); h = tt`Новых наград: ${queue.length}`; t = tt`Посмотрите их в паспорте`; queue = []; }
  else { const { q, a } = queue.shift(); art = q ? patchSvg(q) : medal(a, true); h = q ? tt`Квест пройден` : tt`Новая ачивка`; t = (q || a).name; if (q) to = 'pass.html#quests'; }
  const e = document.createElement('a'); e.className = 'cheer'; e.href = to; e.innerHTML = `${art}<span><small>${h}</small><b>${t}</b></span>`; (document.querySelector('#cheers') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'cheers', role: 'status' }))).append(e);
  setTimeout(() => { e.classList.add('off'); setTimeout(() => { e.remove(); busy = false; cheer(); }, 350); }, 4200);
}
export function watch() {
  let t; const run = () => { const n = check(); if (n.length) { dispatchEvent(new CustomEvent('won', { detail: n })); queue.push(...n); cheer(); } }, soon = () => { clearTimeout(t); t = setTimeout(run, 500); };
  addEventListener('kept', e => { if (!['won', 'did'].includes(e.detail)) soon(); }); addEventListener('saved', soon); soon();
}

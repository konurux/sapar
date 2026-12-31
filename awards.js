// Ачивки. Всё считается из того, что уже лежит на устройстве: штампы, задания, маршруты, фото.
import { tt, tr } from './i18n.js';
import { get, set } from './store.js';
import { PLACES, CATS } from './places.js';
import { byId, full } from './trip.js';
import { stamps, between } from './stamps.js';
import { GUIDE } from './guide.js';
import { lake, LAKE_ALL, GOLD } from './lake.js';
import { way, STOPS, MAX } from './way.js';
import { icon } from './icons.js';

const R = '#C2304C', B = '#1A4CB5', G = '#1F6B4A', Y = '#FFC42E';
const LAKES = PLACES.filter(p => p.kind === 'Озёра').length, HIGH = PLACES.filter(p => GUIDE[p.id].alt > 3000).map(p => p.id);
export const AWARDS = [
  ['first', tt`Первый шаг`, tt`Поставить первый штамп в дневник.`, 'stamp', B, 'stamps', 1],
  ['gps', tt`Был на месте`, tt`Получить 5 штампов.`, 'loc', R, 'gps', 5],
  ['kinds', tt`Всего понемногу`, tt`Штамп в каждой категории: ${CATS.map(c => tr(c).toLowerCase()).join(', ')}.`, 'swap', G, 'cats', CATS.length],
  ['city', tt`Свой в Бишкеке`, tt`Штампы 10 мест столицы.`, 'home', R, 'city', 10],
  ['lakes', tt`Озёрная душа`, tt`Штампы всех ${LAKES} озёр.`, 'wave', B, 'lakes', LAKES],
  ['keeper', tt`Хранитель озера`, tt`Получить золото главного штампа: ${GOLD} частей из ${LAKE_ALL}.`, 'wave', R, 'lake', GOLD],
  ['fish', tt`Рыбак из Балыкчы`, tt`Поймать 14 рыб за одну рыбалку в игре «Вокруг Иссык-Куля».`, 'fish', B, 'fish', 14],
  ['north', tt`Северный берег`, tt`Пройти в игре пять станций от Балыкчы до Ананьева.`, 'wave', G, 'way', 5],
  ['loop', tt`Круг замкнут`, tt`Пройти в игре все 14 станций вокруг Иссык-Куля.`, 'ring', R, 'way', STOPS.length],
  ['bag', tt`Полный куржун`, tt`Собрать в игре все 42 звезды.`, 'bag', Y, 'waystars', MAX],
  ['find', tt`Первое золото`, tt`Приехать на любую станцию вокруг Иссык-Куля и отметиться.`, 'gem', Y, 'golds', 1],
  ['shore', tt`Жемчужина Иссык-Куля`, tt`Собрать главный штамп целиком: 14 станций, рассвет и закат у воды.`, 'gem', R, 'lake', LAKE_ALL],
  ['high', tt`Выше 3000`, tt`Побывать во всех местах выше 3000 метров: ${HIGH.map(x => byId(x).name).join(', ')}.`, 'peak', G, 'high', HIGH.length],
  ['span', tt`От края до края`, tt`Штампы в двух местах, между которыми 450 км по прямой.`, 'route', R, 'span', 450, tt`км`],
  ['early', tt`Ранняя пташка`, tt`Получить штамп на месте до 7 утра.`, 'sun', R, 'early', 1],
  ['winter', tt`Зимний гость`, tt`Получить штамп на месте с декабря по февраль. Начать проще с Бишкека и Каракола: высокие перевалы зимой закрыты.`, 'snow', B, 'winter', 1],
  ['eye', tt`Зоркий глаз`, tt`Акыл узнал по вашим фото 3 разных места.`, 'cam', G, 'photos', 3],
  ['own', tt`Свой путь`, tt`Сохранить маршрут из 5 мест.`, 'map', B, 'stops', 5],
  ['far', tt`Тысяча км`, tt`Сохранить маршрут длиной от 1000 км.`, 'car', R, 'km', 1000, tt`км`],
  ['talk', tt`Салам!`, tt`Открыть крупно 10 фраз в разговорнике.`, 'chat', G, 'talk', 10],
  ['secret', tt`Секреты Бишкека`, tt`Открыть все пять сюрпризов столицы.`, 'home', Y, 'sur', 5],
  ['guess', tt`Знаток с дивана`, tt`Угадать 10 мест из 10 по фото.`, 'img', B, 'game', 10]
].map(([id, name, how, glyph, color, key, max, unit]) => ({ id, name, how, glyph, color, key, max, unit }));

/* Подсчёт */
const top = l => l.length ? Math.max(...l) : 0;
function live() { // достигнутое не пропадает, если потом удалить поездку или очистить переписку
  const trips = get('trips', []).map(t => ({ ...t, ids: t.ids.filter(byId) })).filter(t => t.ids.length), old = get('did', {}), now = { saved: get('saved', []).filter(byId).length, asked: get('chat', []).filter(m => m.me).length, trips: trips.length, talk: get('phrases', []).length, game: get('game', 0), photos: new Set(get('shots', []).map(s => s.id)).size, stops: top(trips.map(t => t.ids.length)), km: top(trips.map(t => Math.round(full(t.ids).km))) };
  let more = false; for (const k in now) { if (now[k] > (old[k] || 0)) more = true; else now[k] = old[k] || 0; } if (more) set('did', now); return now;
}
export function facts() {
  const st = stamps(), ids = Object.keys(st).filter(byId), on = ids.filter(x => st[x].gps), when = x => new Date(st[x].t), f = { ...live(), st };
  f.stamps = ids.length; f.lake = lake().n; { const w = way(); f.way = Object.keys(w.star).length; f.waystars = w.stars; f.golds = w.golds; f.fish = get('fish', 0); f.sur = Object.keys(get('sur', {})).length; } f.gps = on.length; f.city = ids.filter(x => byId(x).city).length; f.cats = new Set(ids.map(x => byId(x).kind)).size; f.lakes = ids.filter(x => byId(x).kind === 'Озёра').length; f.high = ids.filter(x => HIGH.includes(x)).length;
  f.span = Math.round(top(ids.flatMap(a => ids.map(b => between(byId(a).at, byId(b).at))))); f.early = on.filter(x => { const h = when(x).getHours(); return h >= 3 && h < 7; }).length; f.winter = on.filter(x => [11, 0, 1].includes(when(x).getMonth())).length;
  return f;
}
export const has = (a, f) => f[a.key] >= a.max;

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
  for (const [k, ok, item] of AWARDS.map(a => [a.id, has(a, f), { a }])) { if (ok && !won[k]) { won[k] = Date.now(); news.push(item); diff = true; } if (!ok && won[k]) { delete won[k]; diff = true; } }
  if (diff) set('won', won); return news;
}
let queue = [], busy = false;
function cheer() {
  if (document.querySelector('.party[open]')) return void setTimeout(cheer, 700);
  if (busy || !queue.length) return; busy = true; let art, h, t;
  if (queue.length > 3) { art = medal(AWARDS[0], true); h = tt`Новых наград: ${queue.length}`; t = tt`Посмотрите их в дневнике`; queue = []; }
  else { const { a } = queue.shift(); art = medal(a, true); h = tt`Новая ачивка`; t = a.name; }
  const e = document.createElement('a'); e.className = 'cheer'; e.href = 'pass.html#awards'; e.innerHTML = `${art}<span><small>${h}</small><b>${t}</b></span>`; (document.querySelector('#cheers') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'cheers', role: 'status' }))).append(e);
  setTimeout(() => { e.classList.add('off'); setTimeout(() => { e.remove(); busy = false; cheer(); }, 350); }, 4200);
}
export function watch() {
  let t; const run = () => { const n = check(); if (n.length) { dispatchEvent(new CustomEvent('won', { detail: n })); queue.push(...n); cheer(); } }, soon = () => { clearTimeout(t); t = setTimeout(run, 500); };
  addEventListener('kept', e => { if (!['won', 'did'].includes(e.detail)) soon(); }); addEventListener('saved', soon); soon();
}

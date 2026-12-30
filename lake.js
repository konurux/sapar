// Главный штамп: Иссык-Куль. 14 станций вокруг озера, рассвет и закат у воды: 16 частей. Всё только на месте.
import { tt } from './i18n.js';
import { get, set } from './store.js';
import { between, dateOf, STAMP } from './stamps.js';
import { PLACES } from './places.js';
import { sunTimes } from './sun.js';

const NORTH = tt`северный берег`, SOUTH = tt`южный берег`, EAST = tt`восточный берег`, WEST = tt`западный берег`;
export const SHORES = [
  { id: 'balykchy', name: tt`Балыкчы`, side: WEST, at: [76.1962, 42.4571] },
  { id: 'tamchy', name: tt`Тамчы`, side: NORTH, at: [76.6606, 42.5647] },
  { id: 'cholpon', name: tt`Чолпон-Ата`, side: NORTH, at: [77.0665, 42.6417] },
  { id: 'ananyevo', name: tt`Ананьево`, side: NORTH, at: [77.6728, 42.7398] },
  { id: 'tyup', name: tt`Тюп`, side: EAST, at: [78.3649, 42.7276] },
  { id: 'pristan', name: tt`Пристань-Пржевальск`, side: EAST, at: [78.3109, 42.5738] },
  { id: 'tamga', name: tt`Тамга`, side: SOUTH, at: [77.5494, 42.1507] },
  { id: 'kajisay', name: tt`Каджи-Сай`, side: SOUTH, at: [77.1829, 42.1379] }];
const NEAR = 5, SOFT = 40 * 6e4; // км до берега; столько до и после восхода или заката засчитываем
export const RING = ['balykchy', 'tamchy', 'cholpon', 'semenov', 'ananyevo', 'tyup', 'pristan', 'karakol', 'jetioguz', 'barskoon', 'tamga', 'skazka', 'kajisay', 'bokonbaevo'];
export const station = id => SHORES.find(s => s.id === id) || PLACES.find(p => p.id === id);
const reach = id => SHORES.some(s => s.id === id) ? NEAR : STAMP[id][3];
export const LAKE_ALL = RING.length + 2, GOLD = 10; // с золота штамп стоит в дневнике
export const LEVELS = [
  { n: 0, key: 'none', name: tt`Ещё не начат`, disc: ['#F0F3F5', '#DDE3E7'], ink: '#566573' },
  { n: 3, key: 'bronze', name: tt`Бронза, гость озера`, to: tt`бронзы`, disc: ['#F0B787', '#B26A35'], ink: '#3F1D05' },
  { n: 6, key: 'silver', name: tt`Серебро, друг берегов`, to: tt`серебра`, disc: ['#F7FAFC', '#A9B7C2'], ink: '#1F2E3A' },
  { n: GOLD, key: 'gold', name: tt`Золото, хранитель озера`, to: tt`золота`, disc: ['#FFE79A', '#F5AE12'], ink: '#4A2B00' },
  { n: LAKE_ALL, key: 'pearl', name: tt`Жемчужина, душа озера`, to: tt`жемчужины`, disc: ['#FFFFFF', '#8FC3F0'], ink: '#0D2049' }];

// Часть засчитана, если на станции отметились в игре, у воды или получили там обычный штамп
export const lake = () => {
  const a = get('lake', {}), f = get('finds', {}), st = get('stamps', {}), got = {}; for (const id of [...RING, 'dawn', 'dusk']) { const t = a[id] || f[id] || (st[id]?.gps && st[id].t); if (t) got[id] = t; }
  const n = Object.keys(got).length; return { got, n, level: LEVELS.findLast(l => n >= l.n), next: LEVELS.find(l => n < l.n), full: n >= GOLD, all: n >= LAKE_ALL }; };
export const lakeText = () => { const l = lake(); return l.all ? l.level.name : l.n ? tt`${l.level.n ? l.level.name + '. ' : ''}До ${l.next.to} ещё ${l.next.n - l.n}` : tt`Самый ценный в дневнике. Его собирают вокруг всего озера`; };
export const lakeStamp = () => { const l = lake(); return l.full ? { t: Object.values(l.got).sort((a, b) => a - b)[GOLD - 1], gps: true } : null; };
export const byLake = at => SHORES.some(s => between(at, s.at) <= NEAR) || ((at[0] - 77.28) / 1.1) ** 2 + ((at[1] - 42.45) / .33) ** 2 <= 1;
export const nextShore = at => RING.filter(id => !lake().got[id]).map(station).map(s => [s, between(at, s.at)]).sort((a, b) => a[1] - b[1])[0];
export const lakeName = id => station(id)?.name || (id === 'dawn' ? tt`Рассвет у озера` : tt`Закат у озера`);

// Что засчитано сейчас: список новых заданий
export function hitLake(at, acc, now = Date.now()) {
  if (!(acc >= 0 && acc <= 1000)) return [];
  const { got } = lake(), keep = get('lake', {}), S = sunTimes(at, new Date(now)), fresh = RING.filter(id => between(at, station(id).at) <= reach(id));
  if (byLake(at)) { if (Math.abs(now - S.rise) <= SOFT) fresh.push('dawn'); if (Math.abs(now - S.set) <= SOFT) fresh.push('dusk'); }
  const add = fresh.filter(id => !got[id]); if (add.length) { for (const id of add) keep[id] = now; set('lake', keep); } return add;
}

// Солнце с 48 лучами: каждая часть зажигает три
export function lakeSvg(extra = '', fresh = 0) {
  const { n, level: v, full } = lake(), t = lakeStamp()?.t, name = tt`Иссык-Куль`.toUpperCase();
  const rays = Array.from({ length: 48 }, (_, i) => { const on = i < n * 3; return `<path d="M-3.600 -93L0 ${i % 2 ? -110 : -118}L3.600 -93z" transform="translate(120 120) rotate(${i * 7.5 + 3.75})" fill="${on ? '#F2A900' : '#8C99A3'}" ${on ? '' : 'opacity=".32"'} ${on && i >= (n - fresh) * 3 ? `class="new" style="--i:${i - (n - fresh) * 3}"` : ''}/>`; }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" ${extra} aria-hidden="true"><defs><linearGradient id="lk-${v.key}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${v.disc[0]}"/><stop offset="1" stop-color="${v.disc[1]}"/></linearGradient></defs><g class="rays">${rays}</g>
<circle cx="120" cy="120" r="87" fill="url(#lk-${v.key})"/><g fill="none" stroke="${v.ink}" stroke-linecap="round" stroke-linejoin="round"><circle cx="120" cy="120" r="80" stroke-width="2"/><g stroke-width="3.400"><path d="M66 104l27-36 16 20 21-34 28 38 9-11 14 23"/><path d="M93 68l-3 12 8 4M130 54l-4 15 10 6"/><path d="M58 119q10-8 21 0t21 0 21 0 21 0 21 0 19 0M68 133q9-7 17 0t17 0 17 0 17 0 17 0 17 0"/></g></g>
<g fill="${v.ink}" text-anchor="middle" font-family="Golos Text,Arial,sans-serif" font-weight="700"><text x="120" y="160" font-size="${name.length > 9 ? 17 : 19}">${name}</text><text x="120" y="179" font-size="14">${full ? dateOf(t) : tt`${n} из ${LAKE_ALL}`}</text></g></svg>`;
}

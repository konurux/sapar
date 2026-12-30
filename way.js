// Игра «Вокруг Иссык-Куля»: 14 станций, старт в Балыкчы. Звёзды дают за мини-игры, золото только на настоящем месте.
import { tt } from './i18n.js';
import { get, set } from './store.js';
import { SHORES, lake, lakeSvg, lakeText } from './lake.js';
import { STAMP, between } from './stamps.js';
import { byId } from './trip.js';
import { LAKE, LEGS, SPOT } from './lake-map.js';

const N = tt`Северный берег`, E = tt`Восточный край`, S = tt`Южный берег`;
export const STOPS = [
  ['balykchy', N, tt`Серебристый чебачок`, tt`Рыбалка`], ['tamchy', N, tt`Капля озера`, tt`Угадай высоту`], ['cholpon', N, tt`Камень с козлом`, tt`Найди пару`], ['semenov', N, tt`Подкова`, tt`Вопросы кочевника`], ['ananyevo', N, tt`Спелое яблоко`, tt`Правда или выдумка`],
  ['tyup', E, tt`Ветка облепихи`, tt`Угадай глубину`], ['pristan', E, tt`Компас`, tt`Вопросы путешественника`], ['karakol', E, tt`Пиала ашлян-фу`, tt`Собери суп`], ['jetioguz', E, tt`Красный бык`, tt`Запомни быков`],
  ['barskoon', S, tt`Фляга с водопада`, tt`Вопросы у водопада`], ['tamga', S, tt`Камень с письменами`, tt`Собери слово`], ['skazka', S, tt`Глиняная башня`, tt`Эхо каньона`], ['kajisay', S, tt`Кристалл соли`, tt`Правда или выдумка`], ['bokonbaevo', S, tt`Перо беркута`, tt`Вопросы беркутчи`]
].map(([id, side, find, game], i) => { const s = SHORES.find(x => x.id === id), p = !s && byId(id); return { id, i, side, find, game, place: byId(id)?.id, name: (s || p)?.name || tt`Боконбаево`, at: (s || p)?.at || [76.9977, 42.1158], near: p ? STAMP[id][3] : 5, spot: SPOT[i], km: LEGS[i][1] }; });
export const MAX = STOPS.length * 3;

export function way() {
  const star = get('way', {}), got = lake().got, gold = Object.fromEntries(STOPS.filter(s => got[s.id]).map(s => [s.id, got[s.id]]));
  const n = STOPS.findIndex(s => !star[s.id]), at = n < 0 ? STOPS.length : n, stars = STOPS.reduce((a, s) => a + (star[s.id] || 0), 0);
  return { star, gold, at, stars, golds: Object.keys(gold).length };
}
export function win(id, n) { const w = get('way', {}), old = w[id] || 0; if (n > old) { w[id] = n; set('way', w); } return old; }
// Станции, возле которых человек стоит сейчас. acc: точность в метрах
export const around = at => STOPS.filter(s => between(at, s.at) <= s.near);

/* Находки: рисунок в круге */
const B = '#0F2F78', R = '#C2304C', G = '#1F6B4A', Y = '#D98E04', W = '#fff', line = (d, c = W, w = 3) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, fill = (d, c) => `<path d="${d}" fill="${c}"/>`;
const ART = {
  dawn: ['#F08A4B', line('M8 40h44M14 48h32', W) + fill('M18 40a12 12 0 0124 0z', '#FFE08A') + line('M30 21v-7M16 27l-5-5M44 27l5-5', '#FFE08A')],
  dusk: ['#3A2F78', fill('M36 10a14 14 0 1010 22 12 12 0 01-10-22z', '#FFE9B0') + line('M8 42q6-5 11 0t11 0 11 0 11 0', '#8FB8F0')],
  balykchy: [B, fill('M10 30q14-16 31 0-17 16-31 0zM38 30l13-9q-4 9 0 18z', '#DCE9EE') + '<circle cx="19" cy="28" r="2.200" fill="#0F2F78"/>' + line('M26 23q4 7 0 14', '#7FA9B6', 2)],
  tamchy: ['#2F6BD0', fill('M30 9q15 18 15 28a15 15 0 01-30 0Q15 27 30 9z', '#E4F5FA') + line('M22 37a8 8 0 008 8', '#2F6BD0')],
  cholpon: ['#5E6C75', fill('M9 42q-3-19 12-27 18-7 27 6 8 13 2 25-22 8-41-4z', '#C9D0D3') + line('M19 40v-9h16v9M35 31l4-5M39 26q0-11-13-9M37 25q1-6-7-6', '#6B3A22')],
  semenov: [G, line('M20 46q-8-9-6-20 3-13 16-13t16 13q2 11-6 20', '#E6ECEE', 8) + ['M17 30h.1', 'M20 21h.1', 'M40 21h.1', 'M43 30h.1'].map(d => line(d, G)).join('')],
  ananyevo: [G, fill('M30 21q-6-5-12-1-7 6-3 18 4 11 11 10 4-2 8 0 7 1 11-10 4-12-3-18-6-4-12 1z', '#F0564F') + line('M30 21q0-7 4-10') + fill('M35 15q7-5 11 0-6 5-11 0z', '#A7D98B')],
  tyup: ['#2C7F58', line('M14 48Q30 34 46 12', '#D9EBC9') + fill('M35 28q9 0 12 7-9 1-12-7zM29 24q-1-9 5-13 3 9-5 13z', '#A7D98B') + [[22, 33], [29, 38], [19, 42], [36, 20], [27, 45]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="5" fill="#FF9F1C"/>`).join('')],
  pristan: [B, '<circle cx="30" cy="30" r="19" fill="#F4E3BD" stroke="#D9A441" stroke-width="4"/>' + fill('M37 17l-3 17-8-8z', R) + fill('M23 43l3-17 8 8z', B)],
  karakol: [R, line('M22 22q-4-5 0-10M31 21q-4-5 0-10M40 22q-4-5 0-10', '#FFC9A3') + fill('M9 28h42q-1 18-15 21H24Q10 46 9 28z', W) + line('M17 34q7 6 13 0t13 0', '#2F6BD0') + line('M14 28q4-4 8 0t8 0 8 0 8 0', '#FFC93C')],
  jetioguz: ['#8E3B22', fill('M10 45V33q2-11 12-12 9-1 14 3 3-5 9-4l5-4q2 6-1 9l1 8q-4 5-9 3l-2 9h-5v-8H20v8z', '#F07A4E') + '<circle cx="45" cy="26" r="1.800" fill="#5A1E0E"/>' + line('M10 34q-4 4-2 9', '#F07A4E')],
  barskoon: ['#2F6BD0', fill('M25 11h10v7q9 4 9 16 0 15-14 15T16 34q0-12 9-16z', '#8A4B22') + fill('M23 9h14v5H23z', '#F4C95D') + line('M23 34q4-4 7 0t7 0M25 41q3-3 5 0t5 0', '#F4E3BD')],
  tamga: ['#4B5A63', fill('M12 47q-5-18 5-30 12-9 24-2 11 12 7 32z', '#D5C6AE') + line('M20 25h20M24 25v8q4 5 8 0v-8M36 25v13M20 42q5-5 10 0t10 0', '#5C4327', 2.6)],
  skazka: [Y, fill('M8 48l5-19 5 5 4-20 6 11 5-14 6 17 5-6 8 26z', '#C4412B') + line('M16 39h28M20 31h20', '#FFC27A', 2.4)],
  kajisay: ['#2B6C8C', fill('M30 9l13 15-13 27-13-27z', '#E9F6FB') + fill('M30 9l13 15H30z', '#B9DDEA') + fill('M17 24h13v27z', '#CDE9F2') + line('M47 12v6M44 15h6', W, 2)],
  bokonbaevo: ['#7A4A1C', fill('M45 9Q50 31 27 43l-9 1 2-9Q26 14 45 9z', '#F4E3BD') + fill('M45 9q2 9-1 17l-9-4 3-9zM30 33l8 3q-5 5-11 7z', '#6B3A22') + line('M13 50Q24 38 39 17', '#C58B4B', 2.4)]
};
const RAYS = Array.from({ length: 20 }, (_, i) => `<path d="M-3.200 -31L0 -38L3.200 -31z" transform="rotate(${i * 18})"/>`).join('');
// on: 0 ещё закрыто, .5 можно играть, 1 найдено в игре, 2 золотая находка
export const findSvg = (id, on) => `<svg class="fnd" viewBox="-39 -39 78 78" aria-hidden="true">${on > 1 ? `<g fill="#F2A900">${RAYS}</g>` : ''}<circle r="31" fill="${on > 1 ? '#F5AE12' : on === 1 ? '#fff' : on ? 'var(--hot)' : 'var(--rim)'}" ${on === 1 ? 'stroke="var(--line)"' : ''}/><circle r="27" fill="${on >= 1 ? ART[id][0] : on ? 'var(--bg)' : 'var(--coin)'}"/>${on >= 1 ? `<g transform="translate(-24 -24) scale(.8)">${ART[id][1]}</g>` : on ? '<path d="M-7 -6a7.500 7.500 0 1110 7q-3 1.500-3 6M0 14v.1" fill="none" stroke="var(--hot)" stroke-width="5" stroke-linecap="round"/>' : '<g fill="none" stroke="var(--key)" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"><rect x="-8" y="-2" width="16" height="12" rx="3"/><path d="M-4.500 -2v-3a4.500 4.500 0 019 0v3"/></g>'}</svg>`;

/* Карта озера */
const PEAK = [[60, 175], [140, 140], [215, 95], [300, 75], [385, 55], [470, 40], [660, 45], [745, 62], [835, 50], [930, 80], [110, 470], [190, 505], [285, 535], [395, 548], [500, 540], [720, 505], [800, 455], [900, 430], [955, 340]];
const LAND = PEAK.map(([x, y], i) => { const k = i % 3 ? 1 : 1.35; return `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-34 18L-8 -20 4 -4 13 -15 36 18z" class="hill"/><path d="M-8 -20L4 -4-3 -2-8 -8-15 -5zM13 -15L21 -4 13 -6 8 -9z" class="snow"/></g>`; }).join('');
const SHORT = { semenov: tt`Семёновка`, skazka: tt`Сказка` }, short = s => SHORT[s.id] || s.name;
// Подписи: сначала текущая станция, потом соседние. Каждая встаёт сверху или снизу, а если места нет, прячется
function labels(at) {
  const cur = STOPS[at % STOPS.length], out = {}, box = STOPS.map(s => [s.spot[0] - 15, s.spot[1] - 15, 30, 30]), hits = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3]; box.push([cur.spot[0] - 36, cur.spot[1] - 74, 72, 60]);
  for (const s of [...STOPS].sort((a, b) => Math.abs(a.i - cur.i) - Math.abs(b.i - cur.i) || b.i - a.i)) for (const y of s === cur ? [36, -22] : [-22, 36]) { const n = short(s).length * 11, r = [s.spot[0] - n / 2, s.spot[1] + y - 17, n, 22]; if (box.some(b => hits(r, b))) continue; box.push(r); out[s.id] = y; break; }
  return out;
}
export function lakeMap(w, live = false) {
  const last = w.at, tag = live ? labels(last) : {}, road = LEGS.map(([d], i) => `<path d="${d}" class="road${i < last ? ' on' : ''}" data-leg="${i}"/>`).join('');
  return `<svg class="lk" viewBox="0 0 1000 576" aria-hidden="true">${LAND}<path d="${LAKE}" class="water"/><g class="foam"><path d="M430 300q12-9 24 0t24 0 24 0M560 260q12-9 24 0t24 0 24 0M600 350q12-9 24 0t24 0 24 0M300 330q12-9 24 0t24 0"/></g><g>${road}</g>${STOPS.map(s => `<g transform="translate(${s.spot})" class="stop ${w.gold[s.id] ? 'gold' : ''} ${s.i < last ? 'on' : s.i === last ? 'now' : ''}" data-s="${s.id}"><circle r="26" fill="transparent"/><circle r="${live ? 13 : 15}" class="dot"/>${live ? `<text y="6">${s.i + 1}</text>${tag[s.id] ? `<text y="${tag[s.id]}" class="nm">${short(s)}</text>` : ''}` : ''}</g>`).join('')}</svg>`;
}
export const roundText = w => w.at >= STOPS.length ? tt`Круг замкнут. Звёзд: ${w.stars} из ${MAX}` : w.at ? tt`Дальше ${STOPS[w.at].name}. Звёзд: ${w.stars} из ${MAX}` : tt`Сыграйте на 14 станциях из дома, а приедете, и находки станут золотыми.`;
export { LEGS };
// Главный штамп целиком: озеро в центре, вокруг 14 станций, сверху рассвет, снизу закат
export function grandSvg(fresh = []) {
  const w = way(), got = lake().got, all = ['dawn', ...STOPS.slice(0, 7).map(s => s.id), 'dusk', ...STOPS.slice(7).map(s => s.id)];
  return `<svg class="grand" viewBox="0 0 400 400" aria-hidden="true"><circle cx="200" cy="200" r="166" fill="none" stroke="var(--off)" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>${lakeSvg('x="70" y="70" width="260" height="260"', CALM ? 0 : fresh.length)}${all.map((id, i) => { const a = i * Math.PI / 8, x = 200 + 166 * Math.sin(a), y = 200 - 166 * Math.cos(a); return `<g ${w.star[id] || STOPS.some(s => s.id === id) ? `data-s="${id}"` : ''} transform="translate(${(x - 30).toFixed(1)} ${(y - 30).toFixed(1)})"><g class="${fresh.includes(id) ? 'pop' : ''}">${findSvg(id, got[id] ? 2 : w.star[id] ? 1 : 0).replace('class="fnd"', 'class="fnd" width="60" height="60"')}</g></g>`; }).join('')}</svg>`;
}
const CALM = globalThis.matchMedia?.('(prefers-reduced-motion:reduce)').matches;

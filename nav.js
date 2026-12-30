// Навигатор: дорога с поворотами от OSRM, где мы на ней, что и когда сказать
import { LANG, dec } from './i18n.js';
import { between } from './stamps.js';
import { keepIn } from './roads.js';

const OSRM = 'https://router.project-osrm.org/route/v1/driving/';
function decode(s) { const out = []; let i = 0, y = 0, x = 0; const next = () => { let r = 0, k = 0, b; do { b = s.charCodeAt(i++) - 63; r |= (b & 31) << k; k += 5; } while (b >= 32); return r & 1 ? ~(r >> 1) : r >> 1; }; while (i < s.length) { y += next(); x += next(); out.push([x / 1e5, y / 1e5]); } return out; }

// Какой это поворот. null: водителю делать ничего не нужно
export function kind({ type, modifier: m = '', exit }) {
  if (type === 'arrive') return 'arrive'; if (/^(depart|exit |notification)/.test(type)) return null;
  if (type === 'roundabout' || type === 'rotary') return 'ring' + (exit || 1);
  if (m === 'uturn') return 'uturn'; const side = /left/.test(m) ? 'left' : /right/.test(m) ? 'right' : ''; if (!side) return null;
  if (type === 'off ramp' || type === 'on ramp') return 'ramp ' + side; if (type === 'fork' || type === 'merge') return type === 'fork' ? 'slight ' + side : null;
  if (/^slight/.test(m)) return type === 'new name' || type === 'continue' ? null : m; return type === 'new name' ? null : m;
}
// Ответ OSRM: одна линия с километрами и секундами, повороты и остановки на ней
export function parse(route, ids) {
  const pts = [], turns = [], stops = []; let km = 0, sec = 0;
  route.legs.forEach((leg, n) => {
    for (const s of leg.steps) {
      const k = kind(s.maneuver); if (k && k !== 'arrive') turns.push({ km, kind: k, name: s.name || s.ref || '', n: turns.length });
      const l = decode(s.geometry), own = l.slice(1).map((p, j) => between(l[j], p)), sum = own.reduce((a, b) => a + b, 0), D = s.distance / 1e3; let d = 0;
      l.forEach((p, j) => { if (j) d += own[j - 1]; const f = sum ? d / sum : 1; if (j || !pts.length) pts.push([p[0], p[1], km + f * D, sec + f * s.duration]); }); km += D; sec += s.duration;
    }
    stops.push({ id: ids[n], km, sec, at: pts.at(-1).slice(0, 2) }); turns.push({ km, kind: 'arrive', id: ids[n], n: turns.length });
  });
  return { pts, turns, stops, km, sec };
}
// Запасной вариант без сети: сохранённая линия маршрута, поворотов в ней нет
export const rough = T => ({ pts: T.pts.map(p => [p[0], p[1], p[2], p[2] / (T.km || 1) * T.min * 60]), turns: T.stops.map((s, n) => ({ km: s.km, kind: 'arrive', id: s.id, n })), stops: T.stops.map(s => ({ id: s.id, km: s.km, sec: s.min * 60 })), km: T.km, sec: T.min * 60, rough: true });
export async function ask(stops, ids, heading) {
  const spots = [stops[0]], own = [0]; for (const p of stops.slice(1)) { spots.push(...keepIn(spots.at(-1), p), p); own.push(spots.length - 1); } // точки, через которые едем не останавливаясь
  const pass = spots.length > stops.length ? '&waypoints=' + own.join(';') : '';
  const get = async tail => { const r = await fetch(OSRM + spots.map(p => p.map(v => v.toFixed(5)).join()).join(';') + '?overview=false&geometries=polyline&steps=true' + pass + tail, { signal: AbortSignal.timeout(15000), referrerPolicy: 'no-referrer' }), j = await r.json(); if (j.code !== 'Ok') throw new Error('OSRM ' + j.code); return parse(j.routes[0], ids); };
  // едем: просим дорогу по ходу движения, а не с разворотом на месте
  if (heading != null) try { return await get('&bearings=' + [Math.round(heading) % 360 + ',60', ...spots.slice(1).map(() => '')].join(';')); } catch (e) { if (!/^OSRM/.test(e.message)) throw e; }
  return get('');
}

const RAD = Math.PI / 180;
export const bearing = ([a, b], [c, d]) => (Math.atan2((c - a) * Math.cos((b + d) / 2 * RAD), d - b) / RAD + 360) % 360;
export const turnBy = (a, b) => ((b - a + 540) % 360) - 180; // на сколько повернуть от a к b, −180…180
// Ближайшее место на дороге. Сначала ищем рядом с прошлым: дорога может проходить тут дважды
export function locate(N, at, last = null) {
  const c = Math.cos(at[1] * RAD), scan = (from, to, far) => { // far: штраф за прыжок по дороге, назад дороже: на пути туда и обратно место иначе перескакивает
    let best = { off: Infinity, w: Infinity };
    for (let i = Math.max(1, from); i < Math.min(N.pts.length, to); i++) { const a = N.pts[i - 1], b = N.pts[i], dx = (b[0] - a[0]) * c, dy = b[1] - a[1], px = (at[0] - a[0]) * c, py = at[1] - a[1], t = Math.min(1, Math.max(0, (px * dx + py * dy) / (dx * dx + dy * dy || 1))), off = Math.hypot(px - t * dx, py - t * dy) * 111.2; const km = a[2] + t * (b[2] - a[2]), w = off + (last ? (km < last.km ? (last.km - km) * far * 20 : (km - last.km) * far) : 0); if (w < best.w - 1e-7) best = { off, w, i, km, sec: a[3] + t * (b[3] - a[3]), at: [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])] }; } return best;
  };
  if (last) { let a = last.i, b = last.i; while (a > 1 && N.pts[a][2] > last.km - .15) a--; while (b < N.pts.length - 1 && N.pts[b][2] < last.km + 2.5) b++; const s = scan(a, b + 1, .05); if (s.off < (N.rough ? 15 : .06)) return s; }
  return scan(1, N.pts.length, .0005);
}
export function pointAt(N, km) { let a = 1, b = N.pts.length - 1; while (a < b) { const m = a + b >> 1; N.pts[m][2] < km ? a = m + 1 : b = m; } const p = N.pts[a - 1], q = N.pts[a], t = Math.min(1, Math.max(0, (km - p[2]) / (q[2] - p[2] || 1))); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; }
export const ahead = (N, km) => { const a = pointAt(N, Math.max(0, km - .005)), b = pointAt(N, Math.min(N.km, km + .03)); return a[0] === b[0] && a[1] === b[1] ? null : bearing(a, b); };
export const nextTurn = (N, km) => N.turns.find(t => t.km > km + .004) || N.turns.at(-1);

// Слова. Голос говорит по правилам языка, на экране короткая подпись
const pl = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c, ORD = ['', 'первый', 'второй', 'третий', 'четвёртый', 'пятый', 'шестой', 'седьмой', 'восьмой'], th = n => n + (['', 'st', 'nd', 'rd'][n] || 'th');
const SAY = {
  ru: {
    do: { left: 'поверните налево', right: 'поверните направо', 'sharp left': 'круто поверните налево', 'sharp right': 'круто поверните направо', 'slight left': 'держитесь левее', 'slight right': 'держитесь правее', 'ramp left': 'съезжайте налево', 'ramp right': 'съезжайте направо', uturn: 'развернитесь' },
    ring: n => `на кольце ${ORD[n] || n + '-й'} съезд`, dist: m => m >= 950 ? `${Math.round(m / 1e3)} ${pl(Math.round(m / 1e3), 'километр', 'километра', 'километров')}` : `${r50(m)} метров`,
    in: (d, t) => `Через ${d} ${t}`, then: t => `, затем сразу ${t}`, go: d => `Дальше прямо ${d}`, near: (d, n) => `Через ${d} вы на месте: ${n}`, here: n => `Вы приехали: ${n}`, start: 'Поехали', again: 'Перестраиваю маршрут'
  },
  en: {
    do: { left: 'turn left', right: 'turn right', 'sharp left': 'turn sharp left', 'sharp right': 'turn sharp right', 'slight left': 'keep left', 'slight right': 'keep right', 'ramp left': 'take the exit on the left', 'ramp right': 'take the exit on the right', uturn: 'make a U-turn' },
    ring: n => `at the roundabout, take the ${th(n)} exit`, dist: m => m >= 950 ? `${Math.round(m / 1e3)} ${Math.round(m / 1e3) === 1 ? 'kilometre' : 'kilometres'}` : `${r50(m)} metres`,
    in: (d, t) => `In ${d}, ${t}`, then: t => `, then ${t}`, go: d => `Go straight for ${d}`, near: (d, n) => `In ${d} you will arrive: ${n}`, here: n => `You have arrived: ${n}`, start: 'Let’s go', again: 'Finding a new route'
  },
  ky: {
    do: { left: 'солго бурулуңуз', right: 'оңго бурулуңуз', 'sharp left': 'солго кескин бурулуңуз', 'sharp right': 'оңго кескин бурулуңуз', 'slight left': 'солураак жүрүңүз', 'slight right': 'оңураак жүрүңүз', 'ramp left': 'солго түшүңүз', 'ramp right': 'оңго түшүңүз', uturn: 'артка бурулуңуз' },
    ring: n => `айланма жолдон ${n}-чыгышка чыгыңыз`, dist: m => m >= 950 ? `${Math.round(m / 1e3)} километр` : `${r50(m)} метр`,
    in: (d, t) => `${d}ден кийин ${t}`, then: t => `, анан дароо ${t}`, go: d => `Мындан ары түз ${d}`, near: (d, n) => `${d}ден кийин жетесиз: ${n}`, here: n => `Жеттиңиз: ${n}`, start: 'Кеттик', again: 'Жолду кайра түзүп жатам'
  }
};
const SHORT = {
  ru: { left: 'Налево', right: 'Направо', 'sharp left': 'Резко налево', 'sharp right': 'Резко направо', 'slight left': 'Держитесь левее', 'slight right': 'Держитесь правее', 'ramp left': 'Съезд налево', 'ramp right': 'Съезд направо', uturn: 'Разворот', ring: n => `Кольцо, ${n}-й съезд` },
  en: { left: 'Turn left', right: 'Turn right', 'sharp left': 'Sharp left', 'sharp right': 'Sharp right', 'slight left': 'Keep left', 'slight right': 'Keep right', 'ramp left': 'Exit left', 'ramp right': 'Exit right', uturn: 'U-turn', ring: n => `Roundabout, ${th(n)} exit` },
  ky: { left: 'Солго', right: 'Оңго', 'sharp left': 'Кескин солго', 'sharp right': 'Кескин оңго', 'slight left': 'Солураак', 'slight right': 'Оңураак', 'ramp left': 'Солго түшүү', 'ramp right': 'Оңго түшүү', uturn: 'Артка бурулуу', ring: n => `Айланма жол, ${n}-чыгыш` }
};
const r50 = m => Math.max(50, Math.round(m / 50) * 50), num = k => +k.slice(4);
export const words = lang => SAY[lang], act = (lang, k) => k.startsWith('ring') ? SAY[lang].ring(num(k)) : SAY[lang].do[k], short = k => k.startsWith('ring') ? SHORT[LANG].ring(num(k)) : SHORT[LANG][k];
export const metres = (km, m, k) => km < .95 ? `${km < .1 ? Math.max(10, Math.round(km * 100) * 10) : Math.round(km * 20) * 50} ${m}` : `${km < 10 ? dec(Math.round(km * 10) / 10) : Math.round(km)} ${k}`;
// Что сказать сейчас. told помнит, что про этот поворот уже говорили: 1 — за два километра, 2 — за пятьсот метров, 4 — на месте
export function prompt(N, km, v, told, lang, nameOf) {
  const t = nextTurn(N, km); if (!t || t.km <= km) return null; const S = SAY[lang], d = (t.km - km) * 1e3, now = Math.max(35, v * 4), was = told.get(t.n) || 0, mark = b => told.set(t.n, was | b), end = t.kind === 'arrive';
  if (d <= now) { if (was & 4) return null; mark(7); if (end) return { text: S.here(nameOf(t.id)), now: true, stop: t.id }; const u = N.turns[t.n + 1]; return { text: up(act(lang, t.kind)) + (u && u.kind !== 'arrive' && u.km - t.km < .15 ? S.then(act(lang, u.kind)) : ''), now: true }; }
  const tell = b => { mark(b); return { text: end ? S.near(S.dist(d), nameOf(t.id)) : S.in(S.dist(d), act(lang, t.kind)) }; };
  if (d <= 525) return d > now * 1.6 && !(was & 2) ? tell(3) : null;
  if (v > 20 && d <= 2150 && d > 1500 && !(was & 1)) return tell(1);
  if (d > 3000 && !N.rough && !told.has('go' + t.n)) { told.set('go' + t.n, 1); return { text: S.go(S.dist(d)), soft: true }; } return null;
}
const up = s => s[0].toUpperCase() + s.slice(1);

// Стрелка поворота
export function arrow(k) {
  const wrap = p => `<svg aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  if (k === 'arrive') return wrap('<path d="M24 43s14-12.500 14-23a14 14 0 10-28 0c0 10.500 14 23 14 23z"/><circle cx="24" cy="20" r="3.500"/>');
  if (k === 'uturn') return wrap('<path d="M34 42V18a9.500 9.500 0 00-19 0v14M7.500 25L15 33l7.500-8"/>');
  if (k.startsWith('ring')) return wrap('<circle cx="24" cy="21" r="9"/><path d="M24 43V30M31 15l8-8M31 6.500h8.500V15"/>');
  const a = ({ left: -90, right: 90, 'sharp left': -135, 'sharp right': 135, 'slight left': -40, 'slight right': 40, 'ramp left': -40, 'ramp right': 40 }[k] || 0) * RAD, L = a ? 17 : 0, y = a ? 25 : 8, X = 24 - Math.sign(a) * 6, x = X + Math.sin(a) * L, Y = y - Math.cos(a) * L * (a ? 1 : 0), h = s => `${(x - Math.sin(a + s) * 10).toFixed(1)} ${(Y + Math.cos(a + s) * 10).toFixed(1)}`;
  return wrap(`<path d="M${X} 43V${y}L${x.toFixed(1)} ${Y.toFixed(1)}M${h(-.75)}L${x.toFixed(1)} ${Y.toFixed(1)}L${h(.75)}"/>`);
}

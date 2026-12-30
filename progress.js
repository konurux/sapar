// Прогресс в файл и обратно. Фото и переписка в файл не попадают.
import { get, set } from './store.js';
import { byId } from './trip.js';
import { TASKS } from './stamps.js';
import { CITY_GAMES } from './surprise.js';
import { RING } from './lake.js';
import { STOPS } from './way.js';
import { PHRASES } from './phrases.js';

const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, arr = v => Array.isArray(v) ? v : [];
const time = t => Number.isFinite(t) && t > 0 && t < Date.now() + 864e5, pick = (o, ok) => Object.fromEntries(Object.entries(obj(o)).filter(([k, v]) => ok(k, v)));
const LAKE = [...RING, 'dawn', 'dusk'], uniq = a => [...new Set(a)], ids = a => uniq(arr(a).filter(x => typeof x === 'string' && byId(x)));
const SAID = new Set(PHRASES.flatMap(x => x[1].map(y => y[0])));
// Из файла берём только то, что узнаём, остальное отбрасываем
const CLEAN = {
  saved: ids,
  trips: a => arr(a).map(t => ({ ids: ids(t?.ids), back: t?.one === true && t.back === true, one: true, ...(time(t?.t) ? { t: t.t } : {}) })).filter(t => t.ids.length).slice(0, 100),
  stamps: o => Object.fromEntries(Object.entries(pick(o, (k, v) => byId(k) && k !== 'issykkul' && v?.gps === true && time(v.t))).map(([k, v]) => [k, { t: v.t, gps: true }])),
  lake: o => pick(o, (k, v) => LAKE.includes(k) && time(v)),
  way: o => pick(o, (k, v) => STOPS.some(s => s.id === k) && [1, 2, 3].includes(v)),
  sur: o => pick(o, (k, v) => k in CITY_GAMES && [1, 2, 3].includes(v)),
  finds: o => pick(o, (k, v) => STOPS.some(s => s.id === k) && time(v)),
  fish: n => Number.isInteger(n) && n >= 0 && n < 100 ? n : 0,
  tasks: o => pick(o, (k, v) => TASKS.some(t => t[0] === k) && time(v)),
  won: o => pick(o, (k, v) => /^[\w.]{1,20}$/.test(k) && time(v)),
  did: o => pick(o, (k, v) => /^[a-z]{1,10}$/.test(k) && Number.isFinite(v) && v >= 0),
  game: n => Number.isInteger(n) && n >= 0 && n <= 10 ? n : 0,
  phrases: a => uniq(arr(a).filter(x => SAID.has(x))),
  ready: a => uniq(arr(a).filter(x => Number.isInteger(x) && x >= 0 && x < 50))
};
// Складываем два прогресса: ничего не теряется, у штампа остаётся более ранняя дата
const early = (a, b) => { const r = { ...a }; for (const k in b) if (!r[k] || (b[k].t ?? b[k]) < (r[k].t ?? r[k])) r[k] = b[k]; return r; };
const JOIN = {
  trips: (a, b) => { const key = t => t.ids.join() + t.back, have = new Set(a.map(key)); return [...a, ...b.filter(t => !have.has(key(t)))]; },
  did: (a, b) => { const r = { ...a }; for (const k in b) r[k] = Math.max(r[k] || 0, b[k]); return r; },
  way: (a, b) => { const r = { ...a }; for (const k in b) r[k] = Math.max(r[k] || 0, b[k]); return r; }, sur: (a, b) => JOIN.way(a, b), fish: Math.max, finds: early,
  game: Math.max, stamps: early, lake: early, tasks: early, won: early
};
const both = (a, b) => uniq([...a, ...b]);
// Метка ловит испорченный или поправленный вручную файл. Это не защита от взлома, она появится только с сервером.
const mark = s => { let a = 0x811c9dc5, b = 0x1b873593; for (const c of 'сапар|' + s) { const x = c.codePointAt(0); a = Math.imul(a ^ x, 16777619); b = Math.imul(b + x, 2654435761) ^ (b >>> 13); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };

export function toFile() {
  const data = Object.fromEntries(Object.keys(CLEAN).map(k => [k, CLEAN[k](get(k, null))])), body = JSON.stringify(data);
  return new File([JSON.stringify({ app: 'sapar', v: 1, t: Date.now(), sum: mark(body), body })], `sapar-${new Date().toLocaleDateString('en-CA')}.json`, { type: 'application/json' });
}
export async function fromFile(f) {
  if (f.size > 1e6) throw new Error('size'); let x, data;
  try { x = JSON.parse(await f.text()); } catch { throw new Error('alien'); }
  if (x?.app !== 'sapar' || typeof x.body !== 'string') throw new Error('alien');
  if (x.v !== 1) throw new Error('newer'); if (mark(x.body) !== x.sum) throw new Error('changed');
  try { data = obj(JSON.parse(x.body)); } catch { throw new Error('changed'); }
  const next = Object.keys(CLEAN).map(k => { const a = CLEAN[k](get(k, null)), b = CLEAN[k](data[k]); return [k, (JOIN[k] || both)(a, b)]; });
  // награды первыми, чтобы старые не праздновались заново
  for (const [k, v] of next.sort((a, b) => (b[0] === 'won') - (a[0] === 'won'))) if (!set(k, v)) throw new Error('full');
}

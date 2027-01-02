// Расчёт поездки: порядок остановок, дни, километры, ссылка
import { tt, dec, LANG } from './i18n.js';
import { PLACES } from './places.js';
import { road, HOME, START, CITIES } from './roads.js';
export { HOME, START, CITIES };
import { GUIDE, TRIPS } from './guide.js';
import { get, set } from './store.js';
import { shut, shutSay } from './fresh.js';
export const byId = id => PLACES.find(p => p.id === id);
export const nameOf = id => id === HOME ? START.name : byId(id).name;
export const plural = (n, a, b, c) => LANG !== 'ru' ? (n === 1 ? a : c) : n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c;
export const days = n => `${n} ${plural(n, tt`день`, tt`дня`, tt`дней`)}`, places = n => `${n} ${plural(n, tt`место`, tt`места`, tt`мест`)}`;
export const hours = m => { const t = m < 30 ? Math.max(1, Math.round(m)) : Math.round(m / 10) * 10, h = Math.floor(t / 60), r = t % 60; return [h && h + (` ${tt`ч`}`), (r || !h) && r + (` ${tt`мин`}`)].filter(Boolean).join(' '); };
export const kms = n => n < 10 ? dec(Math.round(n * 10) / 10) : String(Math.round(n));

// День: до 10 часов вместе с дорогой и прогулками. Ночь на Сон-Куле всегда заканчивает день.
export function plan(ids, back = false) {
  const stops = [], path = [...ids, ...(back ? [HOME] : [])]; let day = 1, used = 0, km = 0, min = 0, from = HOME;
  for (const id of path) {
    const r = road(from, id), stay = id === HOME ? 0 : GUIDE[id].stay, long = stay > 8, need = r.min / 60 + (long ? 2 : stay);
    if (used && used + need > 10) { day++; used = 0; if (stops.length) stops.at(-1).night = true; }
    day += Math.max(0, Math.ceil(r.min / 600 - .15) - 1); used += need; const at = day; if (long) { used = 99; day += (GUIDE[id].nights || 1) - 1; } km += r.km; min += r.min; stops.push({ id, km: r.km, min: r.min, day: at }); from = id;
  }
  return { stops, km, min, days: day };
}
// Люди считают отпуск с дорогой домой, поэтому дни и километры везде показываем с ней. Навигатор ведёт в один конец
export const full = ids => plan(ids, true);
// Готовые поездки на n дней: сначала те, что займут их целиком
export const tours = (n, summer = !isWinter(), shut) => TRIPS.map(t => { const ids = HOME === 'bishkek' ? t.ids : best(t.ids, true), p = full(ids); return { ...t, ids, p, days: p.days, km: p.km }; }).filter(t => t.days <= n && (shut ? !t.ski && !t.ids.some(shut) : (summer ? !t.ski : !t.ids.some(x => GUIDE[x].summer) && (!t.ski || isSki())) && !t.ids.some(x => dry(x)))).sort((a, b) => b.days - a.days);
// Самый короткий порядок объезда (точный перебор до одиннадцати мест, дальше ближайший сосед и развороты)
export function best(ids, back = false) {
  const n = ids.length; if (n < 2) return [...ids]; if (n > 11) return rough(ids, back); const d = (a, b) => road(a, b).min, full = (1 << n) - 1, C = Array.from({ length: 1 << n }, () => Array(n).fill(Infinity)), F = C.map(() => Array(n).fill(-1));
  ids.forEach((a, i) => C[1 << i][i] = d(HOME, a));
  for (let m = 1; m <= full; m++) for (let i = 0; i < n; i++) if (C[m][i] < Infinity) for (let j = 0; j < n; j++) if (!(m & 1 << j)) { const v = C[m][i] + d(ids[i], ids[j]), k = m | 1 << j; if (v < C[k][j]) { C[k][j] = v; F[k][j] = i; } }
  let e = 0, b = Infinity; ids.forEach((a, i) => { const v = C[full][i] + (back ? d(a, HOME) : 0); if (v < b) { b = v; e = i; } });
  const out = []; for (let m = full, i = e; i >= 0;) { out.unshift(ids[i]); const p = F[m][i]; m ^= 1 << i; i = p; } return out;
}
function rough(ids, back) {
  const d = (a, b) => road(a, b).min, len = a => d(HOME, a[0]) + a.slice(1).reduce((s, x, i) => s + d(a[i], x), 0) + (back ? d(a.at(-1), HOME) : 0), left = [...ids], out = [];
  for (let from = HOME; left.length; from = out.at(-1)) { left.sort((a, b) => d(from, a) - d(from, b)); out.push(left.shift()); }
  for (let go = true, cur = len(out), res = out; ;) { go = false; for (let i = 0; i < res.length - 1; i++) for (let j = i + 1; j < res.length; j++) { const t = [...res.slice(0, i), ...res.slice(i, j + 1).reverse(), ...res.slice(j + 1)], v = len(t); if (v < cur - .5) { res = t; cur = v; go = true; } } if (!go) return res; }
}
export const title = ids => TRIPS.find(t => t.ids.join() === ids.join())?.name || (ids.length < 4 ? ids.map(nameOf).join(', ') : tt`${nameOf(ids[0])}, ${nameOf(ids[1])} и ещё ${ids.length - 2}`);
export const pack = (ids, back) => ids.join(',') + (back ? ',back' : '');
export function unpack(s) { const a = decodeURIComponent(s || '').split(','); return { ids: [...new Set(a.filter(id => byId(id)))], back: a.includes('back') }; }
// Маршрут, который собирали последним. Старые черновики были с дорогой домой по умолчанию: теперь путь в один конец
export const draft = () => { const r = get('route', null); return { ids: (r?.ids || []).filter(byId), back: !!(r?.one && r.back) }; };
// Старые сохранённые поездки шли с дорогой домой, хотя о ней никто не просил
{ const l = get('trips', []); if (Array.isArray(l) && l.some(t => t && !t.one)) set('trips', l.map(t => t && !t.one ? { ...t, back: false, one: true } : t)); }
export const isPeak = (d = new Date()) => { const t = (d.getMonth() + 1) * 100 + d.getDate(); return t >= 1226 || t <= 112; }; // новогодние цены лыжной базы: 26 декабря – 12 января
export const isSki = (d = new Date()) => [11, 0, 1, 2].includes(d.getMonth()); // подъёмники у Каракола: обычно с декабря по март
// Затопленный лес стоит в воде только в апреле и мае: в другое время сами его не предлагаем
const noSpring = (id, d = new Date()) => !!GUIDE[id]?.spring && ![3, 4].includes(d.getMonth());
export const dry = (id, d) => noSpring(id, d) || shut(id, d); // сейчас ехать незачем: лес на суше или место закрыл хозяин
export const DRY = tt`Лес стоит в воде только в апреле и мае. В другое время деревья там на суше.`;
export const dryWhy = ids => [...ids.filter(id => shut(id)).map(id => `${nameOf(id)}: ${shutSay(id)}`), ...(ids.some(id => noSpring(id)) ? [DRY] : [])].join(' ');
export const isWinter = (d = new Date()) => { const t = (d.getMonth() + 1) * 100 + d.getDate(); return t < 615 || t > 915; };

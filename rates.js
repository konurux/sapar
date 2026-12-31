// Курс валют: один на «Деньги» и Акыла. Без сети берём последний сохранённый.
import { get, set } from './store.js';
const CODES = ['USD', 'EUR', 'RUB', 'KZT', 'CNY', 'GBP'];
const SAYS = { USD: 'usd|доллар\\S*|бакс\\S*|dollars?|bucks', EUR: 'eur|евро|euros?', RUB: 'rub|рубл\\S*|rubles?', KZT: 'kzt|тенге|tenge' };
export const saved = () => get('rates', null);
export async function rates(ms = 9000) {
  const R = saved(); if (R && Date.now() - R.got < 432e5) return R;
  const r = await fetch('https://open.er-api.com/v6/latest/USD', { signal: AbortSignal.timeout(ms) }), j = await r.json(); if (j.result !== 'success') throw Error('rates');
  const N = { r: Object.fromEntries(['KGS', ...CODES].map(c => [c, j.rates[c]])), t: j.time_last_update_unix * 1000, got: Date.now() }; set('rates', N); return N;
}
// «150 usd» в подготовленной строке: сколько, какая валюта и сколько это в сомах. som пустой, если курса ещё нет
export function foreign(s) {
  for (const c in SAYS) { const m = s.match(RegExp(` (\\d{1,3}(?: \\d{3})+|\\d+)( ?(?:тыс\\S*|k|к|т|thousand))? ?(?:${SAYS[c]}) `)); if (!m) continue; const n = +m[1].replace(/ /g, '') * (m[2] ? 1000 : 1), R = saved(), k = R?.r?.KGS / R?.r?.[c]; return { n, c, text: m[0], som: k > 0 ? Math.round(n * k / 100) * 100 : 0 }; }
  return null;
}
// Перед ответом на вопрос с валютой узнаём курс, но долго не ждём
export const readyFor = s => foreign(s) ? rates(3000).catch(() => null) : null;

// Ночёвки и примерная цена поездки. Цены за человека сверены 30.12.2026 по двум путеводителям, человек меняет их в «Деньгах».
import { tt, LOC } from './i18n.js';
import { GUIDE } from './guide.js';
import { full, byId, days, kms, HOME, isSki, isPeak } from './trip.js';
import { get } from './store.js';

export const NIGHT = 1400, FOOD = 900, FUEL = 89, LITRES = 10, FEE = { alaarcha: 250 };
// Лыжный день: дневной ски-пасс в пятницу–понедельник, карта подъёмника, самый простой прокат. С сайта базы, до 31.03.2027. С 26 декабря по 12 января пасс дороже
const skiDay = () => (isPeak() ? 2300 : 2000) + 300 + 900;
export const isSkiTrip = ids => isSki() && ids.length === 2 && ids.includes('karakol') && ids.includes('karakolgorge');
export const PRICES = [['Kyrgyzstan Guides', 'https://kyrgyzstanguides.com/kyrgyzstan-travel-budget/'], ['KG Nomad', 'https://kgnomad.com/blog/kyrgyzstan-budget-breakdown/']];
export const num = (n, d = 0) => n.toLocaleString(LOC, { maximumFractionDigits: d }), val = s => parseFloat(String(s ?? '').replace(/\s/g, '').replace(',', '.')) || 0;
const own = (v, d) => String(v ?? '').trim() === '' ? d : val(v);
export const budget = () => ({ cur: 'USD', a: 100, l: LITRES, fuel: FUEL, night: '', food: '', men: 2, ...get('budget', {}) });
export function cost(ids, b = budget()) {
  const p = full(ids), men = Math.max(1, Math.round(val(b.men))), night = own(b.night, NIGHT * men), food = own(b.food, FOOD * men), nights = p.days - 1;
  const rows = [[tt`Бензин на машину`, p.km * val(b.l) / 100 * val(b.fuel), tt`${kms(p.km)} км`], [tt`Ночёвки`, nights * night, nights ? `${nights} × ${num(night)}` : tt`не нужны`], [tt`Еда`, p.days * food, days(p.days)], ...ids.filter(x => FEE[x]).map(x => [tt`Вход, ${byId(x).name}`, FEE[x] * men, `${men} × ${FEE[x]}`]), ...(isSkiTrip(ids) ? [[tt`Ски-пасс и прокат на день`, skiDay() * men, `${men} × ${num(skiDay())}`]] : [])];
  const all = rows.reduce((a, r) => a + r[1], 0); return { p, men, rows, all, each: all / men, about: num(Math.max(100, Math.round(all / men / 100) * 100)) };
}

// Где ночевать, если день закончился в этом месте: ближайшее село или город с жильём
const T = { chp: tt`Чолпон-Ата`, bish: tt`Бишкек`, kar: tt`Каракол`, yurt: tt`юрта`, home: tt`гостевой дом` }, SLEEP = {
  issykkul: T.chp, cholpon: T.chp, saltlake: tt`Боконбаево`, ruhordo: T.chp, petro: T.chp, semenov: T.chp, tamchy: tt`Тамчы`, balykchy: tt`Балыкчы`, boom: tt`Балыкчы`, konorchek: tt`Балыкчы`, burana: tt`Токмок`, kegety: tt`Токмок`, issykata: tt`Иссык-Ата`, chonkemin: tt`село в Чон-Кемине`,
  karakol: T.kar, trinity: T.kar, pristan: T.kar, karakolgorge: T.kar, jetioguz: T.kar, santash: T.kar, altynarashan: tt`Алтын-Арашан`, alakul: [tt`лагерь в горах`, tt`палатка`],
  skazka: tt`Каджи-Сай`, barskoon: tt`Тамга`, tamgatash: tt`Тамга`, kajisay: tt`Каджи-Сай`, bosteri: T.chp, malbazaar: T.kar, juuku: tt`Тамга`, bokonbaevo: tt`Боконбаево`, sonkul: [tt`Сон-Куль`, T.yurt], tashrabat: [tt`Таш-Рабат`, T.yurt], kolsuu: [tt`долина у Кёль-Суу`, T.yurt], tulparkul: [tt`Тулпар-Куль`, T.yurt],
  toktogul: tt`Токтогул`, suusamyr: tt`Суусамыр`, sarychelek: tt`село Аркыт`, arslanbob: tt`Арсланбоб`, uzgen: tt`Узген`, sulayman: tt`Ош`, manasordo: tt`Талас`, beshtash: tt`Талас`, madygen: tt`Баткен`, dangi: tt`Ош`, alay: tt`Сары-Могол`, suyab: tt`Токмок`, shamshy: tt`Токмок`, balastan: tt`Талас` };
export const sleep = id => { const s = SLEEP[id] || (byId(id).city || ['alaarcha', 'atabeyit', 'alamedingorge', 'belogorka', 'chunkurchak', 'kashkasuu', 'koltor', 'les', 'rotfront', 'tuyuk'].includes(id) ? T.bish : byId(id).name); return Array.isArray(s) ? s : [s, s === T.bish && HOME === 'bishkek' ? '' : T.home]; };

// План по дням: [{ day, stops, km, min, night }]. Дорога домой всегда в плане; если переезд дольше дня, ночь проходит в пути
export function schedule(ids) {
  const p = full(ids), out = []; p.stops.forEach((s, i) => { s.i = i; });
  for (let day = 1; day <= p.days; day++) {
    const stops = p.stops.filter(s => s.day === day), last = p.stops.filter(s => s.day <= day).at(-1), next = p.stops.find(s => s.day > day);
    const road = !last || (next && next.min > 690 && day > last.day + (GUIDE[last.id]?.nights || 1) - 1);
    out.push({ day, stops, km: stops.reduce((a, s) => a + s.km, 0), min: stops.reduce((a, s) => a + s.min, 0), at: last?.id, night: day === p.days ? null : road ? [tt`по дороге`, T.home, 1] : sleep(last.id), same: !stops.length && !road });
  }
  return { ...p, list: out };
}

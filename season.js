// Что горячее сейчас: места по дате. Периоды взяты из строк «Сезон» в guide.js, новое сначала подтверждать там
import { tt, dayMonth, monthOf } from './i18n.js';
import { byId, dry, HOME } from './trip.js';
import { road } from './roads.js';
import { GUIDE } from './guide.js';
import { hotEdit, shut, shutSay, news } from './fresh.js';
import { src } from './winter.js';
// День в Кыргызстане, где бы ни был человек
export const today = (now = new Date()) => { const [y, m, d] = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Bishkek' }).split('-').map(Number); return new Date(y, m - 1, d, 12); };
const num = d => (d.getMonth() + 1) * 100 + d.getDate(), inside = (t, a, b) => a <= b ? t >= a && t <= b : t >= a || t <= b;

// Когда место открыто. Вне этих дат дорогу закрывает снег или там почти ничего не работает
const OPEN = { sonkul: [615, 915], tashrabat: [601, 930], sarychelek: [501, 1031], kolsuu: [615, 915], altynarashan: [601, 930], tulparkul: [625, 905], alakul: [701, 905], santash: [501, 1031], beshtash: [601, 915], belogorka: [515, 831], koltor: [601, 930], karashoro: [501, 1031], alay: [615, 915], shamshy: [501, 1031], tuyuk: [601, 930], bosteri: [620, 905] };
for (const n of news) if (n.summer) OPEN[n.id] = [601, 930];
export const off = (id, d = today()) => dry(id, d) || !!OPEN[id] && !inside(num(d), ...OPEN[id]);

// с, по, место, вес (3 бывает только в эти недели, 2 лучшее время, 1 просто хорошо), род занятия, почему сейчас
const HOT = [
  [1201, 331, 'kashkasuu', 3, 'ski', tt`Лыжный сезон, база недалеко от Бишкека`],
  [1201, 331, 'chunkurchak', 2, 'ski', tt`Лыжный сезон, прокат есть на месте`],
  [1201, 331, 'karakolgorge', 3, 'ski2', tt`Лыжный сезон в горах над Караколом`],
  [1101, 430, 'issykata', 2, 'warm', tt`Бассейн с горячей водой среди гор`],
  [1101, 430, 'alamedingorge', 2, 'warm', tt`Греться в Тёплых ключах`],
  [1101, 430, 'cholpon', 2, 'warm2', tt`Горячие бассейны у озера`],
  [1101, 1130, 'karakol', 2, 'warm2', tt`Рядом горячие источники`],
  [1201, 331, 'karakol', 2, 'warm2', tt`Днём лыжи, вечером горячие источники`],
  [1201, 228, 'bokonbaevo', 3, 'show', tt`Зимой здесь охотятся с беркутами`],
  [1101, 331, 'alaarcha', 1, 'walk', tt`Снежные горы рядом с городом, нужна тёплая обувь`],
  [1101, 331, 'opera', 1, 'town', tt`Тёплый вечер в холода, спектакли по афише`],
  [1101, 331, 'museum', 1, 'town', tt`Хорошо в холодный день`],
  [401, 531, 'les', 3, 'bloom', tt`Деревья стоят в воде только в апреле и мае`],
  [501, 630, 'jetioguz', 3, 'bloom2', tt`В долине цветут маки`],
  [401, 514, 'kashkasuu', 2, 'green', tt`Склоны уже зелёные`],
  [515, 630, 'chunkurchak', 2, 'green', tt`В горах цветы`],
  [401, 531, 'oak', 1, 'town', tt`Свежая зелень в центре города`],
  [401, 531, 'erkindik', 1, 'town', tt`Лучшее время для прогулок`],
  [501, 614, 'barskoon', 2, 'fall', tt`Весной воды в водопадах больше всего`],
  [320, 614, 'konorchek', 2, 'canyon', tt`В каньоне ещё не жарко`],
  [401, 614, 'skazka', 2, 'canyon', tt`Тепло и мало людей, выбирайте сухой день`],
  [320, 531, 'sulayman', 2, 'south', tt`В Оше тепло, но ещё не жарко`],
  [320, 531, 'madygen', 1, 'south', tt`Пока нет летней жары`],
  [320, 531, 'dangi', 1, 'south', tt`Пока нет летней жары`],
  [501, 614, 'chonkemin', 2, 'walk', tt`Долина открыта для прогулок`],
  [505, 509, 'victory', 3, 'day', tt`9 мая здесь собирается весь город`],
  [615, 915, 'sonkul', 3, 'high', tt`Дорога открыта, на берегу стоят юрты`],
  [701, 905, 'alakul', 3, 'high2', tt`Снег на перевале сошёл, можно идти`],
  [625, 905, 'tulparkul', 3, 'high', tt`Стоят юрты с видом на пик Ленина`],
  [615, 915, 'kolsuu', 2, 'high2', tt`Сюда едут только летом`],
  [615, 915, 'altynarashan', 2, 'walk', tt`Дорога открыта, внутри горячие купальни`],
  [615, 915, 'koltor', 2, 'walk', tt`Тропа без снега, озеро бирюзовое`],
  [615, 831, 'cholpon', 3, 'swim', tt`Пляжный сезон, жильё бронируйте заранее`],
  [701, 831, 'issykkul', 3, 'swim', tt`Вода теплее всего за год`],
  [615, 914, 'kajisay', 2, 'swim', tt`Купаться на южном берегу`],
  [615, 831, 'saltlake', 2, 'swim', tt`Лежать на солёной воде`],
  [615, 831, 'beshtash', 2, 'high', tt`Лучшее время для горного озера`],
  [615, 831, 'belogorka', 1, 'fall', tt`Прохлада у водопада`],
  [701, 831, 'kegety', 1, 'fall', tt`Лучшие месяцы для озера над водопадом`],
  [701, 1031, 'alamedin', 2, 'town', tt`Больше всего фруктов за год`],
  [901, 915, 'cholpon', 3, 'swim', tt`Бархатный сезон, вода ещё тёплая`],
  [920, 1031, 'arslanbob', 3, 'bloom', tt`Осенью собирают орехи, точные недели спросите`],
  [925, 1031, 'oak', 2, 'bloom2', tt`Дубы желтеют`],
  [901, 1031, 'konorchek', 2, 'canyon', tt`Жара спала, в каньоне хорошо`],
  [901, 1031, 'skazka', 2, 'canyon', tt`Не жарко и мало людей`],
  [916, 1031, 'jetioguz', 2, 'walk', tt`Тихо, дорога ещё открыта`],
  [916, 1031, 'barskoon', 2, 'fall', tt`Последние тёплые недели`],
  [916, 1031, 'chonkemin', 1, 'walk', tt`Последние тёплые недели`],
  [910, 1110, 'sulayman', 2, 'south', tt`Жара на юге спала`],
  [910, 1031, 'dangi', 1, 'south', tt`Жара на юге спала`],
  [910, 1031, 'uzgen', 1, 'south', tt`Жара на юге спала`],
  [915, 1031, 'erkindik', 1, 'town', tt`Лучшее время для прогулок`]];
// Долгие походы: 1 на целый день, 2 на несколько дней или в погранзону
export const HIKE = { alakul: 2, kolsuu: 2, koltor: 1, tuyuk: 1 };
export const WHEN = [['now', tt`Сейчас`], ['spring', tt`Весной`], ['summer', tt`Летом`], ['autumn', tt`Осенью`], ['winter', tt`Зимой`]];
const SHORT = ['les', 'jetioguz', 'bokonbaevo', 'alakul', 'tulparkul', 'sonkul', 'arslanbob', 'issykkul']; // ждать придётся год: предупреждаем за две недели
const left = (d, b) => { const e = new Date(d.getFullYear(), Math.floor(b / 100) - 1, b % 100, 12); if (e < d) e.setFullYear(e.getFullYear() + 1); return Math.round((e - d) / 864e5); };

// По понедельникам музей и бассейн в Иссык-Ате закрыты. Сначала вес, потом дорога. Равные места меняются день ото дня, одного рода не больше одного, пока есть другие
export function hot(d = today(), n = 8) {
  const t = num(d), w = d.getDay(), day = Math.floor(d / 864e5);
  const list = HOT.filter(h => inside(t, h[0], h[1]) && !off(h[2], d) && !(w === 1 && ['museum', 'issykata'].includes(h[2]))).map(([, b, id, v, kind, why], i) => ({ id, v, kind, why, last: SHORT.includes(id) && left(d, b) < 14, score: v * 100 - Math.min(road(HOME, id).min, 720) / 6 + (day * 7 + i * 13) % 30 }));
  if (w > 4) list.push({ id: 'malbazaar', v: 2, kind: 'day', why: w === 5 ? tt`В это воскресенье торги, приезжайте к утру` : tt`Завтра воскресенье, торги с самого утра`, score: 130 });
  list.sort((a, b) => b.score - a.score); const seen = new Set(), one = [], more = [];
  for (const x of list) (seen.has(x.kind) ? more : one).push(x), seen.add(x.kind);
  const { top, hide } = hotEdit(), all = [...one, ...more].filter(x => !hide.includes(x.id)), up = top.map(id => all.find(x => x.id === id)).filter(Boolean);
  return [...up, ...all.filter(x => !up.includes(x))].slice(0, n).map(x => ({ ...x, p: byId(x.id) }));
}
const era = t => t >= 1201 || t <= 331 ? tt`Время лыж и горячих источников.` : t < 615 ? tt`Горы зеленеют, в каньонах ещё не жарко.` : t < 901 ? tt`Время пляжей, высоких озёр и юрт.` : t < 1101 ? tt`Жара спала, людей стало меньше.` : tt`В горах снег, самое время греться в источниках.`;
export const mood = (d = today()) => `${tt`Сегодня ${dayMonth(d)}.`} ${era(num(d))}`;
export const hotBox = (far, d = today()) => `<h2>${tt`Горячее сейчас`}</h2><p class="mut">${mood(d)}</p><div class="strip">${hot(d).map(x => `<a class="tile" href="place.html#${x.id}"><span class="hp"><img src="${src(x.id, 's/')}" alt="">${x.last ? `<em>${tt`Скоро закончится`}</em>` : ''}</span><b>${x.p.name}</b><span>${x.why}</span><small>${far(x.p)}</small></a>`).join('')}</div>`;

// Вопросы Акылу о сезоне. Слова приходят без ё, ө, ү, ң, на любом из трёх языков
const MONTHS = [/ (январ|january)/, / (феврал|february)/, / (март|in march |march )/, / (апрел|april)/, / (ма[йяе] |майда|in may )/, / (июн|june)/, / (июл|july)/, / (август|august)/, / (сентябр|september)/, / (октябр|october)/, / (ноябр|november)/, / (декабр|december)/];
const SEASONS = [[/ (зимой|кышында|кышкысын|in (the )?winter) /, 0], [/ (весной|жазында|in (the )?spring) /, 4], [/ (летом|жайында|жайкысын|in (the )?summer) /, 6], [/ (осенью|кузундо|in (the )?(autumn|fall)) /, 9]];
const NOW = / (сейчас|сегодня|завтра|щас|now|today|tomorrow|азыр|бугун|эртен) /;
// Для опроса на главной: «сейчас» или время года
export const seasonAt = k => k === 'now' ? { at: iso(today()), by: 'now' } : when(` in ${k} `);
const midOf = (m, now) => { const d = new Date(now.getFullYear() + (m < now.getMonth() ? 1 : 0), m, 16, 12); d.setDate(16 + (10 - d.getDay()) % 7); return d; };
// Какой день имеют в виду: сейчас, завтра, «10 мая», месяц или время года. Для месяца берём среду в середине: без рынков и выходных
// Дата для плана: «3 дня в мае», «10 мая на выходные», «летом». У времени года берём середину
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function when(s, now = today()) {
  if (MONTHS.some(r => r.test(s))) { const x = dayOf(s, now); return { at: iso(x.d), by: /\d/.test(x.head) ? 'day' : 'month' }; }
  const y = [[/ (летом|summer|жайында|жайкысын) /, 6, 'summer'], [/ (зимой|winter|кышында|кышкысын) /, 0, 'winter'], [/ (весной|жазында|in (the )?spring) /, 4, 'spring'], [/ (осенью|кузундо|in (the )?(autumn|fall)) /, 9, 'autumn']].find(x => x[0].test(s));
  return y ? { at: iso(midOf(y[1], now)), by: y[2] } : null;
}
function dayOf(s, now) {
  const mid = m => midOf(m, now);

  const m = MONTHS.findIndex(r => r.test(s)); if (m >= 0) { const n = +(s.match(/ ([12]?\d|3[01]) (январ|феврал|март|апрел|ма[йя]|июн|июл|август|сентябр|октябр|ноябр|декабр)/) || [])[1]; if (!n) return { d: m === now.getMonth() ? now : mid(m), head: monthOf(mid(m)) + '.' }; const d = new Date(now.getFullYear(), m, n, 12); if (d < now) d.setFullYear(d.getFullYear() + 1); return { d, head: dayMonth(d) + '.' }; }
  const y = SEASONS.find(x => x[0].test(s)); if (y) return { d: mid(y[1]), head: '' };
  if (/ (завтра|tomorrow|эртен) /.test(s)) { const d = new Date(now); d.setDate(d.getDate() + 1); return { d, head: tt`Завтра ${dayMonth(d)}.` }; }
  return NOW.test(s) ? { d: now, head: tt`Сегодня ${dayMonth(now)}.`, now: true } : null;
}
const HOT_ASK = / по сезону|какой (сейчас |сегодня )?сезон|что (сейчас |сегодня )?в сезоне| сезонн| горяч\S* (сейчас|сегодня|мест|направлен)|(сейчас|сегодня|что) (самое )?горяче(е|го) |in season|what season|hot (right )?now|мезгилге|кайсы мезгил|азыр эмне кызык/;
const GO = / куда | что (мож\S* )?(посмотреть|посетить|интересн|посовет)| где (сейчас )?(лучше|хорошо|красиво|интересно)|посовет| where |what (to|can i|should i) (see|visit|do)|recommend| кайда | эмне (кор|кыл)|кайсы жер/;
const OTHER = / (дн(я|ей|и)|день|выходн\S*|недел\S*|days?|weekend|week|кун|кунго|кундо|кундук|вечер\S*|ноч\S*|tonight) |маршрут|поезд(ку|к[аи]) |погод|weather|аба ырай|сколько|цен[аыу]|стоит |price|cost|канча|баасы|источник|бассейн|hot spring|булак|лыж|ski|купа|swim|пляж|beach|сууга|дет(и|ьми|ям|ей) |ребен|kids|child|балдар|поесть|покушать|кафе|eat |ночев|гостиниц|hotel| бишкек|город|city|шаар| ош[еа]? | osh | юг|south|нарын|naryn|талас|talas|баткен|batken|чуй|chuy|джалал|jalal|взять|надеть|wear|ехать до|добра|доехать|how to get/;
const KINDS = [[/ гор(ы|ах|у) |ущел| mountain| тоо(го|лор\S*)? /, 'Горы'], [/ озер| lake| кол(го|дор\S*) /, 'Озёра'], [/каньон|canyon|капчыгай/, 'Каньоны']];
const CAN = /можно ли|стоит ли|есть смысл|нормально ли|не рано|не поздно|успе(ю|ем)|открыт|закрыт|сезон|can (i|we)|worth|good time|is it open|is .* open|болобу|ачыкпы|мезгил/;
export function seasonAsk(s, ids, now = today()) {
  const at = dayOf(s, now) || (HOT_ASK.test(s) ? { d: now, head: tt`Сегодня ${dayMonth(now)}.`, now: true } : null); if (!at) return null;
  if (ids.length === 1) { // одно место: сезон там или нет
    const id = ids[0], p = byId(id), only = s.trim().split(' ').length < 5 && !/погод|weather|аба|цен|price|ехать|дорог/.test(s), w = hot(at.d, 99).find(x => x.id === id), no = off(id, at.d);
    if (!CAN.test(s) && !only || / (музе|museum|час|во сколько|утр|вечер)/.test(s) || /погод|weather|аба ырай|сколько|цен[аыу]|price|канча|взять|надеть/.test(s) || !no && !w && !OPEN[id]) return null;
    return { say: [`${p.name}. ${at.head} ${shut(id, at.d) ? shutSay(id, at.d) : no ? tt`Это не сезон для поездки туда.` : tt`Время подходящее.`}`, !no && w ? w.why + '.' : '', GUIDE[id].season, no && at.now ? tt`Сейчас по сезону: ${hot(now, 3).map(x => x.p.name).join(', ')}.` : ''].filter(Boolean), cards: [id, ...(no && at.now ? hot(now, 3).map(x => x.id) : [])], season: true };
  }
  if (ids.length || OTHER.test(s) || !HOT_ASK.test(s) && !GO.test(s)) return null;
  const kind = KINDS.find(k => k[0].test(s))?.[1], l = hot(at.d, 99).filter(x => !kind || x.p.kind === kind).slice(0, 4); if (!l.length) return null;
  return { say: [`${at.head} ${era(num(at.d))}`.trim(), ...l.map(x => `${x.p.name}, ${x.p.dist}. ${x.why}.`)], cards: l.map(x => x.id), season: true, near: true, ...(at.now ? { link: [tt`Горячее сейчас`, 'places.html'] } : {}) };
}

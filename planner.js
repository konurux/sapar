// Планировщик Акыла: разбирает просьбу целиком, помнит условия поездки и собирает план по дням с расходами.
// Цены сверены 31.12.2026: дорога до Ала-Арчи и Бураны, автобусы Бишкека, средний чек кафе по 2ГИС. Входы берём по верхней известной цене.
import { tt, dayMonth, monthOf, lc, LANG } from './i18n.js';
import { PLACES, areaOf } from './places.js';
import { GUIDE } from './guide.js';
import { road } from './roads.js';
import { byId, nameOf, full, tours, best, days, hours, kms, isWinter, isSki, dry, dryWhy, HOME } from './trip.js';
import { shut as closed, shutSay } from './fresh.js';
import { num, schedule, budget, val, NIGHT, FOOD } from './cost.js';
import { bus, som } from './transit.js';
import { foreign } from './rates.js';
import { SKI, skiSay } from './ski.js';
import { off, hot, when, HIKE } from './season.js';
export { seasonAt } from './season.js';

// Когда едут. Без даты считаем, что сейчас или просто летом, зимой. С датой смотрим сезон каждого места на этот день
const dateOf = t => new Date(t.at + 'T12:00:00'), warm = t => t.at ? ![10, 11, 0, 1, 2].includes(dateOf(t).getMonth()) : t.summer ?? !isWinter();
const shut = (t, summer, id) => t.at ? off(id, dateOf(t)) : dry(id) || (!summer && !!GUIDE[id].summer);
const peaks = t => t.at ? hot(dateOf(t), 99) : [], peak = (l, id) => Math.max(0, ...l.filter(x => x.id === id).map(x => x.v));
const atName = t => !t.at ? '' : t.by === 'spring' ? tt`весна` : t.by === 'autumn' ? tt`осень` : t.by === 'summer' ? tt`лето` : t.by === 'winter' ? tt`зима` : ['day', 'now'].includes(t.by) ? dayMonth(dateOf(t)) : LANG === 'en' ? monthOf(dateOf(t)) : lc(monthOf(dateOf(t)));

const N = { один: 1, одна: 1, одну: 1, одного: 1, два: 2, две: 2, двух: 2, три: 3, трех: 3, четыре: 4, четырех: 4, пять: 5, пяти: 5, шесть: 6, семь: 7, восемь: 8, девять: 9, десять: 10, one: 1, a: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, ten: 10, бир: 1, эки: 2, уч: 3, торт: 4, беш: 5, алты: 6, жети: 7, он: 10 };
const NW = Object.keys(N).join('|'), DAY = '(?:день|денек|денечек|дня|дней|дн|суток|сутки|days?|кун\\S*)', n1 = x => x === undefined ? 1 : +x || N[x] || 1;
const R = s => new RegExp(s);
const WANT = {
  mountain: / гор(ы|ам|ах|у|а|ную|ные|ной) |поход|треккинг|ущель|mountain| hik|trek|gorge| тоо(го|лор\S*|)? /, lake: / озер|купа(т|л)|пляж|иссык|[иы]с+[ыи]к ?к| lakes? |beach|swim|чомул| кол(го|дор\S*) /, history: /истори|древн|крепост|музе|histor|museum|ancient|тарых/,
  city: / парк(и|ам|ов) |архитектур|по городу|city walk|шаарды/, bazaar: /базар|рынок|рынк|bazaar|market/, canyon: /каньон|canyon/, food: /кухн|поесть|покушать|блюд|вкусн| еда |кафе|food|cuisine| eat |dishes|тамак/,
  view: /красив|живописн|природ|пейзаж|фотограф|beautiful|scenic|nature|landscape|кооз|табият/, ski: /лыж|сноуборд| ski|snowboard/, odd: /необычн|нетурист|мало (людей|турист)|уедин| тих(о|ое|ие) |unusual|beaten|hidden|quiet|озгочо|адаттан тыш/ };
const KINDS = { mountain: ['Горы'], lake: ['Озёра', 'Пляжи'], history: ['История', 'Музеи'], city: ['Парки', 'Сцена'], bazaar: ['Базары'], canyon: ['Каньоны'], museum: ['Музеи'], view: ['Горы', 'Озёра', 'Каньоны'], food: ['Базары'] };
const ODD = ['kajisay', 'saltlake', 'tamgatash', 'bokonbaevo', 'chonkemin', 'boom', 'juuku', 'madygen', 'santash', 'kegety', 'alamedingorge', 'belogorka', 'tokmok', 'koltor', 'chunkurchak', 'kashkasuu', 'les', 'konorchek', 'orlovka', 'rotfront', 'suyab', 'shamshy', 'tuyuk'];
const NEAR = ['alaarcha', 'burana', 'atabeyit', 'chonkemin', 'boom', 'issykata', 'alamedingorge', 'kegety', 'belogorka', 'tokmok', 'koltor', 'chunkurchak', 'kashkasuu', 'les', 'konorchek', 'orlovka', 'rotfront', 'suyab', 'shamshy', 'tuyuk'], close = id => byId(id).city || NEAR.includes(id) || (byId(id).own && areaOf(byId(id)) === 'chuy');
const inTown = () => HOME === 'bishkek' || road(HOME, 'museum').min < 45;

// Что сказано в этой фразе. Поле есть, только если человек его назвал
export function parse(s0, places) {
  const d = {}; let s = s0, m;
  const has = r => r.test(s), cut = r => { s = s.replace(r, ' '); };
  // отказ: «без музеев», «убери Бурану», «не хочу в горы»
  if (has(/без (машин|авто(?!бус)|тачк)|(машин\S*|авто(?!бус)\S*)( у меня| у нас)? нет |нет( у меня| у нас)?( своей| своего)? (машин|авто(?!бус))|на (автобус|маршрутк|общественн)|не вожу|without (a |my )?car| no car|don t (have a car|drive)|by (bus|public)|унаасыз|машинасыз|унаа(м|быз)? жок|машина(м|быз)? жок|автобус менен/)) d.car = false;
  else if (has(/на (своей |нашей |арендованн\S* |прокатн\S* |личн\S* )?(машин|авто(?!бус)|тачк)|(машин\S*|авто(?!бус)\S*)( у меня| у нас)? (есть|будет)|сво[яю] (машин|авто(?!бус))|есть (своя )?(машин|авто(?!бус))|за рул|(аренд|прокат|возьм)\S* (машин|авто(?!бус))|by car|(have|rent\S*|got) (a |our )?car|унаа(м|быз)? (бар|менен)|машина(м|быз)? (бар|менен)/)) d.car = true;
  cut(/(без|without (a |my )?|no) (машин\S*|авто(?!бус)\S*|car)/g);
  const no = []; s = s.replace(/ (?:не (?:хочу|хотим|люблю|надо|нужно|интересн\S*)|без|кроме|убер\S*|исключ\S*|выкин\S*|no|not|without|remove|skip|drop|except)(?: (?:в|на|к|из|the|any|to|маршрута))* (\S+(?: (?:и |или |and |or )?(?!(?:не|без|кроме|no|not|without|remove|skip|drop|except) |убер|исключ|выкин)\S+)?)(?= |$)/g, (x, w) => { if (/^(больш|мен|бол|дн|день|один|more|than)/.test(w)) return x; no.push(' ' + w + ' '); return ' '; });
  s = s.replace(/ (\S+(?: \S+)?) (?:алып сал\S*|кереги жок)/g, (x, w) => { no.push(' ' + w + ' '); return ' '; });
  if (/ дн?ень? /.test(no.join(' '))) no.length = 0;
  d.drop = no.flatMap(x => places(x)); d.not = Object.keys(WANT).filter(k => no.some(x => WANT[k].test(k === 'history' ? x.replace(/музе\S*|museums?/g, '') : x))); if (no.some(x => /музе|museum/.test(x))) d.not.push('museum');
  // деньги
  const cash = foreign(s); if (cash?.som) { d.money = cash.som; d.fx = { n: cash.n, c: cash.c }; s = s.replace(cash.text, ' '); if (has(/на каждого|с человека|на человека|per person|each|ар бир/)) d.per = true; else if (has(/на (всех|двоих|троих|семью)|total|altogether|баарыбызга/)) d.per = false; }
  const big = '(\\d{1,3}(?: \\d{3})+|\\d+|' + NW + ')', k = '(?: ?(тыс\\S*|т|к|k|мин|thousand|grand))?';
  if (m = s.match(R(` ${big}${k} ?(?:сом\\S*|som\\S*|kgs|с) `)) || s.match(R(` (?:бюджет\\S*|до|не больше|не более|максимум|уложиться в|under|budget|up to|max\\S*|within)(?: (?:is|of|у меня|около|в|примерно|болжол менен))* (\\d{1,3}(?: \\d{3})+|\\d{4,}|(?:\\d+|${NW})(?= ?(?:тыс|т |к |k |мин |thous)))${k} `)) || s.match(R(` (\\d+|${NW}) ?(тысяч\\S*|thousand) `))) { const v = (+m[1].replace(/ /g, '') || N[m[1]] || 0) * (m[2] ? 1000 : 1); if (v >= 300) { d.money = v; cut(m[0]); s = ` ${s} `.replace(/ +/g, ' '); if (has(/на каждого|с человека|на человека|per person|each|ар бир/)) d.per = true; else if (has(/на (всех|двоих|троих|семью)|total|altogether|баарыбызга/)) d.per = false; } }
  if (!d.money && has(/ (доллар\S*|dollars?|usd|евро|euros?|eur|рубл\S*|тенге) /) && has(/ \d+ /)) d.fx = true;
  if (has(/дешев|подешевле|бюджетн|недорог|эконом|cheap|budget (trip|route)|low budget|арзан/)) d.cheap = true;
  if (has(/жиль\S* (не входит|отдельно|есть|уже)|без (жилья|ночев)|(есть|уже) (где|жиль|отель)|not? includ|(hotel|housing|stay) (is )?(separate|paid|booked)|жашоо жайсыз|озунчо/) || / жиль| ночев|hotel|housing| жатак| жашоо/.test(no.join())) d.bed = false;
  else if (has(/(с|вместе с|включая) (жиль|ночев|отел)|жиль\S* (входит|включ)|(everything|all|housing|hotel) included|includ\S* (hotel|housing|accom)|жашоо жай менен|жатак\S* менен/)) d.bed = true;
  // дни: сначала «на день короче», потом число дней
  const num2 = `(?:(\\d+|${NW}) )?`, less = '(?:короче|меньше|покороче|shorter|less|кыска\\S*|аз\\S*)', more = '(?:длиннее|больше|дольше|longer|more|узун\\S*|коп\\S*)';
  if (m = s.match(R(` ${num2}${DAY} ${less} `)) || s.match(R(` ${less} (?:на|by) ${num2}${DAY} `)) || s0.match(R(` (?:убери|сократи|минус|remove|cut)(?: на)? ${num2}${DAY} `))) d.shift = -n1(m[1]);
  else if (m = s.match(R(` ${num2}${DAY} ${more} `)) || s.match(R(` ${more} (?:на|by) ${num2}${DAY} `)) || s.match(R(` (?:еще|добав\\S*|плюс|add|another|дагы)(?: на)? ${num2}${DAY} `))) d.shift = n1(m[1]);
  else if (has(R(` ${less} `)) && !has(/не меньше/)) d.shift = -1; else if (has(/ (подольше|дольше|длиннее|longer|узунураак) /)) d.shift = 1;
  else if (m = s.match(/ (\d+|две|два|три|two|three|эки) (недел\S*|weeks?|жума\S*) /)) d.days = n1(m[1]) * 7;
  else if (m = s.match(R(` (?!через )(\\d+|${NW}) (?:полных |целых |full )?${DAY} `))) d.days = n1(m[1]);
  else if (has(/ выходн(ые|ых)|weekend|дем алыш/)) d.days = 2; else if (has(/ недел(ю|я|ьку) | week |бир жума/)) d.days = 7; else if (has(/ на (день|денек|денечек) |однодневн|day trip| (спланируй|распланируй|проведу|провести|целый|весь) день | plan (a|my) day /)) d.days = 1;
  if (d.days) d.days = Math.min(14, Math.max(1, d.days));
  // люди
  if (has(/вдво[её]м|нас двое|на двоих|с (девушк|парн|жен|муж|друг|подруг)|(two|2) of us|couple|with my (wife|husband|girlfriend|boyfriend|friend) |экообуз/)) d.men = 2; else if (has(/втро[её]м|нас трое|на троих|учообуз/)) d.men = 3; else if (has(/вчетвером|нас четверо|торт(ообуз|обуз)/)) d.men = 4;
  else if (m = s.match(/ (?:нас |we are )?(\d+) (?:человек\S*|чел|people|persons|киши\S*) /) || s.match(/ нас (\d+) /)) d.men = Math.min(12, +m[1] || 1); else if (has(/(еду|поеду|я|путешеству\S*) одн?(ин|а) |в одиночку| соло | solo | alone |жалгызмын/)) d.men = 1;
  if (has(/ дет(и|ьми|ям|ей|ск\S*) |ребен| сын| доч|семь(ей|я|ю) |малыш| kids?| child| family|балдар| балам|уй було/)) d.kids = true;
  const at = when(s); if (at) Object.assign(d, at); else if (has(/летом|июн|июл|август|summer| june| july|жайында|жайкысын/)) d.summer = true; else if (has(/зимой|декабр|январ|феврал|winter|кышында|кышкысын/)) d.summer = false;
  // куда и что нравится
  let ids = places(s); const lakeWord = /[иы]с+[ыи]к ?к[уо]л/.test(s);
  if (ids.includes('museum') && !/историческ\S* музе|history museum|тарых музей/.test(s)) ids = ids.filter(x => x !== 'museum');
  if (ids.includes('bazaar') && !/ ош|osh/.test(s)) ids = ids.filter(x => x !== 'bazaar');
  if (ids.includes('issykkul')) { ids = ids.filter(x => x !== 'issykkul'); d.dest = 'lake'; }
  if (has(/ на юг | юг(е|у|а)? кыргыз| south kyrgyz|туштук/)) d.dest = 'south';
  if (has(/бишкек|столиц|bishkek/)) { d.base = true; if (has(/(по|вокруг|только|рядом с|недалеко от|around|near|only) (бишкек|столиц|bishkek)|бишкек\S* (айлана|жаны|гана)/)) d.dest = 'bishkek'; }
  d.ids = [...new Set(ids)];
  d.want = Object.keys(WANT).filter(k => WANT[k].test(s) && !d.not.includes(k) && !(k === 'lake' && d.ids.length && !lakeWord && !/ озер| lakes? |купа/.test(s)));
  if (/ (только|лишь|only|just|гана) /.test(s) && d.want.length) d.only = true;
  if (/ (несколько|пару|разн\S*|все|всю|весь|several|all|whole|different|бир нече|баардык)( \S+){0,2} (регион\S*|област\S*|страну|кыргызстан|regions?|country|облас\S*|аймак\S*) /.test(s)) d.many = true;
  d.count = [d.days, d.money || d.cheap, d.car !== undefined, d.kids, d.men, d.want.length, d.dest || d.ids.length || d.base, d.at].filter(Boolean).length;
  return d;
}

const ASKS = /погод|взять|надеть|одеть|далеко| виз|сим ?карт|аэропорт|пропуск|рассвет|закат|как (доб|дое|сказ|вести|туда|попасть)|сколько (ехать|км|кил|езды)|weather|(what to|should i) (wear|pack|bring)|how (far|long|do i get|to get)|visa|airport|аба ырай|кантип|канча (жол|саат)|эмне (ал|кий)/;
const PLAN = /маршрут|спланир|план |распланир|организ|состав|собер|поездк|куда|хочу|хотим|хочется|поехать|приехал|itinerary|route|plan|trip|where|want|would like|i d like|организ|саякат|кайда|каалай|барг/;
const EDIT = /добав|хочу|хотим|только|больше|лучше|убер|без |исключ|пересобер|измени|давай|пусть|add|only|more|remove|skip|without|instead|кош|алып сал|гана/;

// Память поездки: новое дополняет старое, сказанное раньше не теряется
function merge(o, d, text) {
  const fresh = !o || d.count >= 4 || (d.days && (d.dest || d.ids.length) && d.count >= 2 && !/добав|add|кош/.test(text) && o.days);
  const t = fresh ? { want: [], ids: [], drop: [], not: [], ...(o ? { men: o.men, kids: o.kids, car: o.car } : {}) } : { ...o, want: [...o.want], ids: [...o.ids], drop: [...o.drop], not: [...o.not] };
  for (const k of ['days', 'money', 'per', 'fx', 'cheap', 'bed', 'men', 'kids', 'summer', 'car', 'dest', 'base']) if (d[k] !== undefined) t[k] = d[k];
  if (d.at) { t.at = d.at; t.by = d.by; delete t.summer; } else if (d.summer !== undefined) { delete t.at; delete t.by; }
  if (d.money) t.fx = d.fx || false; if (d.shift && t.days) t.days = Math.min(14, Math.max(1, t.days + d.shift));
  t.want = d.only ? d.want : [...new Set([...t.want, ...d.want])]; if (d.only) t.only = true; else if (d.want.length) t.only = false;
  t.want = t.want.filter(x => !d.not.includes(x)); t.not = [...new Set([...t.not, ...d.not])].filter(x => !d.want.includes(x));
  t.ids = [...new Set([...t.ids, ...d.ids])].filter(x => !d.drop.includes(x)); t.drop = [...new Set([...t.drop, ...d.drop])].filter(x => !d.ids.includes(x));
  if (d.drop.includes('issykkul')) t.dest = null; delete t.wait; return { t, fresh };
}

// Входы: верхняя известная цена с человека
const FEE = { alaarcha: 250, burana: 220, ruhordo: 500, petro: 80, skazka: 100, karakolgorge: 250, alakul: 250, semenov: 220, altynarashan: 520, pristan: 200, balastan: 700 };
const FARE = 40; // две поездки по городу
// Кафе Бишкека из 2ГИС: средний чек на 31.12.2026
const CAFE = { navat: [tt`Чайхана Navat, Тоголок Молдо, 114/1`, 700], ashlan: [tt`«Ашлянфу №1», Абдрахманова, 225`, 350], faiza: [tt`«Фаиза», Жибек-Жолу, 1143`, 1000] };
const cafe = k => tt`${CAFE[k][0]}, средний чек ${num(CAFE[k][1])} сомов`;
const BLOCKS = () => [
  { k: 'walk', t: tt`Центр Бишкека пешком`, ids: ['philharmonic', 'panfilov', 'museum', 'manas', 'oak', 'opera', 'victory'], w: ['city', 'history', 'view'], pay: FARE, eat: 'navat' },
  { k: 'ala', t: tt`Горы в Ала-Арче`, ids: ['alaarcha'], w: ['mountain', 'view', 'odd'], pay: 100, go: tt`Автобус № 1 из центра до ворот парка: 50 сомов наличными, 30–40 минут. Обратно им же, такси у ворот поймать трудно.`, eat: 'ashlan' },
  { k: 'burana', t: tt`Башня Бурана`, ids: ['burana'], w: ['history', 'view'], pay: 300, go: tt`Маршрутка 353 с Восточного автовокзала до Токмока, около 100 сомов. Там пересадка на 212 до башни, около 50 сомов, ходит примерно раз в час.`, eat: 'faiza' },
  { k: 'bazaar', t: tt`Базары и местная еда`, ids: ['bazaar', 'alamedin', 'dordoy'], w: ['bazaar', 'food', 'odd'], pay: FARE * 2, eat: 'ashlan' },
  { k: 'quiet', t: tt`Тихий Бишкек: музеи и бульвар`, ids: ['erkindik', 'finearts', 'frunze', 'mosque'], w: ['city', 'history', 'odd'], pay: FARE, eat: 'ashlan' },
  { k: 'kemin', t: tt`Долина Чон-Кемин`, ids: ['chonkemin'], w: ['mountain', 'view', 'odd'], car: true },
  { k: 'alam', t: tt`Ущелье Аламедин и горячие бассейны`, ids: ['alamedingorge'], w: ['mountain', 'view', 'odd'], car: true },
  { k: 'iata', t: tt`Горячие источники Иссык-Аты`, ids: ['issykata'], w: ['mountain', 'view', 'odd'], car: true },
  { k: 'tok', t: tt`Бурана и самолёты Токмока`, ids: ['burana', 'tokmok'], w: ['history', 'odd'], car: true },
  { k: 'belo', t: tt`Поход к водопаду Белогорка`, ids: ['belogorka'], w: ['mountain', 'view', 'odd'], car: true },
  { k: 'kolt', t: tt`Поход к озеру Кёль-Тор`, ids: ['koltor'], w: ['mountain', 'view', 'odd'], car: true },
  { k: 'chun', t: tt`Чункурчак: мост, водопад и луга`, ids: ['chunkurchak'], w: ['mountain', 'view', 'odd'], car: true },
  { k: 'kash', t: tt`Кашка-Суу: подъёмник и вид на город`, ids: ['kashkasuu'], w: ['mountain', 'view', 'odd'], car: true },
  { k: 'keg', t: tt`Водопад Кегеты и Бурана`, ids: ['burana', 'kegety'], w: ['mountain', 'view', 'odd', 'history'], car: true },
  { k: 'orl', t: tt`Орловка: горы и спуск на санках`, ids: ['orlovka'], w: ['mountain', 'odd'], car: true },
  { k: 'suy', t: tt`Бурана, Ак-Бешим и Рот-Фронт`, ids: ['rotfront', 'burana', 'suyab'], w: ['history', 'odd'], car: true },
  { k: 'sham', t: tt`Ущелье Шамшы и Бурана`, ids: ['burana', 'shamshy'], w: ['mountain', 'view', 'odd'], car: true },
  { k: 'tuy', t: tt`Поход в ущелье Туюк`, ids: ['tuyuk'], w: ['mountain', 'odd'], car: true },
  { k: 'les', t: tt`Затопленный лес: лодки среди деревьев`, ids: ['les'], w: ['view', 'odd'], car: true },
  { k: 'boom', t: tt`Каньон Конорчек`, ids: ['konorchek'], w: ['canyon', 'view', 'odd'], car: true }];
const round = ids => { let km = 0, min = 0, a = HOME; for (const x of [...ids, HOME]) { const r = road(a, x); km += r.km; min += r.min; a = x; } return { km, min }; };
const fuel = km => { const b = budget(); return km * val(b.l) / 100 * val(b.fuel); };
const stay = ids => ids.reduce((a, x) => a + Math.min(8, GUIDE[x].stay), 0), fee = ids => ids.reduce((a, x) => a + (FEE[x] || 0), 0);

function baseDays(t, n, cap = Infinity) {
  const wants = t.want.length ? t.want : ['view'], gone = id => t.drop.includes(id) || t.not.some(k => KINDS[k]?.includes(byId(id).kind));
  const top = t.lead ? [] : peaks(t), must = t.ids.filter(close); let all = BLOCKS().filter(b => !b.ids.some(x => (shut(t, warm(t), x) || hard(t, x)) && !must.includes(x))).map(b => b.k === 'boom' && !t.car && t.want.includes('canyon') ? { ...b, car: false, pay: 600, go: tt`Маршрутка Бишкек – Балыкчы, 250–300 сомов, проезжает ущелье по пути. Попросите высадить у Красного моста.` } : b).filter(b => !b.car || t.car).map(b => ({ ...b, ids: b.ids.filter(x => !gone(x)) })).filter(b => b.ids.length);
  for (const id of must) if (!all.some(b => b.ids.includes(id))) { const b = byId(id).city ? all.find(b => b.k === 'quiet' || b.k === 'walk') : null; b ? b.ids.push(id) : all.push({ k: id, t: nameOf(id), ids: [id], w: [], pay: null, car: true }); }
  const score = b => b.w.filter(x => wants.includes(x)).length * 2 + (b.ids.some(x => must.includes(x)) ? 20 : 0) + ({ walk: t.only || (n === 1 && !t.base) ? 0 : 1.5, ala: 1, burana: .8, alam: .5, kemin: .4 }[b.k] || 0) - (t.only && !b.w.some(x => wants.includes(x)) ? 3 : 0) + (t.kids && ['ala', 'walk'].includes(b.k) ? 1 : 0) + (b.pay === FARE ? 0 : Math.max(...b.ids.map(x => peak(top, x))) * .7);
  all.sort((a, b) => score(b) - score(a)); let pick = all.slice(0, n), rest = all.slice(n), swap = null;
  const price = b => { const r = round(b.ids); return (t.car && b.pay !== FARE ? fuel(r.km) / (t.men || 2) : b.pay || 0) + fee(b.ids); }, sum = () => pick.reduce((a, b) => a + price(b) + FOOD, 0);
  const first = [...pick], sole = b => t.want.some(w => w !== 'food' && b.w.includes(w) && !pick.some(x => x !== b && x.w.includes(w) && !(w === 'view' && x.k === 'walk')));
  while (sum() > cap && rest.length) { const hi = pick.filter(b => !b.ids.some(x => must.includes(x)) && !sole(b)).sort((a, b) => price(b) - price(a))[0], lo = rest.sort((a, b) => price(a) - price(b))[0]; if (!hi || price(hi) <= price(lo) + 50) break; pick[pick.indexOf(hi)] = lo; rest = rest.filter(x => x !== lo); swap ??= [hi.t, lo.t]; }
  if (cap && sum() > cap) { pick = first; swap = null; }
  if (wants.includes('food') && !pick.some(b => b.k === 'bazaar') && !gone('bazaar')) { const w = pick.find(b => b.k === 'walk'); if (w) { w.ids = ['bazaar', ...w.ids.filter(x => x !== 'victory')]; w.t = tt`Ошский базар и центр Бишкека`; } }
  const at = { walk: 0, ala: 1, burana: 2, bazaar: 3, quiet: 4 }; pick.sort((a, b) => (at[a.k] ?? 5) - (at[b.k] ?? 5));
  return { swap, list: pick.map(b => { const r = round(b.ids), drive = t.car && b.pay !== FARE; return { t: b.t, ids: b.ids, km: b.pay === FARE ? 0 : r.km, min: r.min, go: drive ? '' : b.go || '', eat: b.eat ? cafe(t.money && b.eat === 'faiza' ? 'navat' : b.eat) : '', road: price(b) - fee(b.ids), map: true }; }) };
}

// Без машины к Иссык-Кулю: ночуем в Чолпон-Ате или Караколе, вокруг ездим на маршрутках
function busDays(t, n) {
  const line = x => [x.go, som(x), x.time].filter(Boolean).join(', ') + '.', fare = x => x.som?.at(-1) || 0;
  const bc = bus('cholpon').b[0], kc = bus('cholpon').k[0], bk = bus('karakol').b[0], jo = bus('jetioguz').k[0], kg = bus('karakolgorge').k[0], sk = bus('skazka').k[0];
  const D = (ids, go, pay, sleep) => ({ t: '', ids: ids.filter(x => !t.drop.includes(x)), go: go.map(line).join(' '), road: pay, sleep, bus: true });
  const kar = tt`Каракол`, last = D(['cholpon', 'ruhordo'], [kc, bc], fare(kc) + fare(bc)), jeti = D(['jetioguz'], [jo], fare(jo) * 2, kar), hill = D(['karakolgorge'], [kg], fare(kg) * 2, kar);
  const first = D(['karakol', 'trinity'], [bk], fare(bk), kar), side = t.want.includes('canyon') || t.ids.includes('skazka') ? D(['skazka'], [sk], fare(sk) * 2, kar) : hill;
  first.eat = tt`Ашлян-фу у рынка Бугу, 70–150 сомов`;
  if (n === 2) return [D(['cholpon', 'ruhordo'], [bc], fare(bc), tt`Чолпон-Ата`), D(['petro'], [bc], fare(bc))];
  if (n === 3) return [first, t.ids.includes('skazka') ? side : jeti, (t.want.includes('mountain') && !t.want.includes('lake')) || t.want.includes('ski') || t.ids.includes('karakolgorge') ? { ...D(['karakolgorge'], [kg], fare(kg) * 2 + fare(bk)), go: line(kg) + ' ' + tt`Домой ночным автобусом: из Каракола в 21:00, 22:00 и 23:00.` } : last];
  return [first, jeti, side, last];
}

const kindScore = (t, id) => { const k = byId(id).kind; return t.want.reduce((a, w) => a + (KINDS[w]?.includes(k) ? 1 : w === 'odd' && ODD.includes(id) ? 1 : 0), 0); };
// Долгие походы сами не предлагаем: на день только тем, кто просит горы, а перевал и погранзону только по названию
const hard = (t, id) => !!t.at && !t.ids.includes(id) && HIKE[id] > (t.want.includes('mountain') ? 1 : 0);
const fits = (t, summer, id) => !shut(t, summer, id) && !hard(t, id) && !t.drop.includes(id) && !(byId(id).city && t.not.includes('town')) && !t.not.some(k => KINDS[k]?.includes(byId(id).kind)) && !(t.kids && GUIDE[id].stay > 8);
// Добавляем места по пути, пока хватает дней
function grow(ids, n, t, summer, zone) {
  let r = [...ids]; const top = peaks(t), pool = PLACES.map(p => p.id).filter(x => !r.includes(x) && fits(t, summer, x) && x !== 'issykkul' && x !== 'malbazaar' && (!zone || zone(byId(x))) && (!byId(x).city || t.base) && (!t.only || kindScore(t, x)));
  for (let k = 0; k < 14; k++) {
    const slack = full(r.length ? r : ['burana']).days < n ? 200 : 0; let up = null; for (const id of pool) if (!r.includes(id)) for (let i = 0; i <= r.length; i++) { const a = i ? r[i - 1] : HOME, b = i < r.length ? r[i] : HOME, add = road(a, id).min + road(id, b).min - road(a, b).min, v = 60 * (1 + kindScore(t, id) * (t.only ? 5 : 1)) + peak(top, id) * 45 + slack - add; if (v > 0 && (!up || v > up.v)) up = { v, r: [...r.slice(0, i), id, ...r.slice(i)] }; }
    if (!up) break; if (full(up.r).days > n || full(up.r).min / n > HARD + 30) { pool.splice(pool.findIndex(x => !r.includes(x) && up.r.includes(x)), 1); continue; } r = up.r;
  } return r;
}
const HARD = 330; // минут за рулём в день: больше уже не отдых
function carIds(t, n, summer) {
  const must = t.ids.filter(x => fits(t, true, x)), ski = t.want.includes('ski'); let over = null;
  if (ski && n > 2) return { ids: ['karakol', 'karakolgorge'], over };
  if (must.length) {
    const ok = a => { const p = full(a); return p.days <= n && p.min / n <= HARD; }; let ids = best(must, true); const all = full(ids);
    if (!ok(ids) && (ids.length > 1 || all.days > n)) { over = { km: all.km, min: all.min, days: Math.max(all.days, Math.ceil(all.min / 300)) }; while (ids.length > 1 && !ok(ids)) ids = ids.map(x => ids.filter(y => y !== x)).sort((a, b) => full(a).min - full(b).min)[0]; }
    return { ids: grow(ids, n, over ? { ...t, want: [] } : t, summer), over };
  }
  const south = p => ['osh', 'oshcity', 'jalal'].includes(areaOf(p)), lake = p => areaOf(p) === 'lake', zone = t.dest === 'south' ? south : t.dest === 'lake' || (t.want.includes('lake') && !t.only) ? lake : null;
  const top = peaks(t), now = [...new Set(top.map(x => x.id))], like = zone || !t.want.length ? [] : PLACES.map(p => p.id).filter(x => fits(t, summer, x) && !byId(x).city && kindScore(t, x) && full([x]).days <= n).sort((a, b) => road(HOME, a).min - road(HOME, b).min);
  const seeds = [...new Set([like[0], like.find(x => road(HOME, x).min > 200), like.includes('skazka') && 'skazka', ...now.filter(x => full([x]).days <= n && fits(t, summer, x) && !byId(x).city && (!zone || zone(byId(x))) && (!t.want.length || kindScore(t, x))).slice(0, 3)].filter(Boolean))];
  const l = [...tours(n, summer, t.at && (x => shut(t, summer, x))), ...seeds.map(x => ({ ids: grow([x], n, t, summer), days: n }))].filter(x => !x.ski && x.ids.every(id => !shut(t, summer, id)) && x.ids.some(id => !byId(id).city) && x.days >= n - 1).map(x => ({ ...x, ids: x.ids.filter(id => fits(t, summer, id) && (!t.only || kindScore(t, id))) })).filter(x => x.ids.length && x.ids.length >= (t.only ? 1 : 2)).map(x => {
    const ids = x.ids, p = full(ids); return { ids, d: p.days, z: zone ? ids.filter(i => zone(byId(i))).length / ids.length : 1, v: ids.reduce((a, i) => a + Math.min(2, kindScore(t, i)) * 4, 0) / ids.length + Math.min(8, ids.reduce((a, i) => a + peak(top, i), 0) * .8) - (n - p.days > 1 ? (n - p.days) * 3 : (n - p.days) * .8) - p.min / p.days / (t.kids ? 50 : 70) - (t.cheap ? p.km / 150 : 0) };
  }).filter(x => x.z >= .5 && x.d <= n).sort((a, b) => b.v + b.z * 6 - a.v - a.z * 6);
  if (l.length) return { ids: full(l[0].ids).days < n || t.only ? grow(l[0].ids, n, t, summer, zone) : l[0].ids, over };
  if (zone) { const id = zone === south ? 'sulayman' : 'cholpon'; return full([id]).days > n || (zone === south && n < 3) ? { ids: [], far: id } : { ids: grow([id], n, t, summer, zone), over }; }
  return { ids: [], over };
}
function carDays(ids) {
  return schedule(ids).list.map(d => { const l = d.stops.map(s => s.id).filter(x => x !== HOME); return { t: '', ids: l, km: d.km, min: d.min, sleep: d.night?.[0] || '', road: null, eat: l.some(x => ['karakol', 'trinity'].includes(x)) ? tt`Ашлян-фу у рынка Бугу, 70–150 сомов` : '', home: d.stops.some(s => s.id === HOME) }; });
}

// Собираем план: { list, rows, sum, beds, trip }
export function build(t) {
  const n = t.days, summer = warm(t), town = inTown(), men = t.men || 1, purse = t.money ? (t.per || !t.men ? t.money : t.money / men) : 0;
  const away = t.dest === 'lake' || t.dest === 'south' || t.want.includes('lake') || (t.want.includes('ski') && n > 1) || t.ids.some(x => !close(x));
  const o = { list: [], ids: null, swap: null, over: null, mode: '' }, beds = (t.bed === true ? NIGHT * (n - 1) : 0);
  const lone = () => { o.mode = 'base'; o.ids = null; const b = baseDays(t, n, purse ? purse - beds : t.cheap ? 0 : Infinity); o.list = b.list; o.swap = b.swap; };
  const tour = (m, only) => { if (t.car === false && town && t.dest !== 'south' && t.ids.every(x => close(x) || (bus(x) && ['cholpon', 'ruhordo', 'petro', 'karakol', 'trinity', 'jetioguz', 'karakolgorge', 'skazka'].includes(x)))) { o.mode = 'bus'; o.list = busDays(t, Math.min(4, m)); } else { const c = carIds(only ? { ...t, base: false, not: [...t.not, 'town'] } : t, m, summer); if (!c.ids.length) { o.far = c.far; return false; } o.mode = 'car'; o.over = c.over; o.ids = c.ids; o.list = carDays(c.ids); } return true; };
  const lead = k => { const b = baseDays({ ...t, lead: k < 2, ids: t.ids.filter(close), want: k > 1 ? t.want : [] }, k); o.list = [...b.list.map(d => ({ ...d, sleep: tt`Бишкек` })), ...o.list]; o.mix = true; };
  const urban = t.want.length && t.want.every(w => ['city', 'history', 'bazaar', 'food'].includes(w)) && t.want.some(w => w !== 'history');
  if (n === 1 && !away || (urban && !away && town && n <= 4) || (n === 2 && !away && town) || (!away && town && t.dest === 'bishkek' && n <= 5)) lone();
  else if (!away && town && !(t.car === false && !t.base && n >= 3 && n <= 4 && (t.want.includes('mountain') || t.want.includes('canyon')) && !t.cheap && (!purse || purse >= 2300 * n)) && (t.base || t.car === false || t.cheap || (purse && purse < 2600 * n)) && n <= (t.car === false ? 4 : 3)) lone();
  else if (t.car === false && town && n > 4) { if (tour(4) && o.mode === 'bus') lead(Math.min(4, n - 4)); }
  else if (t.base && town && n >= 4 && !t.ids.length) { if (tour(n - 1, true)) lead(1); else lone(); }
  else if (!tour(n)) lone();
  if (!o.list.length) lone();
  const cars = t.men || 2, km = o.ids ? full(o.ids).km : 0, fees = o.list.reduce((a, d) => a + fee(d.ids), 0), unknown = o.mode === 'car' && t.car === false;
  o.n = o.list.length; const nights = o.n - 1, ride = o.list.reduce((a, d) => a + (d.road || 0), 0) + (o.mode === 'car' && !unknown ? fuel(km) * Math.ceil(cars / 5) / cars : 0);
  o.rows = [[tt`Дорога`, unknown ? null : ride], [tt`Еда`, FOOD * o.n], [tt`Вход`, fees]].filter(r => r[1] !== 0); o.beds = NIGHT * nights; o.nights = nights; o.sum = ride + FOOD * o.n + fees; o.purse = purse; o.km = km; o.cars = cars; o.unknown = unknown; o.summer = summer;
  return o;
}

const LIKE = () => ({ mountain: tt`горы`, lake: tt`озеро`, history: tt`история`, city: tt`прогулки по городу`, bazaar: tt`базары`, canyon: tt`каньоны`, food: tt`местная еда`, view: tt`красивые места`, ski: tt`лыжи`, odd: tt`тихие места`, museum: tt`музеи` });
const r100 = n => num(Math.max(100, Math.round(n / 100) * 100)), r10 = n => num(Math.round(n / 10) * 10), cap1 = s => s[0].toUpperCase() + s.slice(1);
const wishes = t => [t.days && days(t.days), atName(t), t.money && tt`до ${num(t.money)} сомов` + (t.per && t.men > 1 ? ' ' + tt`на каждого` : ''), t.car === false ? tt`без машины` : t.car ? tt`на машине` : '', t.men > 1 && (t.men === 2 ? tt`вдвоём` : t.men === 3 ? tt`втроём` : t.men === 4 ? tt`вчетвером` : tt`вас ${t.men}`), t.dest === 'lake' && !t.want.includes('lake') && tt`Иссык-Куль`, t.dest === 'south' && tt`юг страны`, t.men === 1 && tt`на одного`, t.kids && tt`с детьми`, ...t.want.map(k => LIKE()[k]), t.ids.length && !(t.want.includes('ski') && t.ids.join() === 'karakolgorge') && t.ids.map(nameOf).join(', '), ...[...new Set([...t.not.map(k => LIKE()[k]), ...t.drop.filter(x => !t.not.includes('museum') || x !== 'museum').filter(x => !t.not.includes('bazaar') || x !== 'bazaar').map(nameOf)])].filter(Boolean).map(x => tt`не берём: ${x}`)].filter(Boolean).join(', ');

const less = (t, pays) => { if (t.days < 2) return false; const o = build({ ...t, days: t.days - 1 }); return o.sum + (t.bed ? o.beds : 0) <= pays; };
export function show(t, head) {
  // Названное место в эти даты закрыто: говорим об этом и собираем план из открытых
  const day = t.at && dateOf(t), cut = day ? t.ids.filter(x => off(x, day)) : [], noski = day && t.want.includes('ski') && !isSki(day), full_ = t;
  if (cut.length || noski) t = { ...t, ids: t.ids.filter(x => !cut.includes(x) && !(noski && x === 'karakolgorge')), want: t.want.filter(w => !noski || w !== 'ski') };
  const o = build(t), say = [], tail = [], chips = [], pays = o.purse;
  say.push(head || tt`Вот план: ${wishes(t)}.`);
  for (const x of cut) say.push(`${nameOf(x)}: ${tt`в это время не сезон.`} ${GUIDE[x].season}`);
  if (noski) say.push(tt`Подъёмники обычно работают с декабря по март, поэтому лыжи в план не поставил.`);
  if (day) { const ids = o.list.flatMap(d => d.ids), top = peaks(t).filter((x, i, a) => ids.includes(x.id) && a.findIndex(y => y.id === x.id) === i).slice(0, 2); if (top.length) say.push(tt`По сезону: ${top.map(x => `${x.p.name}, ${lc(x.why)}`).join('; ')}.`); }
  if (o.over) say.push(tt`Все эти места сразу не получится: ${kms(o.over.km)} км и ${hours(o.over.min)} за рулём, на это нужно ${days(o.over.days)}. Оставил то, что успеете спокойно посмотреть.`);
  else if (o.n < t.days) say.push(tt`Хорошо заполнить получилось ${days(o.n)}. Остальное время оставьте на отдых у воды или погоду.`);
  else if (o.mode === 'base' && t.days > 1) say.push(tt`Ночуете в Бишкеке и каждый день выезжаете: не нужно менять жильё, а дорога стоит недорого.`);
  else if (o.mode === 'bus') say.push(tt`Без машины удобнее жить в одном месте у озера и ездить оттуда на маршрутках.`);
  if (o.far) say.push(tt`До места «${nameOf(o.far)}» ${kms(road(HOME, o.far).km)} км в одну сторону, на ${days(t.days)} это слишком далеко. Предлагаю то, что ближе.`);
  if (o.swap) say.push(pays ? tt`Чтобы уложиться, вместо «${o.swap[0]}» поставил «${o.swap[1]}».` : tt`Чтобы вышло дешевле, вместо «${o.swap[0]}» поставил «${o.swap[1]}».`);
  const all = o.sum + o.beds, w = r100(o.beds), skip = o.unknown ? tt`Цену проезда туда без машины не знаю, поэтому в сумме её нет.` : '';
  if (skip) tail.push(skip);
  if (o.nights && t.bed !== false) tail.push(t.bed ? tt`Вместе с жильём около ${r100(all)} сомов с человека.` : tt`Жильё отдельно: ещё около ${w} сомов с человека.`);
  if (pays) {
    const need = t.bed && o.nights ? all : o.sum, left = pays - need;
    if (left < 0) tail.push(tt`В ваши деньги не укладываемся: не хватает около ${r100(-left)} сомов.`, less(t, pays) ? tt`Если убрать один день, уложитесь.` : tt`Дешевле выйдет, если жильё уже есть или поедет больше людей.`);
    else if (t.bed === undefined && o.nights) tail.push(pays >= all ? tt`Ваших денег хватит и на жильё.` : tt`На поездку денег хватает, а вместе с жильём не хватит около ${r100(all - pays)} сомов.`);
    else tail.push(left < 100 ? tt`Это впритык.` : tt`Останется около ${r100(left)} сомов.`);
  }
  if (o.list.some(d => d.ids.some(x => byId(x).city && byId(x).kind === 'Музеи'))) tail.push(tt`Билеты в музеи Бишкека в сумму не вошли: точных цен не знаю.`);
  if (t.fx?.n) { tail.push(tt`${num(t.fx.n)} ${t.fx.c} посчитал как ${num(t.money)} сомов по курсу банка.`); t.fx = false; } else if (t.fx) tail.push(tt`Я считаю в сомах. Перевести ваши деньги можно в разделе «Деньги».`);
  const cold = !day && !o.summer && o.ids?.filter(x => GUIDE[x].summer) || []; if (cold.length) tail.push(tt`Сейчас туда дорога может быть закрыта снегом, такая поездка для лета.`);
  if (!day && o.ids?.some(x => dry(x))) tail.push(dryWhy(o.ids));
  if (day) for (const x of (o.ids || []).filter(x => closed(x, day))) tail.push(`${nameOf(x)}: ${shutSay(x, day)}`);
  if (day && !['day', 'now', 'winter'].includes(t.by)) { const [m, e] = { summer: [5, 7], spring: [2, 4], autumn: [8, 10] }[t.by] || [day.getMonth(), day.getMonth()], y = day.getFullYear(); for (const x of (o.ids || []).filter(x => !closed(x, day) && (off(x, new Date(y, m, 1, 12)) || off(x, new Date(y, e + 1, 0, 12)))).slice(0, 2)) tail.push(`${nameOf(x)}: ${GUIDE[x].season}`); }
  if (t.kids && o.mode === 'car') tail.push(tt`С детьми делайте остановку каждые полтора-два часа.`);
  if (t.want.includes('ski')) tail.push(tt`Ски-пасс 1800–2300 сомов в день и прокат 900–1500 в сумму не входят.`);
  const got = o.list.flatMap(d => d.ids), miss = t.want.filter(w => KINDS[w] && !['view', 'food'].includes(w) && !got.some(id => KINDS[w].includes(byId(id).kind)));
  if (miss.length) tail.push(tt`Не нашёл под эти условия: ${miss.map(w => LIKE()[w]).join(', ')}.`);
  // один вопрос, и только если ответ меняет план
  let wait = '';
  if (pays && t.bed === undefined && o.nights && pays < all && pays >= o.sum) { wait = 'bed'; tail.push(tt`Жильё у вас уже есть или его тоже считать?`); chips.push(tt`Жильё уже есть`, tt`Считай с жильём`); }
  else if (o.mode === 'car' && t.car === undefined) { wait = 'car'; tail.push(o.cars === 1 ? tt`Посчитал на машине. Она у вас будет?` : tt`Посчитал на машине, бензин поделил на ${o.cars}. Машина у вас будет?`); chips.push(tt`Да, на машине`, tt`Нет, без машины`); }
  if (pays && t.bed && pays < all && t.days > 1) chips.push(tt`На день короче`);
  if (!o.list.some(d => d.ids.some(x => byId(x).kind === 'Горы'))) chips.push(tt`Добавь горы`); if (t.car === false) chips.push(tt`Я на машине`);
  if (t.days > 1 && !chips.includes(tt`На день короче`)) chips.push(tt`На день короче`); if (!pays && !t.cheap) chips.push(tt`Подешевле`); chips.push(tt`Почему такой план?`);
  const plan = { list: o.list.map((d, i) => ({ t: d.t || (d.ids.length ? '' : i < o.list.length - 1 ? tt`Свободный день` : tt`Дорога домой`), ids: d.ids, note: [d.km ? tt`${kms(d.km)} км, ${hours(d.min)} в дороге` : '', d.ids.length ? tt`на месте около ${hours(stay(d.ids) * 60)}` : i < o.list.length - 1 ? tt`без переездов, отдых на месте` : tt`дорога домой`].filter(Boolean).join(', '), go: d.go || '', eat: d.eat || '', sleep: d.sleep || '', map: !!d.map })), rows: o.rows.map(([k, v]) => [k, v === null ? '?' : r10(v)]), sum: r10(o.sum) };
  t = full_; t.wait = wait; t.seen = [...new Set(o.list.flatMap(d => d.ids))]; return { say: say.filter(Boolean), tail, plan, trip: o.ids, chips: chips.slice(0, 5), t };
}

const why = t => { const o = build(t), l = []; if (o.mode === 'base') l.push(tt`Все места плана рядом с Бишкеком: меньше дороги, больше времени гулять.`); else if (o.mode === 'bus') l.push(tt`Эти места связаны маршрутками, для которых я знаю цену и время.`); else l.push(tt`Места идут одно за другим по дороге, без возвращений: всего ${kms(o.km)} км на ${days(o.n)}.`);
  const L = LIKE(); for (const w of t.want.slice(0, 3)) { const x = t.seen?.filter(id => KINDS[w]?.includes(byId(id).kind)).slice(0, 3); if (x?.length) l.push(`${cap1(L[w])}: ${x.map(nameOf).join(', ')}.`); }
  if (t.at) l.push(tt`Места подобрал под дату: ${atName(t)}. Закрытые в это время не предлагаю.`); else if (!o.summer) l.push(tt`Высокие перевалы не предлагаю: зимой их закрывает снег.`); if (t.money) l.push(tt`Входы посчитал по верхней цене, чтобы денег точно хватило.`); return { say: l, t, chips: [tt`Подешевле`, tt`На день короче`] }; };

// Поездка по ответам с главной. Если какое-то желание не попало в план, добавляем под него ближайшее подходящее место
const missed = (t, r) => t.want.filter(w => KINDS[w] && !['view', 'food'].includes(w) && !r.plan.list.some(d => d.ids.some(id => KINDS[w].includes(byId(id).kind))));
export function suit(t) {
  let r = show({ ...t }); const n = r.plan.list.length;
  for (const w of missed(t, r)) {
    const cur = missed(t, r).length, l = PLACES.map(p => p.id).filter(x => KINDS[w].includes(byId(x).kind) && fits(t, warm(t), x) && road(HOME, x).min < 240 * t.days && (t.car || close(x) || bus(x))).sort((a, b) => road(HOME, a).min - road(HOME, b).min).slice(0, 8);
    for (const id of l) for (const q of [{ ...t, ids: [id] }, { ...t, ids: [id], dest: 'bishkek' }]) { if (missed(t, r).length < cur) break; const x = show({ ...q }); if (x.plan.list.length >= Math.min(n, t.days) && x.plan.list.length <= t.days && missed(t, x).length < cur) r = x; }
  }
  return r;
}
// Другой вариант с теми же ответами: убираем показанные места, пока получается поездка на столько же дней
export function other(t, shown) {
  const key = r => r.plan.list.flatMap(d => d.ids).sort().join(), base = suit(t), lost = r => r.tail.filter(x => !base.tail.includes(x)).length, had = new Set(shown), bare = r => r.plan.list.filter(d => !d.ids.length).length, out = [...new Set(shown.flatMap(k => k.split(',')))], last = shown.at(-1).split(',');
  for (const drop of [out, last, out.filter(x => !byId(x)?.city), last.filter(x => !byId(x)?.city), ...base.plan.list.map(d => d.ids)]) {
    if (!drop.length) continue; const r = suit({ ...t, drop }), k = key(r); if (had.has(k) || !k || bare(r) > bare(base) || !r.plan.list[0].ids.length || r.plan.list.length !== base.plan.list.length || (!lost(base) && lost(r) > 1)) continue;
    if (missed(t, r).length > missed(t, base).length) continue; return { ...r, key: k };
  }
  return null;
}

// Главный вход. null значит: это не про план, пусть отвечает остальной Акыл
export function talk(s, places, old) {
  const d = parse(s, places), live = !!old, asks = ASKS.test(s), short = s.trim().split(' ').length <= 6;
  if (live && old.days && /почему|зачем|why|эмне ?учун/.test(s)) return why(old);
  if (live && old.wait && short && !d.drop.length && !d.not.length && !d.days && !d.shift) { const yes = /^ (да|ага|конечно|yes|yep|ооба|есть)/.test(s), no = /^ (нет|не (будет|надо|нужно|считай)|no|жок) /.test(s); if (old.wait === 'bed' && d.bed === undefined && (yes || no || / счита| уже /.test(s))) d.bed = !/ уже | есть /.test(s) && (no || / счита/.test(s)); if (old.wait === 'car' && d.car === undefined && (yes || no)) d.car = yes; }
  const moved = d.shift || d.bed !== undefined || d.car !== undefined || d.kids || d.men || d.cheap || d.money || d.days || d.drop.length || d.not.length || d.dest === 'bishkek' || ((d.summer !== undefined || d.at) && short) || ((d.want.length || d.ids.length || d.dest) && (EDIT.test(s) || (short && !d.ids.length)));
  if (d.many && (!d.days || d.days < 5)) { const a = road('museum', 'sulayman'), b = road('museum', 'karakol'); const { t } = merge(old, { ...d, days: d.days || 1 }, s); t.want = t.want.length ? t.want : ['view']; return { ...show(t, tt`Несколько областей за ${days(t.days)} не выйдет: до Оша ${kms(a.km)} км и ${hours(a.min)}, до Каракола ${kms(b.km)} км и ${hours(b.min)}, и это в одну сторону. Весь день прошёл бы за рулём.`), extra: tt`Лучше взять один край и увидеть его как следует:` }; }
  const edit = live && moved && (!asks || d.shift || d.days), start = !asks && ((d.days && (d.count > 1 || PLAN.test(s) || short)) || (d.money && (d.count > 1 || PLAN.test(s))) || (d.count > 1 && PLAN.test(s)) || (PLAN.test(s) && (d.car === false || (/хо(чу|тим|чется)|want|каалай/.test(s) && (d.dest || d.ids.length)))));
  if (!edit && !start && !(d.days && /сколько|how much|канча/.test(s))) return null;
  const { t, fresh } = merge(old, d, s);
  if (!t.days) return ideas(t);
  if (t.days === 1 && (t.dest === 'lake' || t.ids.some(x => road(HOME, x).min > 240))) { const id = t.ids.find(x => road(HOME, x).min > 240) || 'cholpon', r = road(HOME, id); return { say: [tt`За один день это тяжело: до места «${nameOf(id)}» ${kms(r.km)} км, туда и обратно ${hours(r.min * 2)} за рулём.`, tt`С одной ночёвкой уже хорошо. А на день лучше Ала-Арча: горы меньше чем в часе от города.`], cards: [id, 'alaarcha'], chips: [tt`Сделай на два дня`, tt`Ала-Арча на день`], t: { ...t, wait: '' } }; }
  let head = ''; const was = old?.days && old.seen?.join(); if (!fresh && old.days) head = d.shift ? (wishes({ ...t, days: 0 }) ? tt`Теперь ${days(t.days)}, остальное сохранил: ${wishes({ ...t, days: 0 })}.` : tt`Теперь план на ${days(t.days)}.`) : d.bed === false ? tt`Хорошо, жильё не считаю.` : d.bed ? tt`Посчитал вместе с жильём.` : d.drop.length || d.not.length ? tt`Убрал. Теперь так.` : d.cheap && !d.days && build(t).list.flatMap(x => x.ids).filter((x, i, a) => a.indexOf(x) === i).join() === was ? tt`Дешевле уже не соберу: осталось самое доступное.` : tt`Пересобрал: ${wishes(t)}.`;
  return show(t, head);
}
// Дней ещё не знаем: сначала пара мыслей, потом один вопрос
function ideas(t) {
  const summer = warm(t), ask = tt`Сколько у вас дней?`, chips = [tt`Один день`, tt`Два дня`, tt`Три дня`, tt`Неделя`], o = (say, cards) => ({ say: [...say, ask], cards, chips, t });
  if (t.ids.length === 1) return o([`${nameOf(t.ids[0])}. ${GUIDE[t.ids[0]].story[0]}`, closed(t.ids[0], t.at ? dateOf(t) : undefined) ? shutSay(t.ids[0], t.at ? dateOf(t) : undefined) : t.at ? off(t.ids[0], dateOf(t)) ? `${tt`Это не сезон для поездки туда.`} ${GUIDE[t.ids[0]].season}` : '' : !summer && GUIDE[t.ids[0]].summer ? tt`Сейчас туда дорога может быть закрыта снегом, такая поездка для лета.` : ''].filter(Boolean), t.ids);
  if (t.dest === 'lake' || t.want.includes('lake')) return o([t.car === false ? tt`Без машины до озера ходит маршрутка: до Чолпон-Аты 350–600 сомов, до Каракола 500–650.` : tt`Северный берег озера пляжный и живой, южный тише: там каньоны и красные скалы.`, summer ? '' : tt`Зимой у озера тихо, а у Каракола катаются на лыжах.`].filter(Boolean), ['cholpon', 'karakol', 'jetioguz']);
  if (t.car === false) return o(t.want.includes('mountain') || t.want.includes('view') ? [tt`Машина не нужна: до ворот Ала-Арчи ходит автобус № 1 из центра Бишкека, 50 сомов.`, tt`Если есть дня три, на маршрутке можно доехать до Каракола. Оттуда рядом Джети-Огуз и Каракольское ущелье.`] : [tt`Без машины легко доехать до Ала-Арчи и Бураны, а с ночёвкой до Иссык-Куля.`], t.want.includes('mountain') ? ['alaarcha', 'jetioguz', 'karakolgorge'] : ['alaarcha', 'burana', 'cholpon']);
  if (!t.want.length) return o([tt`Ближе всего к Бишкеку Ала-Арча и Бурана, с ночёвкой хорош Иссык-Куль.`, t.money ? tt`Деньги учту: ${num(t.money)} сомов.` : ''].filter(Boolean), ['alaarcha', 'burana', 'cholpon']);
  const l = PLACES.map(p => p.id).filter(x => fits(t, summer, x) && x !== 'malbazaar').map(x => [x, kindScore(t, x) * 100 - road(HOME, x).min / 6]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]);
  return o([tt`Под ваши пожелания ближе всего: ${l.map(nameOf).join(', ')}.`, t.money ? tt`Деньги учту: ${num(t.money)} сомов.` : ''].filter(Boolean), l);
}

// Вход для языковой модели: условия уже разобраны, остаётся собрать план
export function make(d, old) {
  const list = (a, ok) => [...new Set(Array.isArray(a) ? a.filter(ok) : [])], known = id => !!byId(id), n = (v, lo, hi) => Number.isFinite(+v) && +v > 0 ? Math.min(hi, Math.max(lo, Math.round(+v))) : undefined;
  if (!d.at && ['summer', 'winter'].includes(d.season)) d = { ...d, ...when(` ${d.season} `) };
  const t = { days: n(d.days, 1, 14), money: n(d.budget_som, 300, 1e7), per: d.budget_per_person, men: n(d.people, 1, 12), car: d.car, kids: d.kids, cheap: d.cheap, bed: d.count_lodging, at: d.at, by: d.by, dest: ['lake', 'south', 'bishkek'].includes(d.area) ? d.area : undefined, base: d.stay_in_bishkek, ids: list(d.must_places, known), drop: list(d.skip_places, known), not: list(d.avoid, k => k in LIKE()), want: list(d.interests, k => k in WANT) };
  t.ids = t.ids.filter(x => !t.drop.includes(x)); if (!t.days) return { error: 'days is required: ask the person how many days they have' };
  const far = t.ids.find(x => road(HOME, x).min > 240) || (t.dest === 'lake' && 'cholpon') || (t.dest === 'south' && 'sulayman');
  if (t.days < 3 && t.want.includes('ski') && t.dest !== 'lake' && !t.ids.includes('karakolgorge')) return { error: 'No route is needed for a short ski trip: most ski bases are 33-49 km from Bishkek. Name 2 or 3 bases with prices from this list. Prices marked 2025 (Кашкулак, ЗиЛ, Орловка) may have gone up: always say so and advise to call. The other prices are for this season. Орловка had not opened by 23 December 2026. Тоо-Ашуу is 130 km away on a 3000 m pass, about two and a half hours, weekends only, and its own site still says the season is closed: advise to call first. The list goes from the nearest to the farthest: Кашка-Суу, Кашкулак, Политех are the closest. Never call Чункурчак near: it is 49 km away and takes up to an hour and a half. ' + SKI.map(skiSay).join(' ') };
  if (t.days === 1 && far) { const r = road(HOME, far); return { error: `Not realistic in one day: ${far} is ${kms(r.km)} km and ${hours(r.min)} one way. Tell the person, offer 2+ days or a near place (alaarcha, burana).` }; }
  return show(t, ' ');
}

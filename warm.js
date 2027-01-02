// Горячие источники у Иссык-Куля и в Чуйской области, которые работают и зимой. Часы, телефоны и точки: 2ГИС, сверено 31.12.2026.
// Чего источники не подтверждают (цену), о том так и сказано. Летние купальни (Алтын-Арашан, Чон-Кызыл-Суу) сюда не входят.
import { tt } from './i18n.js';
import { icon } from './icons.js';
import { freshItems } from './fresh.js';
const ASK = tt`цену спросите по телефону`;
export const WARM = [ // название, посёлок, часы, цена, важное, телефон, карточка 2ГИС, рядом с какими местами
  { id: 'kench', name: tt`Ак-Суу кенч`, at: tt`Теплоключенка, у Каракола`, open: '8:00–22:00', price: tt`400 сом за час`, more: tt`Четыре бассейна с разной водой и ледяная река рядом. Маршрутка 350 из Каракола`, tel: '996552726556', gis: 'bishkek/firm/70000001114212009', near: ['karakol', 'karakolgorge', 'altynarashan', 'pristan'] },
  { id: 'aska', name: tt`Аска`, at: tt`Теплоключенка, у Каракола`, open: '8:00–24:00', price: ASK, more: tt`Открыт позже других`, tel: '996702103434', gis: 'bishkek/firm/70000001095021363', near: ['karakol', 'karakolgorge', 'altynarashan'] },
  { id: 'bermet', name: tt`Ак-Бермет`, at: tt`Кара-Ой, у Чолпон-Аты`, open: '9:00–22:00', price: tt`350 сом`, more: tt`Семь бассейнов, вода 37–44°`, tel: '996555441615', gis: 'bishkek/firm/70000001027788812', near: ['cholpon', 'ruhordo', 'petro'] },
  { id: 'termal', name: 'Termal', at: tt`Чолпон-Ата`, open: '10:00–22:00', price: ASK, more: tt`Гости хвалят чистоту и детский бассейн`, tel: '996707773301', gis: 'cholpon-ata/firm/70000001062871764', near: ['cholpon', 'ruhordo', 'petro', 'bosteri'] },
  { id: 'kaynar', name: tt`Кайнар`, at: tt`Сары-Ой, между Тамчы и Чолпон-Атой`, open: '10:00–17:30', price: ASK, more: tt`Бассейны от прохладного до горячего. Бывает людно`, tel: '996509908709', gis: 'bishkek/firm/70000001032363673', near: ['tamchy'] },
  { id: 'keremet', name: tt`Керемет-Суу`, at: tt`Чон-Орукту, по дороге в Каракол`, open: '8:00–21:00', price: tt`раньше 200 сом за два часа`, more: tt`Каменные бассейны на северном берегу`, tel: '996550919891', gis: 'bishkek/firm/70000001027784152', near: ['semenov'] },
  { id: 'juuku', name: tt`Жууку-Жылуу суу`, at: tt`Горы за селом Саруу, южный берег`, open: '8:00–22:00', price: ASK, more: tt`Есть кафе. Зимой спросите, чиста ли дорога`, tel: '996555778830', gis: 'bishkek/firm/70000001117001207', near: ['juuku'] },
  { id: 'teplye', chuy: true, name: tt`Тёплые ключи`, at: tt`Ущелье Аламедин, 35 км от Бишкека`, open: '10:00–22:00', price: ASK, more: tt`Бассейны с минеральной водой, рядом кафе`, tel: '996550111546', gis: 'bishkek/firm/70000001089867642', near: ['alamedingorge'] },
  { id: 'iata', chuy: true, name: tt`Санаторий Иссык-Ата`, at: tt`Ущелье Иссык-Ата`, open: tt`бассейн 9:00–21:00, вторник с 12:00, понедельник закрыт`, price: tt`в 2023 году от 100 сом`, more: tt`Курорт работает с 1891 года, рядом камень с Буддой`, tel: '996990250000', gis: 'bishkek/firm/70000001025193767', near: ['issykata'] }];
freshItems('warm', WARM);
const T = 'https://www.trvlogue.com/en/ak-suu-hot-springs-karakol', K = 'https://eurasia.travel/kyrgyzstan/cholpon-ata/';
const SRC = { kench: [['Trvlogue: Ak-Suu, 2026', T]], bermet: [['Eurasia.travel: Ak-Bermet', K]], keremet: [['Eurasia.travel: Keremet-Suu', K]], iata: [['too.kg: Иссык-Ата', 'https://too.kg/issyk-ata/']], teplye: [['Sxodim: Тёплые ключи', 'https://sxodim.com/bishkek/place/baza-otdyha-teplye-klyuchi']] };
const line = full => w => `<li><a href="https://2gis.kg/${w.gis}" target="_blank" rel="noopener"><b>${w.name}</b><span>${w.at}</span><span>${w.open}${!full && w.price === ASK ? '' : ', ' + w.price}</span>${full ? `<span>${w.more}</span>` : ''}</a><a class="ib" href="tel:+${w.tel}" aria-label="${tt`Позвонить: ${w.name}`}">${icon('phone', 22)}</a></li>`;
const CARE = tt`Возьмите купальник, полотенце и тапочки. Сидите минут по двадцать и остывайте. Беременным и при больном сердце сначала спросите врача.`;
const foot = `<p class="mut small">${CARE} ${tt`Часы сверены по 2ГИС 31 декабря 2026 года, в праздники они меняются: позвоните до выезда.`}</p>`;
export const warmNear = id => WARM.filter(w => w.near.includes(id));
export const cold = (m = new Date().getMonth()) => m > 9 || m < 4; // с ноября по апрель греться нужнее, чем купаться
export const warmFold = () => `<details class="fold" id="warms"${cold() ? ' open' : ''}><summary>${tt`Горячие источники`}</summary><p class="mut">${tt`Работают весь год. Нажмите на название, и откроется 2ГИС с дорогой и отзывами. Если цены нет, спросите по телефону.`}</p><ul class="warm">${WARM.filter(w => !w.chuy).map(line(false)).join('')}</ul>${foot}</details>`;
export const warmBox = id => { const l = warmNear(id); return l.length ? `<section id="warm"><h2>${tt`Погреться рядом`}</h2><ul class="warm">${l.map(line(true)).join('')}</ul>${foot}</section>` : ''; };
export const warmSrc = id => { const m = new Map(warmNear(id).flatMap(w => [['2ГИС: ' + w.name, 'https://2gis.kg/' + w.gis], ...(SRC[w.id] || [])])); return [...m]; };
export const warmSay = w => `${w.name}: ${w.at}, ${w.open}, ${w.price}.`;
// Источник назвали по имени. «Аска» слишком похожа на обычные слова, поэтому только со словом «источник»
const NAMES = { teplye: /тепл\S* ключ|t[ey]+o?plye/, iata: /(бассейн|санатор|источник|pool|sanatorium|spring)\S* .*[иы]с+[ыи]к ?ат|[иы]с+[ыи]к ?ат\S* .*(бассейн|санатор|источник|булак)|ys+yk ?ata .*(pool|spring)|is+yk ?ata .*(pool|spring)/, kench: /ак ?суу ?кенч|ak ?suu ?kench|источник\S* ак ?суу/, bermet: /ак ?бермет|ak ?bermet/, termal: / termal | термал /, kaynar: / кайнар|kaynar|kainar/, keremet: /керемет ?суу|keremet ?suu/, juuku: /жылуу ?суу|jyluu ?suu/, aska: /источник\S* аска | aska / };
export const warmNamed = s => WARM.find(w => NAMES[w.id].test(s));

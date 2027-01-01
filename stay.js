// Жильё с телефонами и ценами. Сверено 30.12.2026: телефоны из OpenStreetMap и с сайтов гостиниц, цены с их сайтов и из каталога Meiman.
// Цена стоит у дома, только если она найдена именно для него; рядом с посёлком показан обычный разброс.
import { tt, tr, LANG } from './i18n.js';
import { icon } from './icons.js';
import { num } from './cost.js';
import { isPeak } from './trip.js';

// [имя, долгота, широта, телефон, есть WhatsApp, год данных о телефоне, цена от, откуда цена, важное]. Зимняя работа: отзывы гостей за декабрь 2026 в 2ГИС и прайс базы
const STAY = {
  cholponata: [['Три Короны', 77.091, 42.636, '996558085002', 1, 2026, 3500, 'https://3korony.com/ru']],
  karakol: [['Teskey', 78.4072, 42.4904, '996555814813', 0, 2026, 2800, 'https://teskeyalatoo.com'], ['Снежный Барс', 78.4111, 42.4881, '996704250581', 0, 2026, 3000, 'snow-leopard-hostel-karakol--5505'],
    ['Nomad', 78.4011, 42.4816, '996704115566', 0, 2026, 4000, 'https://2gis.kg/karakol/firm/70000001030035280', tt`Работает зимой, есть трансфер на лыжную базу`], ['Hills', 78.4142, 42.4442, '996998559999', 0, 2026, 4000, 'https://2gis.kg/karakol/firm/70000001096870594', tt`Работает зимой, стоит на южном краю города, ближе к ущелью`],
    [tt`Гостиница лыжной базы`, 78.4659, 42.4082, '996772534081', 0, 2026, isPeak() ? 8000 : 5000, 'https://karakol-ski.kg/price', tt`У самых подъёмников. С 26 декабря по 12 января дороже`]],
  bishkek: [['OloloYurt', 74.5973, 42.8605, '996705990060', 0, 2026, 1300, 'hostel-ololoyurt-bishkek--6029'], ['Futuro', 74.6545, 42.8764, '996312986868', 0, 2026, 5700, 'https://futuro.kg/'], ['Акжола', 74.5697, 42.8855, '996502986888', 1, 2026, 5500, 'akjola-hotel-bishkek--1079']],
  kajisay: [['Вера', 77.1714, 42.157, '996555206213', 1, 2026, 1100, 'https://www.veratravel.ru/prices/prices.html'], ['Натали', 77.1704, 42.1611, '996773614604', 0, 2026, 1400, 'https://www.natalihotel.asia/']],
  tamga: [['Coral, Тосор', 77.4468, 42.1726, '996709155580', 0, 2026, 5000, 'https://coralhotel.kg']],
  bokonbaevo: [['Коломто', 76.9975, 42.1218, '', 0, 2026, 1600, 'kolomto-guest-house-v-bokonbaevo--1361']],
  chonkemin: [['Бермет, Шабдан', 76.0738, 42.7317, '', 0, 2026, 1500, 'gostevoy-dom-bermet-v-shabdan--2738'], ['Мадина, Шабдан', 76.0918, 42.7382, '', 0, 2026, 2300, 'madina-v-shabdan--6886']],
  kolsuu: [['Kel Suu Yurt Camp', 76.397, 40.7492, '', 0, 2026, 1500, 'kel-suu-yurt-camp-at-bashi--3111']],
  sarymogol: [['CBT Сары-Могол', 72.8848, 39.6737, '', 0, 2026, 1500, 'https://nomadsland.travel/en/before-you-go/kyrgyzstan/places-to-stay/guest-house/cbt-sary-mogol-guesthouse']],
  toktogul: [['Акбермет', 72.9528, 41.8775, '', 0, 2026, 2800, 'gostinica-akbermet-toktogul--3154']],
  suusamyr: [['Турань, юрты', 73.8159, 42.2544, '', 0, 2026, 4000, 'turan-camp-v-suusamyr--3629']],
  arkyt: [['Сабира', 71.9585, 41.7988, '', 0, 2026, 1000, 'mrs-sabira-arkit--3404']],
  arslanbob: [['Riverside', 72.9077, 41.3382, '', 0, 2026, 1600, 'gostevoy-dom-riverside-arslanbob--6275']],
  osh: [['Акун', 72.7974, 40.5256, '996553993211', 0, 2026, 3000, 'akun-otel-osh--2234'], ['TES', 72.8028, 40.5226, '996554554985', 0, 2026, 6200, 'https://www.tes.kg/']],
  kochkor: [['Шырдак', 75.7691, 42.2135, '', 0, 2026, 1700, 'shyrdak-guest-house-kochkor--3876']],
  naryn: [['Кундуз', 76.0178, 41.4239, '', 0, 2026, 1500, 'gostinica-kunduz-naryn--2850'], ['Dadow', 75.9565, 41.4244, '', 0, 2026, 1600, 'dadow-guesthouse-naryn--2790']],
  tamchy: [['Tamchy Plus', 76.6776, 42.568, '', 0, 2026, 2300, 'tamchy-plus-v-tamchy--1133'], ['Чынар', 76.6767, 42.5686, '', 0, 2026, 6000, 'gostevoy-dom-chynar-v-tamchy--2435']],
  balykchy: [['Тянь-Шань', 76.2063, 42.4554, '', 0, 2026, 1500, 'tyan-shan-balykchy--4950'], ['Уют', 76.2293, 42.4656, '', 0, 2026, 2000, 'gostevoy-dom-uyut-balykchy--1317'], ['Visit Balykchy', 76.1912, 42.46, '', 0, 2026, 3400, 'visit-balykchy-balykchy--1306']],
  tokmok: [['Гостиница в Токмоке', 75.3029, 42.8334, '', 0, 2026, 2500, 'gostinica-v-tokmoke-tokmok--5235']]
};
// Обычная цена: [от, до, r - за номер или p - с человека с ужином и завтраком, источник]. y - живут в юртах, только летом
const $ = s => document.querySelector(s), M = ['Meiman', 'https://meiman.kg/kyrgyzstan'], ABOUT = {
  bishkek: [1000, 4500, 'r', M], karakol: [2400, 5000, 'r', M], cholponata: [1600, 3000, 'r', M], tamchy: [2300, 6000, 'r', M], balykchy: [2000, 4400, 'r', M], chonkemin: [1500, 4600, 'r', M],
  tamga: [2000, 5000, 'r', M], bokonbaevo: [2000, 5000, 'r', M], arkyt: [2000, 2400, 'r', M], osh: [900, 3000, 'r', M], kochkor: [1400, 3000, 'r', M], naryn: [1600, 3600, 'r', M], toktogul: [2800, 3600, 'r', M],
  sonkul: [1500, 2250, 'p', ['Central Asia Guide', 'https://central-asia.guide/kyrgyzstan/destinations-kg/naryn/song-kul/']], tashrabat: [1500, 2000, 'p', ['This is Kyrgyzstan', 'https://thisis-kyrgyzstan.com/guides/tash-rabat-guide']], arashan: [1300, 3000, 'p', ['KG Nomad', 'https://kgnomad.com/destinations/altyn-arashan/']] };
const SUMMER = ['sonkul', 'tashrabat', 'kolsuu', 'arashan', 'sarymogol'];
export const TOWNS = { bishkek: tt`Бишкек`, cholponata: tt`Чолпон-Ата`, karakol: tt`Каракол`, balykchy: tt`Балыкчы`, tamchy: tt`Тамчы`, bokonbaevo: tt`Боконбаево`, kajisay: tt`Каджи-Сай`, tamga: tt`Тамга`, arashan: tt`Алтын-Арашан`, kochkor: tt`Кочкор`, sonkul: tt`Сон-Куль`, naryn: tt`Нарын`, tashrabat: tt`Таш-Рабат`, kolsuu: tt`Кёль-Суу`, chonkemin: tt`Чон-Кемин`, tokmok: tt`Токмок`, suusamyr: tt`Суусамыр`, toktogul: tt`Токтогул`, arkyt: tt`Аркыт, Сары-Челек`, arslanbob: tt`Арсланбоб`, osh: tt`Ош`, sarymogol: tt`Сары-Могол, Тулпар-Куль` };

// Где ночуют у каждого места гида
const NEAR = { issykkul: 'cholponata', cholpon: 'cholponata', saltlake: 'bokonbaevo', ruhordo: 'cholponata', petro: 'cholponata', semenov: 'cholponata', tamchy: 'tamchy', balykchy: 'balykchy', boom: 'balykchy', konorchek: 'balykchy', burana: 'tokmok', tokmok: 'tokmok', kegety: 'tokmok', chonkemin: 'chonkemin', karakol: 'karakol', trinity: 'karakol', pristan: 'karakol', karakolgorge: 'karakol', jetioguz: 'karakol', santash: 'karakol', altynarashan: 'arashan', alakul: 'arashan', skazka: 'kajisay', kajisay: 'kajisay', barskoon: 'tamga', tamgatash: 'tamga', juuku: 'tamga', bosteri: 'cholponata', malbazaar: 'karakol', bokonbaevo: 'bokonbaevo', sonkul: 'sonkul', tashrabat: 'tashrabat', kolsuu: 'kolsuu', tulparkul: 'sarymogol', toktogul: 'toktogul', suusamyr: 'suusamyr', sarychelek: 'arkyt', arslanbob: 'arslanbob', sulayman: 'osh', dangi: 'osh', alay: 'sarymogol', suyab: 'tokmok', shamshy: 'tokmok' };
export const townOf = p => NEAR[p.id] || (p.city || ['alaarcha', 'atabeyit', 'alamedingorge', 'issykata', 'belogorka', 'chunkurchak', 'kashkasuu', 'koltor', 'les', 'rotfront', 'tuyuk'].includes(p.id) ? 'bishkek' : '');

const ABC = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
const name = s => { const t = tr(s); return LANG === 'en' ? t.replace(/[а-я]/gi, c => { const x = ABC[c.toLowerCase()] ?? c; return c === c.toLowerCase() ? x : x[0].toUpperCase() + x.slice(1); }) : t; };
const show = t => `+${t.slice(0, 3)} ${t.slice(3, 6)} ${t.slice(6, 9)} ${t.slice(9)}`, page = u => u.startsWith('http') ? u : 'https://meiman.kg/estates/' + u, host = u => u.startsWith('http') ? new URL(u).host.replace('www.', '') : 'Meiman';
const range = k => { const a = ABOUT[k]; return !a ? '' : a[2] === 'p' ? tt`${num(a[0])}–${num(a[1])} сом с человека, с ужином и завтраком` : tt`${num(a[0])}–${num(a[1])} сом за номер`; };
const card = ([n, x, y, tel, wa, year, som, src, more]) => `<li><div><b>${name(n)}</b><em>${tt`от ${num(som)} сом`}</em></div>${more ? `<p>${more}</p>` : ''}
  <p class="mut small">${tel ? show(tel) : tt`Телефона нет, бронь через каталог`}. ${tt`Цена:`} <a href="${page(src)}" target="_blank" rel="noopener">${host(src)}</a></p>
  <div class="btns">${tel ? `<a class="btn" href="tel:+${tel}">${icon('phone', 20)}${tt`Позвонить`}</a>` : `<a class="btn" href="${page(src)}" target="_blank" rel="noopener">${tt`Открыть бронь`}</a>`}${wa ? `<a class="btn" href="https://wa.me/${tel}" target="_blank" rel="noopener">WhatsApp</a>` : ''}<a class="btn" href="https://www.google.com/maps/search/?api=1&query=${y},${x}" target="_blank" rel="noopener">${icon('map', 20)}${tt`На карте`}</a></div></li>`;
const usual = k => `${range(k) ? `<p class="usual"><span>${tt`Обычно здесь`}</span><b>${range(k)}</b></p>` : ''}${SUMMER.includes(k) ? `<p class="mut small">${tt`Здесь живут летом, примерно с июня по сентябрь. Возьмите наличные и позвоните заранее.`}</p>` : ''}`;
const list = k => `${usual(k)}<ul class="stays">${STAY[k].map(card).join('')}</ul>`;

// Есть ли что показать и обычная цена коротко: для ночёвки в плане
export const beds = k => (STAY[k] || []).map(h => ({ name: h[0], phone: '+' + h[3], price_from_som: h[6] || 'unknown' }));
export const stayIn = p => { const k = townOf(p); return { town: STAY[k] ? k : '', price: k ? range(k) : '' }; };

// Страница посёлка: открывается из ночёвки в плане
export function stay() {
  const h = location.hash.split('=')[1], now = STAY[h] ? h : 'bishkek', a = ABOUT[now]?.[3];
  $('#body').innerHTML = `<section><h1>${tt`Где ночевать: ${TOWNS[now]}`}</h1><p class="mut">${tt`Звоните хозяевам напрямую. Летом цены выше, поэтому цену и свободные места спросите до приезда.`}</p></section>
    <section id="stay">${list(now)}</section>
    <section style="padding-bottom:28px"><p class="mut small">${tt`Сверено 30 декабря 2026 года. Сапар не берёт денег с гостиниц и сам в них не ночевал: отзывы посмотрите в 2ГИС.`} ${tt`Телефоны: сайты гостиниц и © участники OpenStreetMap.`}${a ? ` ${tt`Обычная цена:`} <a href="${a[1]}" target="_blank" rel="noopener">${a[0]}</a>.` : ''}</p></section>`;
}

// Для «Что рядом»: тот же дом на карте, если точки почти совпали
const KM = (a, b) => Math.hypot((a[0] - b[0]) * 111.3 * Math.cos(a[1] * Math.PI / 180), (a[1] - b[1]) * 111.3);
export const stayBy = at => { let best, d = .02; for (const l of Object.values(STAY)) for (const s of l) { const k = KM(at, [s[1], s[2]]); if (k < d) { d = k; best = s; } } return best && { tel: best[3], som: best[6] }; };


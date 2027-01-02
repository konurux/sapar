// Лыжные базы у Бишкека. Часы, телефоны и точки: 2ГИС, километры: OSRM от центра, сверено 31.12.2026.
// Цены: 24.kg от 23.12.2026 и сайты баз, сверено 01.01.2027. У Кашкулака, ЗиЛ и Орловки новых цен не нашли, стоят 2025 года.
// ЗиЛ открылся 28.12.2026 (отзыв в 2ГИС). Тоо-Ашуу: 24.kg пишет, что работает, а сайт базы ещё показывает «сезон закрыт» и цену 1500.
import { tt } from './i18n.js';
import { icon } from './icons.js';
import { freshItems } from './fresh.js';
import { isSki } from './trip.js';
const was = (a, b) => b ? tt`в 2025 году ${a} сомов, в выходные ${b}` : tt`в 2025 году ${a} сомов`;
export const SKI = [ // название, км, трасс, часы, цена взрослого на день, важное, телефон, карточка 2ГИС
  { id: 'kashka', name: tt`Кашка-Суу`, km: 34, runs: 5, open: '10:00–16:00', price: tt`${1600} сомов, в выходные и праздники ${1900}`, more: tt`Вечернее катание с 19 до 22`, tel: '996550107522', gis: 'bishkek/firm/70000001025190787' },
  { id: 'kashkulak', name: tt`Кашкулак`, km: 34, runs: 3, open: '10:00–22:00', price: was(1200, 1600), more: tt`Приезжают по записи`, tel: '996777727913', gis: 'bishkek/firm/70000001059192992' },
  { id: 'polytech', name: tt`Политех`, km: 33, runs: 5, open: '10:00–16:00', price: tt`${1000} сомов, в выходные и праздники ${1400}`, more: tt`Есть каток. Перед выездом позвоните`, tel: '996555965595', gis: 'bishkek/firm/70000001025190872' },
  { id: 'zil', name: tt`ЗиЛ`, km: 37, runs: 4, open: '10:00–16:00', price: was(1100, 1500), more: tt`Сезон открыли 28 декабря`, tel: '996555094609', gis: 'bishkek/firm/70000001025183993' },
  { id: 'aktash', name: tt`Ак-Таш`, km: 38, runs: 4, open: '9:00–21:00', price: tt`${1200} сомов в любой день`, more: tt`Детям до 12 лет ${600}`, tel: '996775007710', gis: 'bishkek/firm/70000001025185128' },
  { id: 'chunkurchak', name: tt`Чункурчак`, km: 49, runs: 4, open: '10:00–16:00', price: tt`${1700} сомов, в выходные и праздники ${2000}`, more: tt`Детям до 12 лет ${1200} и ${1500}. Лыжи напрокат от 600, карта для подъёмника 300`, tel: '996558586898', gis: 'bishkek/firm/70000001025181520' },
  { id: 'orlovka', name: tt`Орловка`, km: 108, runs: 4, open: '10:00–16:00', price: was(1000, 1500), more: tt`23 декабря ещё не открылась. Ехать около двух часов, сначала позвоните`, tel: '996701787828', gis: 'orlovka/firm/70000001019356173' },
  { id: 'tooashuu', name: tt`Тоо-Ашуу`, km: 130, runs: 3, open: tt`только сб и вс`, price: tt`${1700} сомов, детям 6–12 лет ${1000}`, more: tt`Высота 3000 метров, ехать около двух с половиной часов. На сайте базы ещё написано «сезон закрыт», поэтому сначала позвоните`, tel: '996701797480', gis: 'bishkek/firm/70000001071793595' }];
freshItems('ski', SKI);
const line = b => `<li><a href="https://2gis.kg/${b.gis}" target="_blank" rel="noopener"><b>${b.name}</b><span>${tt`${b.km} км от Бишкека, трасс: ${b.runs}, ${b.open}`}</span><span>${tt`День: ${b.price}`}</span>${b.more ? `<span>${b.more}</span>` : ''}</a><a class="ib" href="tel:+${b.tel}" aria-label="${tt`Позвонить: ${b.name}`}">${icon('phone', 22)}</a></li>`;
const SRC = [['2ГИС', 'https://2gis.kg/bishkek/search/%D0%B3%D0%BE%D1%80%D0%BD%D0%BE%D0%BB%D1%8B%D0%B6%D0%BD%D0%B0%D1%8F%20%D0%B1%D0%B0%D0%B7%D0%B0'], ['chunkurchak.kg', 'https://www.chunkurchak.kg/'], ['kashka-suu.kg', 'https://kashka-suu.kg/prices'], ['24.kg', 'https://24.kg/article/bazy-ekipirovki-i-ski-passy-skolko-stoit-gornolyzhnyj-otdyh-v-kyrgyzstane']];
// В области список свёрнут и виден только зимой, а по поиску «лыжи» раскрыт всегда
export const skiFold = open => isSki() || open ? `<details class="fold" id="skis"${open ? ' open' : ''}><summary>${tt`Лыжные базы у Бишкека`}</summary><p class="mut">${tt`Нажмите на название, и откроется 2ГИС с дорогой и отзывами.`}</p><ul class="warm">${SKI.map(line).join('')}</ul><p class="mut small">${tt`Цена за взрослый ски-пасс на день. У Кашкулака, ЗиЛ и Орловки новых цен мы не нашли, там стоят цены 2025 года. Перед выездом позвоните и спросите про цену, снег и дорогу.`} ${tt`Источники:`} ${SRC.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join(', ')}</p></details>` : '';
export const SKI_WORD = /лыж|сноуборд|ски ?пас|подъемник|чанга|\bski|snowboard/;
export const skiSay = b => `${b.name}: ${tt`${b.km} км от Бишкека, трасс: ${b.runs}, ${b.open}`}. ${tt`День: ${b.price}`}.`;
const NAMES = { kashka: /кашка ?су|kashka ?su/, kashkulak: /кашкулак|kashkulak/, polytech: /политех|polytech/, zil: / зил| zil /, aktash: /ак ?таш |ak ?tash /, chunkurchak: /ч[уо]нкурчак|chunkurchak/, orlovka: /орловк|orlovka/, tooashuu: /тоо ?ашуу?|too ?ashuu?/ };
export const skiNamed = s => SKI.find(b => NAMES[b.id].test(s));

// Рафтинг, параплан и лошади у Бишкека. Реки, месяцы и телефон: rafting.kg, часы и телефоны: 2ГИС, километры: OSRM от центра. Сверено 01.01.2027
// Свежих цен в сомах никто не публикует: не выдумывать. Сутки верхом с проводником: Kyrgyzstan Guides, октябрь 2026
// Ala-archa horse tour не советуем: в декабре 2026 подробно жаловались, что вместо трёх часов катали полчаса
import { tt } from './i18n.js';
import { icon } from './icons.js';
import { freshItems } from './fresh.js';
const PHONE = { raft: '996773772994', fly: '996999605605', rancho: '996703963010', kojo: '996999012310' }, gis = id => `https://2gis.kg/bishkek/firm/${id}`;
export const DO = [
  { id: 'raft', name: tt`Рафтинг по реке Чу`, by: 'Rafting.kg', url: 'https://rafting.kg/', say: [tt`Участок попроще: 19 км, около полутора часов, с мая по октябрь. Он по дороге на Иссык-Куль`, tt`В Боомском ущелье пороги сложнее, там сплавляются с мая по сентябрь`] },
  { id: 'fly', name: tt`Параплан с инструктором`, by: 'FlyChaikin', url: gis('70000001116110242'), say: [tt`Летают у Ата-Бейита. Каждый день 9:00–18:00, по записи`, tt`Полёт зависит от ветра, поэтому держите запасной день`] },
  { id: 'rancho', name: tt`Лошади в Арашане`, by: 'Horse Rancho', url: gis('70000001100044457'), say: [tt`${23} км от Бишкека. Каждый день ${'8:00–22:00'}, по записи`] },
  { id: 'kojo', name: tt`Лошади в Кожомкуле`, by: tt`Центр конных прогулок`, url: gis('70000001118994994'), say: [tt`${14} км от Бишкека. Каждый день ${'10:00–19:00'}, по записи`] }].map(d => ({ ...d, tel: PHONE[d.id] }));
freshItems('do', DO);
const LONG = tt`Верхом на несколько дней ездят летом, чаще всего к Сон-Кулю. День с лошадью и проводником стоит примерно 2500–4000 сомов.`, SRC = [['Rafting.kg', 'https://rafting.kg/'], ['2ГИС', 'https://2gis.kg/bishkek'], ['Kyrgyzstan Guides', 'https://kyrgyzstanguides.com/kyrgyzstan-horse-trekking-guide/']];
export const doFold = open => `<details class="fold" id="do"${open ? ' open' : ''}><summary>${tt`Рафтинг, параплан, лошади`}</summary><p class="mut">${tt`Свежих цен в интернете нет. Позвоните и сразу спросите, сколько стоит и что входит.`}</p><ul class="warm">${DO.map(d => `<li><a href="${d.url}" target="_blank" rel="noopener"><b>${d.name}</b><span>${d.by}</span>${d.say.map(t => `<span>${t}</span>`).join('')}</a><a class="ib" href="tel:+${d.tel}" aria-label="${tt`Позвонить: ${d.by}`}">${icon('phone', 22)}</a></li>`).join('')}</ul><p class="mut">${LONG}</p><p class="mut small">${tt`Сверено 1 января 2027 года.`} ${tt`Источники:`} ${SRC.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join(', ')}</p></details>`;
export const RAFT = /рафтинг|сплав|\braft/, FLY = /параплан|paraglid/, HORSE = /лошад|верхом| кон(и|ях|ные|ная|ную) |horse|ат мин/;
export const DO_WORD = /рафтинг|сплав|\braft|параплан|paraglid|лошад|верхом|конн(ая|ые|ую|ый)|horse|ат мин/;
const call = d => tt`${d.by}, телефон ${'+' + d.tel}.`, one = id => DO.find(d => d.id === id);
export const doSay = d => `${d.name}. ${d.say.join('. ')}. ${call(d)}`;
const PRICE = tt`Свежей цены я не нашёл, спросите по телефону.`;
export const doAnswer = s => RAFT.test(s) ? { say: [doSay(one('raft')), PRICE], cards: ['boom'] } : FLY.test(s) ? { say: [doSay(one('fly')), PRICE], cards: ['atabeyit'] } : undefined;
export const horses = () => ({ say: [[one('rancho'), one('kojo')].map(doSay).join(' '), PRICE, LONG], cards: ['chonkemin', 'sonkul'] });
export const doLink = () => [tt`Рафтинг, параплан, лошади`, 'places.html#do'];
// Ремёсла и клубника: листовки chuitourism.com без даты, последние записи обоих в Instagram 2025 года, музей: Кабар от 29.09.2026. Сверено 01.01.2027
const CALL = tt`Цена из листовки, она могла измениться. Последние записи в их Instagram за 2025 год, поэтому сначала позвоните.`;
const CLAY = tt`У башни Бурана расписывают керамику: около часа, кувшин забираете с собой. Взрослым ${800} сомов, детям ${500}. Телефон ${'+996707152020'}.`, FELT = tt`В Бишкеке мастер-классы по войлоку и ткани бывают в Музее искусств, в Центре традиционных ремёсел. Нужны билет в музей и запись: ${'+996550993677'}. Ближайшую дату спросите по телефону.`;
const BERRY = tt`В селе Бурана есть клубничная ферма: собираете ягоды сами и пьёте чай с хозяевами. С мая по октябрь, с 10 июня по 10 июля перерыв. Взрослым ${800} сомов, детям 4–10 лет ${500}. Запись за три дня: ${'+996700652272'}.`;
export const CRAFT = [FELT, CLAY, BERRY, CALL], CRAFT_WORD = /клубни[кч]|strawberr|кулпунай|керамик|ceramic|pottery|гончар|карапа|мастер ?класс|master ?class|workshop|ремесл|craft|кол онор|(валять|свалять|сделать|научиться|make|making) .*(войлок|шырдак|felt|shyrdak)/;
export const craftSay = s => !CRAFT_WORD.test(s) ? undefined : /клубни[кч]|strawberr|кулпунай/.test(s) ? { say: [BERRY, CALL], cards: ['burana'] } : /керамик|ceramic|pottery|гончар|карапа/.test(s) ? { say: [CLAY, CALL], cards: ['burana'] } : { say: [FELT, CLAY, CALL], cards: ['finearts', 'burana'] };

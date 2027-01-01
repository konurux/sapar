// Что попробовать на Иссык-Куле. Сверено 30.12.2026. Рыбу из озера не советуем: её лов и продажа запрещены до 21.07.2029
import { tt } from './i18n.js';
import { icon } from './icons.js';
export const EAT = [ // [блюдо, что это и где, цена, ссылка: место или адрес, надпись ссылки]
  ['ashlan', tt`Ашлян-фу`, tt`Холодный острый суп с лапшой и крахмальным желе, главное блюдо Каракола. Ищите ряд ашлян-фу у рынка Бугу, из кафе там чаще всего хвалят «У Саиды». Берите к нему жареный пирожок.`, tt`70–150 сомов`],
  ['dinner', tt`Дунганский ужин`, tt`Восемь домашних блюд и рассказ хозяев в селе у Каракола. Ашлян-фу учат готовить самому. Нужна группа от четырёх человек и запись заранее.`, tt`от 1600 сомов с человека`, 'https://destinationkarakol.com/tours/cultural-tours/dungan-village-family-dinner/', tt`Записаться на ужин`],
  ['lagman', tt`Лагман`, tt`Тянутая лапша с мясом и овощами. Бывает с бульоном, а босо лагман обжаривают. В Караколе его подают во многих кафе.`],
  ['trout', tt`Форель с фермы`, tt`На северном берегу, восточнее Ананьево, есть форелевая ферма «Ала Балык» с кафе. Стол бронируйте заранее.`, tt`около 1800 сомов за килограмм на углях`, 'https://2gis.kg/bishkek/firm/70000001033302661', tt`Ферма в 2ГИС`],
  ['kymyz', tt`Кумыс`, tt`Кислое кобылье молоко, немного хмельное. Свежий бывает с мая по сентябрь на горных пастбищах. Начните с половины пиалы.`],
  ['tea', tt`Облепиховый чай`, tt`Облепиха растёт вокруг всего озера. Чай из неё подают в кафе Каракола.`, tt`около 350 сомов за большой чайник`]];
export const FISH = tt`Рыбу, пойманную в самом озере, сейчас нельзя ни продавать, ни покупать: запрет действует до июля 2029 года. Спрашивайте форель с фермы.`;
const SRC = [['Destination Karakol', 'https://destinationkarakol.com/food-drink/kyrgyz-food/'], [tt`Кабар`, 'https://ru.kabar.kg/news/turisticheskij-karakol-krasivo-atmosferno-nedorogo/'], ['Megan Starr', 'https://www.meganstarr.com/karakol-travel-guide/'], ['Kaktus.media', 'https://kaktus.media/doc/550007_v_issyk_kyle_i_son_kyle_vveden_moratoriy_na_promyslovyy_vylov_ryby_na_tri_goda.html']];
export const eatFold = () => `<details class="fold" id="eats"><summary>${tt`Что попробовать`}</summary><dl>${EAT.map(([, n, t, som, u, b]) => `<div><dt>${n}</dt><dd>${t}${som ? ` <b>${som[0].toUpperCase() + som.slice(1)}.</b>` : ''}${u ? ` <a href="${u}" target="_blank" rel="noopener">${b}</a>` : ''}</dd></div>`).join('')}</dl><p class="mut small">${FISH}</p><p class="mut small">${tt`Источники:`} ${SRC.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join(', ')}</p></details>`;
const say = id => { const [, n, t, som] = EAT.find(x => x[0] === id); return `${n}. ${t}${som ? ` ${som[0].toUpperCase() + som.slice(1)}.` : ''}`; };
export const eatSay = s => /рыб|форел|чебак|чебач/.test(s) ? [say('trout'), FISH] : /ашл/.test(s) ? [say('ashlan')] : /дунган\S* (ужин|кухн|еда|блюд)/.test(s) ? [say('dinner'), say('ashlan')] : /кумыс|кымыз/.test(s) ? [say('kymyz')] : /облепих/.test(s) ? [say('tea')] : /лагман/.test(s) ? [say('lagman')] : null;
export const eatLake = () => [say('ashlan'), say('trout')];

// Кафе в предгорьях у Бишкека: самые оценённые в 2ГИС. Часы, средний чек, телефоны оттуда же, километры: OSRM от центра, сверено 31.12.2026
const cafe = (name, side, km, open, som, more, tel, gis) => ({ name, side, km, open, som, more, tel, gis });
export const HILLS = [ // side: по какой дороге. ala: к Ала-Арче, alam: к ущелью Аламедин
  cafe(tt`Форель в Кашка-Суу`, 'ala', 27, '10:30–21:00', 800, tt`Рыба на гриле, есть детская комната`, '996701369999', '70000001048668419'),
  cafe(tt`Узун-Булак Форель`, 'ala', 28, '10:00–22:00', 1000, tt`Форель, шашлык, плов, детский уголок`, '996703390239', '70000001098198068'),
  cafe(tt`Орун Апа`, 'ala', 25, '11:00–22:00', 1500, tt`Кыргызская кухня и рыба, детское меню. В понедельник открывают в 16:00`, '996503998866', '70000001080419788'),
  cafe(tt`Таймень Fish`, 'ala', 27, '11:00–23:00', 1500, tt`Панорамный вид, меню на английском. Во вторник и субботу открывают в 13:00`, '996705511116', '70000001063341915'),
  cafe(tt`Royal Fish`, 'alam', 20, '11:00–23:00', 2000, tt`Рыба, летняя веранда. В понедельник открывают в 12:00`, '996705520222', '70000001023455235'),
  cafe(tt`Көчмөндөр айылы`, 'ala', 15, '10:00–24:00', 1500, tt`Этнокомплекс с кыргызской кухней и живой музыкой`, '996224420320', '70000001095531854')];
const about = c => tt`${c.km} км от Бишкека, ${c.open}, средний чек ${c.som} сомов`;
export const hillSide = id => ({ alaarcha: 'ala', kashkasuu: 'ala', atabeyit: 'ala', alamedingorge: 'alam', chunkurchak: 'alam' })[id];
export const hillsFold = (open, side) => `<details class="fold" id="hills"${open ? ' open' : ''}><summary>${side ? tt`Поесть по дороге` : tt`Поесть в предгорьях`}</summary><p class="mut">${tt`Сюда бишкекчане ездят за форелью. Удобно заехать по дороге к Ала-Арче или Аламедину.`}</p><ul class="warm">${HILLS.filter(c => !side || c.side === side).map(c => `<li><a href="https://2gis.kg/bishkek/firm/${c.gis}" target="_blank" rel="noopener"><b>${c.name}</b><span>${about(c)}</span><span>${c.more}</span></a><a class="ib" href="tel:+${c.tel}" aria-label="${tt`Позвонить: ${c.name}`}">${icon('phone', 22)}</a></li>`).join('')}</ul><p class="mut small">${tt`Часы и средний чек из 2ГИС, 31 декабря 2026 года. В праздники и на выходных позвоните заранее.`}</p></details>`;
export const HILL_WORD = /форел|trout/;
// Кафе, названное по имени: s приходит строчными буквами
const NAMES = [/форель в кашка|forel in kashka|кашка ?суудагы форел/, /узун ?булак|uzun ?bulak/, /орун ?апа|orun ?apa/, /тайме?нь? ?(fish|фиш)|taimen/, /ro[yi]al ?fish|роял ?фиш/, /к[өо]чм[өо]нд[өо]р айыл|kochmondor/];
export const hillNamed = s => HILLS[NAMES.findIndex(r => r.test(s.replace(/-/g, ' ')))];
export const hillOne = c => [`${c.name}: ${about(c)}.`, `${c.more}. ${tt`Телефон: ${'+' + c.tel}.`}`];
// Ответ Акыла: у Аламедина одно кафе по пути, к Ала-Арче и Ата-Бейиту три
export const hillSay = id => { const l = id === 'alamedingorge' ? HILLS.filter(c => c.side === 'alam') : HILLS.slice(0, 3); return [(l.length > 1 ? tt`По дороге в горы, в Кашка-Суу, хвалят кафе с форелью.` : tt`По дороге, в селе Кой-Таш, есть рыбное кафе.`), ...l.map(c => `${c.name}: ${about(c)}.`)]; };

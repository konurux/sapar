// Ответы Акыла про окрестности Бишкека. Оценки, часы и телефоны: 2ГИС, такси до Бураны: Megan Starr, Ак-Бешим: Wikipedia, 24.kg. Сверено 31.12.2026
import { tt } from './i18n.js';
import { doAnswer, horses, doLink, craftSay } from './do.js';
import { kidsNamed, kidsSay, WHERE, phone } from './kids.js';
const AWAY = /иссык ?кул|issyk ?k|ысык ?к[оө]л|каракол|karakol|чолпон|cholpon|барскоон|barskoon|арсланбоб|arslanbob|нарын|naryn| ош |озер|lake/;
const TRIP = / (дн(я|ей|и)|день|выходн\S*|недел\S*|days?|weekend|week|кун\S*) | план|маршрут|route|itinerary/;
const HERE = /бишкек|bishkek|чуй|chuy|chui|рядом|недалеко|близко|near|close|жакын/;
const kidsLink = () => [tt`Бишкек с детьми`, 'places.html#kids'];
const link = () => [tt`Чуйская область`, 'places.html#chuy'];
export function chuySay(s, p) {
  const has = r => r.test(s), id = p && (p.id || p), free = !id || id === 'bishkek';
  // «Асман» и Zoobishkek. Зоопарк есть и в Караколе: о нём ответит brain.js
  const named = has(AWAY) || has(/бугу/) ? [] : kidsNamed(s);
  if (named.length) return { say: [named.map(kidsSay).join(' '), WHERE + ' ' + (named.length > 1 ? '' : phone(named[0])), named[0].id === 'zoo' && !has(/бишкек|bishkek/) ? tt`В Караколе есть свой зоопарк, «Бугу эне».` : ''].map(x => x.trim()).filter(Boolean), cards: [], link: kidsLink() };
  // Рафтинг и параплан. Поездку на несколько дней по-прежнему собирает планировщик
  { const d = !has(TRIP) && doAnswer(s); if (d) return { ...d, link: doLink() }; }
  { const c = !has(TRIP) && craftSay(s); if (c) return c; }
  // Такси: цену знаем только до Бураны, вход на место тут ни при чём
  if (has(/такси|taxi/) && has(/сколько|цен[аыу]|почем|стоит|стоимост|how much|price|cost|fare|канча/) && !has(/аэропорт|airport|манас |учак/) && id) return { say: id === 'burana' ? [tt`Такси из центра Бишкека до Бураны: путешественница называла 2500–3000 сомов в одну сторону.`, tt`Свежую цену покажет Яндекс Go. Договоритесь, чтобы водитель подождал часа полтора: у башни поймать машину трудно.`] : [tt`Точной цены такси не знаю, а придумывать не хочу. Свежую покажет Яндекс Go. Об обратной дороге договоритесь сразу.`], cards: [id] };
  if (has(/бурана|burana/) && has(/ала ?арч|ala ?archa/) && has(/ или |лучше|выбрать| or |better|which|же |жакшы/)) return { say: [tt`Хочется гор и прогулки у реки, берите Ала-Арчу: она ближе, и до ворот ходит автобус. Интереснее история, поезжайте к Буране, осмотр займёт часа полтора.`, tt`На машине можно успеть и то и другое, но день будет плотный.`], cards: ['alaarcha', 'burana'] };
  if (!free || has(AWAY)) return null;
  if (has(/водопад|waterfall|шаркыратма/) && !has(TRIP)) return { say: [tt`Ближе к Бишкеку водопад в Иссык-Ате: 59 км на машине и около 2 км пешком от санатория. До Кегеты 94 км, зато водопад недалеко от дороги, только в конце едут по гравию и камням.`, tt`Белогорка намного выше, около 60 метров: 70 км на машине и 1–2 часа пешком, лучше с мая по август. В Ала-Арче есть Ак-Сай, до него подъём на полдня.`], cards: ['issykata', 'kegety', 'belogorka', 'alaarcha'] };
  if (has(/ лошад| верхом| кон(и|ях|ные|ная|ную) |horse| ат мин/) && !has(TRIP)) return { ...horses(), link: doLink() };
  if (has(/ дет(и|ьми|ям|ей) |ребен|малыш| kids|child|балдар|бала менен/) && has(HERE) && !has(TRIP)) return { say: [tt`В городе есть парк «Асман» с каруселями и колесом обозрения, а рядом зоопарк Zoobishkek. Оба на проспекте Токомбаева, 166.`, tt`За городом погуляйте у реки в Ала-Арче или ущелье Аламедин, а в Иссык-Ате есть тёплый бассейн. В Орловке с апреля катаются с горы на санках.`], cards: ['alaarcha', 'issykata', 'orlovka'], link: kidsLink() };
  if (has(/купа|поплава|искупа|swim|сууга туш|чомул/) && has(/бишкек|чуй|bishkek|chuy/)) return { say: [tt`У Бишкека купаются в бассейнах с горячей водой: «Тёплые ключи» в ущелье Аламедин и санаторий Иссык-Ата. Они работают круглый год.`, tt`За пляжем поезжайте на Иссык-Куль, лучше с ночёвкой.`], cards: ['alamedingorge', 'issykata'] };
  if (has(/пикник|шашлык|мангал|на природ|picnic|barbecue|bbq|шашлыкка/) && !has(TRIP)) return { say: [tt`Для дня на природе удобно ущелье Аламедин: 35 км от города, река рядом, людей меньше, чем в Ала-Арче.`, tt`Не хочется готовить? По дороге в горы много кафе с форелью и шашлыком. Мусор заберите с собой.`], cards: ['alamedingorge', 'chunkurchak'], link: [tt`Все кафе в предгорьях`, 'places.html#hills'] };
  if (has(/ гор(ы|ах|а) |ущель|mountain|gorge| тоо/) && has(/бишкек|чуй|bishkek|chuy/) && !has(/поход|hik|кафе|поесть|форел|eat|cafe|trout|жылуу|источник/) && !has(TRIP)) return { say: [tt`Ближе всего Аламедин и Ала-Арча, до них около часа. Дальше Иссык-Ата с тёплым бассейном и лесное ущелье Кегеты.`, tt`Летом можно пойти в поход по ущелью Туюк или посидеть у реки в ущелье Шамшы.`], cards: ['alaarcha', 'alamedingorge', 'chunkurchak', 'issykata', 'kegety', 'tuyuk', 'shamshy'], link: link() };
  if (has(/чуйск|чуй |chuy|chui/) && !has(TRIP) && !has(/источник|лыж|погод|ночев|spring|ski|weather/)) return { say: [tt`В Чуйской области рядом с Бишкеком есть горы, древняя башня и горячая вода: Ала-Арча, Аламедин, Бурана, Кегеты и Иссык-Ата.`, tt`До каждого места можно съездить за день и вернуться в город.`], cards: ['alaarcha', 'burana', 'alamedingorge', 'kegety', 'issykata'], link: link() };
  return null;
}

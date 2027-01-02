// Бишкек с детьми: парк «Асман» и Zoobishkek, оба на проспекте Токомбаева, 166. Часы, телефоны и цены зоопарка: 2ГИС, колесо: Kursiv, сентябрь 2026. Сверено 01.01.2027
// Цену входа в парк источники не называют (один отзыв в 2ГИС говорит о 500 сомах): не выдумывать
import { tt } from './i18n.js';
import { icon } from './icons.js';
import { freshItems } from './fresh.js';
export const KIDS = [
  { id: 'asman', name: tt`Парк «Асман»`, open: '10:00–24:00', what: tt`Карусели, горки, картинг и колесо обозрения высотой 92 метра`, price: tt`Колесо: взрослым ${500} сомов, детям ${300}. Платный ли вход в парк, спросите по телефону`, tel: '996772555062', gis: '70000001113655939' },
  { id: 'zoo', name: tt`Зоопарк Zoobishkek`, open: '11:00–21:00', what: tt`Здесь лечат и выхаживают спасённых животных`, price: tt`Вход: взрослым ${250} сомов, детям ${200}`, tel: '996556666602', gis: '70000001032314323' }];
freshItems('kids', KIDS);
const SRC = [['2ГИС', 'https://2gis.kg/bishkek/firm/70000001113655939'], ['Kaktus.media', 'https://kaktus.media/doc/553005_koleso_obozreniia_bishkek_jyldyzy_zarabotalo._v_stolice_otkryli_asman_park.html'], ['Kursiv', 'https://uz.kursiv.media/2026-09-11/zvezda-bishkeka/']];
export const kidsFold = open => `<details class="fold" id="kids"${open ? ' open' : ''}><summary>${tt`Бишкек с детьми`}</summary><p class="mut">${tt`Парк и зоопарк стоят рядом, на юге города: проспект Токомбаева, 166. Их легко обойти за один раз.`}</p><ul class="warm">${KIDS.map(k => `<li><a href="https://2gis.kg/bishkek/firm/${k.gis}" target="_blank" rel="noopener"><b>${k.name}</b><span>${k.open}. ${k.what}</span><span>${k.price}</span></a><a class="ib" href="tel:+${k.tel}" aria-label="${tt`Позвонить: ${k.name}`}">${icon('phone', 22)}</a></li>`).join('')}</ul><p class="mut small">${tt`Сверено 1 января 2027 года. В праздники и зимой сначала позвоните.`}</p><p class="mut small">${tt`Источники:`} ${SRC.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join(', ')}</p></details>`;
export const KIDS_WORD = /асман|asman|зоо|\bzoo|дет(и|ьми|ям|ск)|реб[её]н|карусел|аттракцион|колесо|балдар|\bkids|child|ferris/;
// Вопрос о самом месте. По-кыргызски «асман» это небо, поэтому просим рядом слово о парке
const ASMAN = /(парк\S*|колес\S*|park|wheel|сейил\S*) (\S+ )?(асман|asman)|(асман|asman)\S* (парк|колес|park|wheel|сейил)|^ (асман|asman) $/, ZOO = /зоо ?(парк|бишкек)|zoo ?bishkek| zoo /;
export const kidsNamed = s => KIDS.filter(k => (k.id === 'zoo' ? ZOO : ASMAN).test(s));
export const kidsSay = k => `${k.name}: ${k.open}. ${k.what}. ${k.price}.`;
export const WHERE = tt`Адрес: проспект Токомбаева, 166, на юге Бишкека.`;
export const phone = k => tt`Телефон: ${'+' + k.tel}.`;

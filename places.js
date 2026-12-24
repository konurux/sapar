// Места, поиск, сохранённое и метки: общее для главной и карты. Порядок = важность метки, когда им тесно.
import { tt, tr, dec, pack } from './i18n.js';
import { road, HOME } from './roads.js';
// km и dist: по дороге от точки старта (Бишкек, другой город или место человека)
const P = (id, name, cat, at, zoom, look, text, words) => { const km = road(HOME, id).km; const l = pack.places?.[id] || [name, text]; return { id, name: l[0], kind: cat, cat: tr(cat), at, km, zoom, look, text: l[1], words: [name, cat, words, l[2]].join(' '), dist: km < 1 ? (HOME === 'bishkek' ? tt`в центре` : tt`рядом`) : tt`${km < 10 ? dec(km) : Math.round(km)} км` }; };
export const PLACES = [
  P('issykkul', 'Иссык-Куль', 'Озёра', [77.08, 42.63], 9.9, 172, 'Большое озеро, которое не замерзает зимой.', 'озеро ысык кол иссыкуль чолпон-ата пляж'),
  P('alaarcha', 'Ала-Арча', 'Горы', [74.482, 42.565], 11.6, 175, 'Ущелье рядом с Бишкеком. Можно просто погулять вдоль реки.', 'гора ущелье парк аларча бишкек'),
  P('burana', 'Башня Бурана', 'История', [75.250, 42.746], 11.2, 170, 'Минарет XI века, всё, что осталось от города Баласагун.', 'минарет токмок баласагун балбалы'),
  P('sonkul', 'Сон-Куль', 'Озёра', [75.13, 41.84], 10.2, 190, 'Высокогорное озеро. Летом на берегу ставят юрты.', 'озеро сон кол сонкуль юрта нарын джайлоо'),
  P('jetioguz', 'Джети-Огуз', 'Горы', [78.235, 42.335], 11.6, 175, 'Красные скалы, имя переводят как «семь быков».', 'гора жети огуз ущелье семь быков'),
  P('skazka', 'Каньон Сказка', 'Каньоны', [77.355, 42.155], 11.3, 165, 'Красные глиняные скалы на южном берегу Иссык-Куля.', 'каньон иссык-куль скалы тосор'),
  P('karakol', 'Каракол', 'История', [78.3907, 42.4973], 12.6, 175, 'Город у восточного края Иссык-Куля: мечеть без гвоздей и деревянный собор.', 'город пржевальск мечеть дунганская собор церковь иссык-куль ашлян-фу'),
  P('sarychelek', 'Сары-Челек', 'Озёра', [71.965, 41.86], 11, 0, 'Глубокое озеро среди лесов в биосферном заповеднике.', 'озеро заповедник аркит аксы юг лес'),
  P('arslanbob', 'Арсланбоб', 'Горы', [72.9287, 41.3372], 11.6, 0, 'Село под горами среди огромного орехового леса.', 'орех ореховый лес водопад арстанбап джалал-абад юг'),
  P('tashrabat', 'Таш-Рабат', 'История', [75.289, 40.823], 11.5, 180, 'Каменный караван-сарай в горах Нарынской области.', 'караван-сарай нарын крепость шёлковый путь'),
  P('sulayman', 'Сулайман-Тоо', 'История', [72.783, 40.531], 13.2, 180, 'Священная гора в центре Оша, объект Всемирного наследия ЮНЕСКО.', 'гора ош сулейман город'),
  P('kolsuu', 'Кёль-Суу', 'Озёра', [76.3899, 40.7021], 11.4, 170, 'Озеро в узком каменном коридоре у границы с Китаем.', 'озеро кель суу кол суу көл-суу нарын граница'),
  P('altynarashan', 'Алтын-Арашан', 'Горы', [78.6117, 42.3727], 11.6, 170, 'Горная долина с горячими источниками недалеко от Каракола.', 'ущелье горячие источники каракол ак-суу поход'),
  P('tulparkul', 'Тулпар-Куль', 'Озёра', [72.925, 39.505], 11, 180, 'Озёра у подножия пика Ленина, высота которого 7134 метра.', 'озеро пик ленина памир алай ачик-таш сары-могол юг'),
  P('toktogul', 'Токтогул', 'Озёра', [72.9378, 41.8719], 10.2, 180, 'Самое большое водохранилище страны на дороге из Бишкека в Ош.', 'водохранилище озеро нарын гэс дорога ош джалал-абад'),
  P('uzgen', 'Узгенский минарет', 'История', [73.2979, 40.769], 13, 180, 'Минарет и мавзолеи Караханидов в городе Узген.', 'узген озгон өзгөн мавзолей караханиды ош юг рис'),
  P('suusamyr', 'Суусамыр', 'Горы', [73.9589, 42.1815], 10, 180, 'Огромная горная долина, куда летом пригоняют скот.', 'долина джайлоо юрты кымыз кумыс тоо-ашуу перевал дорога ош'),
  P('semenov', 'Семёновское ущелье', 'Горы', [77.4897, 42.8224], 11.6, 0, 'Еловое ущелье и пастбище Кырчын над северным берегом Иссык-Куля.', 'семеновка кырчын кичи ак-суу григорьевское григорьевка чолпон-ата джайлоо иссык-куль'),
  P('barskoon', 'Барскоон', 'Горы', [77.6027, 41.9987], 11.6, 180, 'Ущелье с водопадами на южном берегу Иссык-Куля.', 'барскаун водопад ущелье гагарин тамга иссык-куль'),
  P('chonkemin', 'Чон-Кемин', 'Горы', [76.05, 42.745], 10.8, 0, 'Зелёная долина между хребтами, два с небольшим часа от Бишкека.', 'долина кемин национальный парк лошади рафтинг боом'),
  P('petro', 'Петроглифы Чолпон-Аты', 'История', [77.0567, 42.6586], 12.8, 0, 'Музей под открытым небом: валуны с древними рисунками.', 'камни рисунки саймалуу музей чолпон-ата иссык-куль барс козлы'),
  P('museum', 'Исторический музей', 'Музеи', [74.604, 42.878], 14.2, 180, 'Главный музей страны на площади Ала-Тоо.', 'музей бишкек город ала-тоо'),
  P('finearts', 'Музей искусств', 'Музеи', [74.6106, 42.8786], 14.2, 180, 'Живопись, войлок и народные вещи в центре Бишкека.', 'музей изобразительных искусств айтиев картины бишкек город'),
  P('bazaar', 'Ошский базар', 'Базары', [74.568, 42.873], 14.2, 180, 'Большой рынок в Бишкеке: фрукты, специи, посуда.', 'базар рынок бишкек город')];
export const CATS = ['Горы', 'Озёра', 'История', 'Музеи', 'Базары', 'Каньоны'], FAR = Math.ceil(Math.max(...PLACES.map(p => p.km)) / 10) * 10;

// Как слышится: «джеты», «жети» и jeti это одно слово, «сары-челек» и sary chelek тоже
const SOUND = [['дж', 'j'], ['zh', 'j'], ['kh', 'h'], ['ch', 'c'], ['sh', 'w'], ['oo', 'u'], ['ts', 'z'], ...Object.entries({ а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'j', з: 'z', и: 'i', й: 'i', к: 'k', л: 'l', м: 'm', н: 'n', ң: 'n', о: 'o', ө: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ү: 'u', ұ: 'u', ф: 'f', х: 'h', ц: 'z', ч: 'c', ш: 'w', щ: 'w', ъ: '', ы: 'i', ь: '', э: 'e', ю: 'u', я: 'ia', y: 'i', q: 'k' })];
const sound = s => { s = s.toLowerCase(); for (const [a, b] of SOUND) s = s.replaceAll(a, b); return s.replace(/[^a-z0-9]+/g, ' ').replace(/([a-z])\1+/g, '$1').trim(); }, split = s => sound(s).split(' ').filter(Boolean);
const near = (a, b) => { // одна опечатка: лишняя, пропущенная или другая буква
  if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; const x = a.slice(i), y = b.slice(i); return x.slice(1) === y || x === y.slice(1) || x.slice(1) === y.slice(1);
};
const INDEX = new Map(PLACES.map(p => { const name = split(p.name), rest = split([p.cat, p.words, p.text].join(' ')); return [p.id, { name, rest, whole: name.join('') }]; }));
const hit = (w, x) => x.name.some(n => n.startsWith(w)) || x.whole.startsWith(w) ? 0 : x.rest.some(n => n.startsWith(w)) ? 2 : w.length > 3 && x.whole.includes(w) ? 2 : w.length > 3 && x.name.some(n => near(w, n) || near(w, n.slice(0, w.length))) ? 3 : w.length > 4 && x.rest.some(n => near(w, n)) ? 4 : -1;
function rate(q) { // чем меньше, тем точнее; -1 не подходит
  const words = split(q), all = words.join(''); if (!words.length) return q.trim() ? () => -1 : () => 0;
  const one = p => { const x = INDEX.get(p.id); if (x.whole.startsWith(all)) return 0; const h = words.map(w => hit(w, x)); return h.includes(-1) ? -1 : 1 + h.reduce((a, b) => a + b, 0); };
  if (PLACES.some(p => one(p) >= 0)) return one;
  return p => { const h = words.filter(w => w.length > 2).map(w => hit(w, INDEX.get(p.id))); return h.includes(0) ? 9 : -1; }; // целиком не нашлось: хватит слова из названия
}
export function find({ q = '', cat = '', max = FAR, saved = false }) {
  const r = rate(q);
  return PLACES.filter(p => (!cat || p.kind === cat) && (max >= FAR || p.km <= max) && (!saved || isSaved(p.id)) && r(p) >= 0).sort((a, b) => r(a) - r(b) || a.km - b.km);
}
export const boundsOf = list => { const x = list.map(p => p.at[0]), y = list.map(p => p.at[1]); return [[Math.min(...x), Math.min(...y)], [Math.max(...x), Math.max(...y)]]; };

const KEY = 'sapar.saved';
const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : []; } catch { return []; } };
export const isSaved = id => read().includes(id);
export function toggleSaved(id) { const s = read(), on = !s.includes(id); try { localStorage.setItem(KEY, JSON.stringify(on ? [...s, id] : s.filter(x => x !== id))); } catch { return !on; } return on; }

export function makePin(gl, map, p, onClick) {
  const box = document.createElement('div'), el = document.createElement('button');
  el.type = 'button'; el.className = 'pin wait'; el.setAttribute('aria-label', p.name); el.innerHTML = `<span><img src="img/s/${p.id}.jpg" alt=""></span><b>${p.name}</b>`; el.onclick = onClick; box.append(el);
  new gl.Marker({ element: box, anchor: 'bottom', opacityWhenCovered: '1' }).setLngLat(p.at).addTo(map); return el;
}
// Где меткам тесно, менее важные превращаются в точки
export function declutter(map, list, pins, chosen) {
  const shown = [];
  for (const p of [...list].sort((a, b) => (b.id === chosen) - (a.id === chosen))) {
    const { x, y } = map.project(p.at), tight = shown.some(s => Math.abs(s.x - x) < 46 && Math.abs(s.y - y) < 50);
    pins[p.id].classList.toggle('dot', tight); if (!tight) shown.push({ x, y });
  }
}
// Подпись источников видна первые секунды, потом сворачивается в значок (правила OpenStreetMap это разрешают)
export const foldCredits = map => setTimeout(() => { const c = map.getContainer().querySelector('.maplibregl-ctrl-attrib'); if (c && innerWidth < 860) { c.classList.remove('maplibregl-compact-show'); c.removeAttribute('open'); } }, 6000);

// Правки хозяина из админки: цены, часы, «закрыто», горячее, объявление и фото. Сервер пуст или молчит, значит, работаем на данных самого сайта
import { LANG, tr, tt, dayMonth } from './i18n.js';
const SERVER = 'https://adminlive.sapar-kg.workers.dev/';
const mem = (k, v) => { try { return v === undefined ? localStorage.getItem('sapar.' + k) : localStorage.setItem('sapar.' + k, v); } catch { return null; } };
const local = /^(127\.0\.0\.1|localhost)$/.test(globalThis.location?.hostname || '');
// Вне браузера (проверки и сборка base.json) правки не берём: там нужны данные самого сайта
const URL_ = (local && mem('fresh-server')) || (globalThis.location?.hostname ? SERVER : '');
// Правки попадают в разметку страниц, поэтому знаки разметки убираем ещё раз и здесь
const safe = x => typeof x === 'string' ? x.replace(/[<>`]/g, '').replace(/"/g, '”') : Array.isArray(x) ? x.map(safe) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [safe(k), safe(v)])) : x;
let doc = safe(globalThis.SAPAR_FRESH || {});
if (URL_) {
  let old = null; try { old = JSON.parse(mem('fresh')); } catch { } if (old?.doc) doc = safe(old.doc);
  let started = false; const net = fetch(URL_ + 'live.json', { signal: AbortSignal.timeout?.(8000) }).then(r => r.ok ? r.json() : null).then(d => {
    if (!d?.doc || typeof d.doc !== 'object') return; const same = JSON.stringify(d.doc) === JSON.stringify(old?.doc); mem('fresh', JSON.stringify({ t: Date.now(), doc: d.doc })); doc = safe(d.doc); if (started && !same) dispatchEvent(new Event('fresh'));
  }).catch(() => { });
  // Ждём недолго и только когда запас старый: первая страница не должна тормозить
  if (!(Date.now() - old?.t < 6e5)) await Promise.race([net, new Promise(ok => setTimeout(ok, old ? 300 : 600))]);
  // Ссылка ведёт на новое место, а мы о нём ещё не знаем: без ответа сервера открывать нечего
  if (location.hash.match(/\bn[a-z]{9}\b/g)?.some(id => !doc['new:' + id])) await net; started = true;
}
// Места, которые хозяин добавил в админке. Берём только целые записи: без фото, точки или дорог страница не соберётся
export const news = Object.entries(doc).filter(([k, n]) => /^new:n[a-z]{9}$/.test(k) && n?.name?.ru && n.text?.ru && n.story?.length && n.at?.every?.(Number.isFinite) && n.pic?.key && n.road).map(([k, n]) => ({ ...n, id: k.slice(4) }));
const fresher = Object.fromEntries(news.map(n => [n.id, n]));
export const isNew = id => id in fresher, all3 = x => [x.ru, x.ky, x.en].filter(Boolean).join(' ');
export const say = x => x?.[LANG] || x?.ru || '', of = id => doc['place:' + id] || {};
const iso = d => d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Bishkek' });
// «Пока не сниму» не значит «навсегда»: для поездок позже чем через полтора месяца место не убираем
const valid = (x, d) => !!x && (x.till ? iso(d) <= x.till : !d || d - Date.now() < 45 * 864e5);
const words = c => `${c.till ? tt`Закрыто по ${dayMonth(new Date(c.till + 'T12:00'))}` : tt`Сейчас закрыто`}. ${say(c.why).replace(/[.!?]?$/, x => x || '.')}`;
export const shut = (id, d) => valid(of(id).closed, d);
export const shutSay = (id, d) => shut(id, d) ? words(of(id).closed) : '';
export const checked = id => of(id).checked ? dayMonth(new Date(of(id).checked + 'T12:00')) : '';
export const notice = () => valid(doc.note) ? say(doc.note.text) : '';
export const hotEdit = () => doc.hot || { top: [], hide: [] };

// Строки «что: сколько». Ключ правки: раздел и русская подпись, поэтому порядок строк на сайте можно менять
export function freshFacts(GUIDE, labels) { for (const k in doc) if (k.startsWith('place:')) { const g = GUIDE[k.slice(6)], r = doc[k].rows; if (!g || !r) continue; g.facts = g.facts.map(([n, v], i) => { const x = r['fact|' + labels[k.slice(6)]?.[i]]; return [n, x ? say(x) : v]; }); if (g.price && r['fact|#price']) g.price = say(r['fact|#price']); } }
export function freshPrice(PRICE, ASK) {
  for (const k in doc) if (k.startsWith('place:')) {
    const id = k.slice(6), { rows = {}, add = [] } = doc[k]; let p = PRICE[id];
    for (const [key, v] of Object.entries(rows)) { const n = key.slice(6); if (!p || !key.startsWith('price|')) continue; if (n === '#note') p = { ...p, note: say(v) }; else p = { ...p, rows: p.rows.map(x => x[0] === tr(n) ? [x[0], say(v)] : x) }; }
    if (add.length) { p = { ...p, rows: [...(p?.rows || []), ...add.map(r => [say(r.k), say(r.v)])] }; const i = ASK.indexOf(id); if (i >= 0) ASK.splice(i, 1); }
    if (p) PRICE[id] = p;
  }
}
// Базы, источники и занятия с телефоном. У базы со своей страницей «закрыто» берём со страницы
const PAGE = { kashka: 'kashkasuu', chunkurchak: 'chunkurchak', orlovka: 'orlovka' };
export function freshItems(kind, list) {
  for (const o of list) {
    const x = doc[kind + ':' + o.id] || {}, c = valid(x.closed) ? words(x.closed) : kind === 'ski' && PAGE[o.id] ? shutSay(PAGE[o.id]) : '';
    const pass = kind === 'ski' && doc['place:' + PAGE[o.id]]?.rows?.['price|Ски-пасс на день']; if (pass) o.price = say(pass); // цену поменяли на странице базы, в списке она та же
    for (const k of ['open', 'price', 'more']) if (x[k] && k in o) o[k] = say(x[k]); if (x.tel) o.tel = x.tel;
    if (o.say) o.say = [c, x.price ? tt`Цена: ${say(x.price)}` : '', ...o.say].filter(Boolean); else if (c) { const k = 'more' in o ? 'more' : 'what'; o[k] = o[k] ? `${c} ${o[k]}` : c; }
  }
  return list;
}

// Фото. Ключ: main и w лежат на сайте, 2–9 в img/m, u… на сервере
const AT = { '': 'b', 's/': 's', 'p/': 'p' };
export const photos = id => of(id).photos;
export const photoUrl = (id, key, dir = '') => key === 'main' && isNew(id) ? photoUrl(id, fresher[id].pic.key, dir) : key[0] === 'u' ? URL_ ? `${URL_}p/${key.slice(1)}-${AT[dir]}` : `img/${dir}${id}.webp` : key === 'main' ? `img/${dir}${id}.webp` : key === 'w' ? `img/${dir}${id}-w.webp` : `img/m/${id}-${key}.webp`;
export const caption = (id, key) => say(photos(id)?.up[key]?.cap);
export function credits(id) {
  const p = photos(id); if (!p) return []; const seen = new Set();
  return [p.main, p.winter, ...p.more].filter(k => k && p.up[k]?.by && !seen.has(k) && seen.add(k)).map(k => { const { by, licence, url } = p.up[k]; return { text: [by, licence].filter(Boolean).join(', '), url }; }).filter((c, i, l) => l.findIndex(x => x.text === c.text && x.url === c.url) === i);
}
export const allPhotos = () => news.flatMap(n => Object.keys(AT).map(d => photoUrl(n.id, n.pic.key, d))).concat(Object.keys(doc).filter(k => k.startsWith('place:') && doc[k].photos).flatMap(k => { const id = k.slice(6), p = doc[k].photos; return [...new Set([p.main, p.winter, ...p.more])].filter(x => x?.[0] === 'u').flatMap(x => Object.keys(AT).map(d => photoUrl(id, x, d))); }));

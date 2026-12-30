// «Что рядом»: кафе, ночлег, банкоматы и другое из данных OpenStreetMap. Читаем те же плитки, из которых рисуется карта
import { stayBy } from './stay.js';
import { tt, LANG, dec } from './i18n.js';
import { icon } from './icons.js';
import { num } from './cost.js';
import { between } from './stamps.js';

const has = (...l) => p => l.includes(p.class) || l.includes(p.subclass);
const NAMES = { cafe: tt`Кафе`, restaurant: tt`Ресторан`, fast_food: tt`Быстрая еда`, bakery: tt`Пекарня`, food_court: tt`Фудкорт`, ice_cream: tt`Мороженое`, hotel: tt`Гостиница`, hostel: tt`Хостел`, guest_house: tt`Гостевой дом`, motel: tt`Мотель`, chalet: tt`Дом для отдыха`, camp_site: tt`Кемпинг`, atm: tt`Банкомат`, bank: tt`Банк`, pharmacy: tt`Аптека`, hospital: tt`Больница`, clinic: tt`Клиника`, doctors: tt`Врач`, fuel: tt`Заправка`, toilets: tt`Туалет`, supermarket: tt`Супермаркет`, convenience: tt`Магазин`, grocery: tt`Продукты` };
export const KINDS = [ // [ключ, подпись, иконка, фильтр, показывать ли без названия]
  ['eat', tt`Поесть`, 'eat', has('cafe', 'restaurant', 'fast_food', 'bakery', 'food_court', 'ice_cream')], ['bed', tt`Ночлег`, 'bed', has('hotel', 'hostel', 'guest_house', 'motel', 'chalet', 'camp_site')],
  ['cash', tt`Банкомат`, 'money', has('atm', 'bank'), 1], ['med', tt`Аптека`, 'med', has('pharmacy'), 1], ['shop', tt`Магазин`, 'shop', has('supermarket', 'convenience', 'grocery'), 1],
  ['fuel', tt`Заправка`, 'fuel', has('fuel'), 1], ['wc', tt`Туалет`, 'wc', has('toilets'), 1], ['doc', tt`Больница`, 'heart', has('hospital', 'clinic', 'doctors')]];

// Плитка карты: нужен только слой poi, поэтому разбираем сами
function pois(buf, tx, ty) {
  const b = new Uint8Array(buf), D = new TextDecoder(), out = []; let i = 0; const num = () => { let r = 0, k = 1, c; do { c = b[i++]; r += (c & 127) * k; k *= 128; } while (c > 127); return r; };
  const each = (end, f) => { while (i < end) { const t = num(), w = t & 7; if (w === 2) { const n = num(), to = i + n; f(t >> 3, to); i = to; } else if (w === 0) f(t >> 3, num()); else i += w === 1 ? 8 : 4; } };
  each(b.length, (n, end) => {
    if (n !== 3) return; let name = '', ext = 4096; const keys = [], vals = [], feats = [];
    each(end, (k, to) => { if (k === 1) name = D.decode(b.subarray(i, to)); else if (k === 2) feats.push([i, to]); else if (k === 3) keys.push(D.decode(b.subarray(i, to))); else if (k === 4) { let v = ''; each(to, (q, e) => { if (q === 1) v = D.decode(b.subarray(i, e)); }); vals.push(v); } else if (k === 5) ext = to; });
    if (name !== 'poi') return;
    for (const [from, to] of feats) { i = from; const p = {}; let at; each(to, (k, e) => { if (k === 2) while (i < e) { const a = num(), v = num(); p[keys[a]] = vals[v]; } else if (k === 4) { num(); const z = v => v % 2 ? -(v + 1) / 2 : v / 2; at = [z(num()), z(num())]; } });
      if (!at || at[0] < 0 || at[1] < 0 || at[0] >= ext || at[1] >= ext) continue; const N = 2 ** 14, y = Math.PI * (1 - 2 * (ty + at[1] / ext) / N); out.push({ ...p, at: [(tx + at[0] / ext) / N * 360 - 180, Math.atan(Math.sinh(y)) * 180 / Math.PI] }); }
  }); return out;
}
const got = new Map(); let bad = 0;
const tile = (url, x, y) => { const k = x + '/' + y; if (!got.has(k)) got.set(k, fetch(url.replace('{z}', 14).replace('{x}', x).replace('{y}', y), { signal: AbortSignal.timeout(12000) }).then(async r => { if (r.status === 404 || r.status === 204) return []; if (!r.ok) throw 0; const a = await r.arrayBuffer(); return a.byteLength ? pois(a, x, y) : []; }).catch(() => { got.delete(k); bad++; return []; })); return got.get(k); };
// Ищем кругами: рядом, потом дальше, пока не наберётся хотя бы пять
export async function find(url, at, kind) {
  const [, , , ok, bare] = KINDS.find(k => k[0] === kind), N = 2 ** 14, r = at[1] * Math.PI / 180, cx = Math.floor((at[0] + 180) / 360 * N), cy = Math.floor((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2 * N), side = 40075 * Math.cos(r) / N; let list = [], reach = 0; bad = 0;
  for (const R of [1, 2, 4]) {
    const jobs = []; for (let x = cx - R; x <= cx + R; x++) for (let y = cy - R; y <= cy + R; y++) jobs.push(tile(url, x, y)); const all = (await Promise.all(jobs)).flat(), seen = []; reach = R * side;
    list = all.filter(p => ok(p) && (bare || p.name)).map(p => ({ at: p.at, km: between(at, p.at), name: p['name:' + LANG] || p.name || '', kind: NAMES[p.subclass] || NAMES[p.class] || '' })).sort((a, b) => a.km - b.km).filter(p => { if (seen.some(q => q.name === p.name && q.kind === p.kind && between(q.at, p.at) < .04)) return false; seen.push(p); return true; });
    if (list.filter(p => p.km <= reach).length >= 5) break;
  }
  if (!list.length && bad) throw new Error('нет сети'); return { list: list.slice(0, 25), reach };
}
export const far = km => km < 1 ? tt`${Math.max(10, Math.round(km * 100) * 10)} м` : tt`${km < 10 ? dec(Math.round(km * 10) / 10) : Math.round(km)} км`;

// Пешком до трёх километров, дальше на машине
async function way(a, b) {
  const foot = between(a, b) < 3, p = [a, b].map(q => q.map(v => v.toFixed(4)).join()).join(';'), r = await fetch((foot ? 'https://routing.openstreetmap.de/routed-foot/route/v1/foot/' : 'https://router.project-osrm.org/route/v1/driving/') + p + '?overview=full&geometries=geojson', { signal: AbortSignal.timeout(12000), referrerPolicy: 'no-referrer' }), j = await r.json();
  if (j.code !== 'Ok') throw new Error(j.code); return { foot, line: [a, ...j.routes[0].geometry.coordinates, b], km: j.routes[0].distance / 1000, min: Math.max(1, Math.round(j.routes[0].duration / 60)) };
}
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Панель и метки. app: map, gl, show, say, me(), seek(), line(coords), leave()
export function nearby(app) {
  const { map, gl } = app, panel = document.querySelector('#near'), again = document.querySelector('#again'); let kind = '', res = [], marks = [], from, mine, run = 0, on = -1;
  const K = () => KINDS.find(k => k[0] === kind), wipe = () => { marks.forEach(m => m.remove()); marks = []; };
  const head = t => `<div class="head"><h1>${t}</h1><button type="button" class="soft" data-x>${tt`Закрыть`}</button></div>`;
  const fit = (list, c = from) => { const d = [0, 1].map(k => Math.max(.0012, ...list.map(p => Math.abs(p.at[k] - c[k])))), cam = map.cameraForBounds([[c[0] - d[0], c[1] - d[1]], [c[0] + d[0], c[1] + d[1]]], { padding: { top: 130, bottom: 40, left: 40, right: 64 }, maxZoom: 16.5 }); map.easeTo({ ...cam, pitch: 0, bearing: 0, duration: app.ms(900) }); };
  async function open(k, at) {
    const id = ++run; kind = k; on = -1; wipe(); app.line(null); again.hidden = true; app.show('near'); panel.innerHTML = head(K()[1]) + `<p class="mut" role="status">${tt`Ищу рядом`}</p>`;
    if (!app.me() && !at) await app.seek(); if (id !== run) return;
    mine = app.me(); from = at || mine || (map.getZoom() > 10 ? map.getCenter().toArray() : app.city); let r;
    try { r = await find(map.getSource('openmaptiles').tiles[0], from, k); } catch { if (id === run) panel.innerHTML = head(K()[1]) + `<p class="mut">${tt`Список не загрузился. Для поиска рядом нужен интернет.`}</p><button type="button" class="main wide" data-re>${tt`Попробовать ещё раз`}</button>`; return; }
    if (id !== run) return; res = r.list; if (mine) { for (const p of res) p.km = between(mine, p.at); res.sort((a, b) => a.km - b.km); }
    if (!res.length) { panel.innerHTML = head(K()[1]) + `<p class="mut">${tt`В ${Math.floor(r.reach)} км отсюда на карте ничего не отмечено. В сёлах так бывает: спросите местных или сдвиньте карту к посёлку побольше.`}</p>`; map.easeTo({ center: from, zoom: Math.max(12, map.getZoom()), duration: app.ms(800) }); return; }
    marks = res.map((p, i) => { const e = document.createElement('div'), b = document.createElement('button'); b.type = 'button'; b.className = 'spot'; b.setAttribute('aria-label', p.name || p.kind); b.innerHTML = icon(K()[2], 20); b.onclick = () => card(i); e.append(b); return new gl.Marker({ element: e, opacityWhenCovered: '1' }).setLngLat(p.at).addTo(map); }); rows(); fit(res.slice(0, 8));
  }
  const own = p => kind === 'bed' ? stayBy(p.at) : null, som = p => { const s = own(p); return s?.som ? `, ${tt`от ${num(s.som)} сом`}` : ''; };
  function rows() {
    on = -1; paint(); app.line(null);
    panel.innerHTML = head(K()[1]) + `<p class="mut">${mine ? tt`Расстояние от вас по прямой` : tt`Расстояние от центра карты по прямой`}</p><div class="spots">${res.map((p, i) => `<button type="button" data-i="${i}"><i>${icon(K()[2], 22)}</i><span><b>${esc(p.name || p.kind)}</b><small>${p.name ? p.kind : tt`без названия на карте`}${som(p)}</small></span><em>${far(p.km)}</em></button>`).join('')}</div><p class="credit">${tt`Данные: © участники OpenStreetMap. Что-то могло закрыться или переехать.`}</p>`; panel.parentNode.scrollTop = 0;
  }
  const paint = () => marks.forEach((m, i) => { const b = m.getElement().firstChild; b.classList.toggle('on', i === on); m.getElement().style.zIndex = i === on ? 60 : 5; });
  function card(i, w) {
    on = i; paint(); app.lift(); const p = res[i], [x, y] = p.at, ll = `${y.toFixed(5)},${x.toFixed(5)}`, q = encodeURIComponent(p.name || p.kind); if (!w) { app.line(null); map.easeTo({ center: p.at, zoom: Math.max(15.5, map.getZoom()), duration: app.ms(700) }); }
    panel.innerHTML = `<div class="head"><h1>${esc(p.name || p.kind)}</h1><button type="button" class="soft" data-b>${tt`К списку`}</button></div><p class="mut" role="status">${w ? (w.foot ? tt`Пешком ${w.min} мин, ${far(w.km)}` : tt`На машине ${w.min} мин, ${far(w.km)}`) : `${p.name ? p.kind + ', ' : ''}${mine ? tt`${far(p.km)} от вас` : far(p.km)}${som(p)}`}</p>${own(p)?.tel ? `<a class="soft phones" href="tel:+${own(p).tel}">${icon('phone', 20)}${tt`Позвонить хозяевам`}</a>` : ''}
    <div class="pair">${w ? `<a class="main" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${ll}&travelmode=${w.foot ? 'walking' : 'driving'}">${tt`Вести по шагам`}</a>` : mine ? `<button type="button" class="main" data-w>${tt`Построить путь`}</button>` : `<button type="button" class="main" data-me>${tt`Где я`}</button>`}<a class="soft" target="_blank" rel="noopener" href="https://2gis.kg/search/${q}?m=${x.toFixed(5)}%2C${y.toFixed(5)}%2F17">${tt`Открыть в 2ГИС`}</a></div>
    <p class="credit">${w ? tt`«Вести по шагам» откроет Google Карты. Дороги: © участники OpenStreetMap` : tt`Часы работы и телефон смотрите в 2ГИС. Чтобы построить путь, ваше место уйдёт сервису дорог OpenStreetMap.`}</p>`; panel.parentNode.scrollTop = 0;
  }
  panel.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if ('x' in d) leave(); else if ('b' in d) { rows(); fit(res.slice(0, 8)); } else if ('re' in d) open(kind); else if (d.i) card(+d.i);
    else if ('me' in d) { await app.seek(true); mine = app.me(); if (mine && on >= 0) { res[on].km = between(mine, res[on].at); card(on); } }
    else if ('w' in d) { const i = on, id = run; b.disabled = true; b.textContent = tt`Строю путь`; try { const w = await way(mine, res[i].at); if (on !== i || id !== run) return; app.line(w.line); card(i, w); fit(w.line.map(at => ({ at })), mine); } catch { if (on === i && id === run) { b.disabled = false; b.textContent = tt`Построить путь`; app.say(tt`Путь не построился. Проверьте интернет или откройте 2ГИС`); } } }
  };
  const close = () => { run++; kind = ''; on = -1; wipe(); again.hidden = true; }, leave = () => { close(); app.line(null); app.leave(); };
  map.on('dragend', () => { if (kind && from && on < 0 && map.getZoom() > 9) again.hidden = between(from, map.getCenter().toArray()) < 1.2; });
  again.onclick = () => open(kind, map.getCenter().toArray());
  return { open, close };
}

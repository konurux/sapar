import { tt } from './i18n.js';
import { pageMap, maps } from './map-style.js';
import { PLACES, boundsOf, makePin, declutter, foldCredits } from './places.js';
import { GUIDE, TRIPS } from './guide.js';
import { road, needLines, setStart, CITIES } from './roads.js';
import { startDot } from './start.js';
import { fullMap } from './full.js';
import { unknown, stale, locate, reason, skip, ASK } from './locate.js';
import { HOME, START, byId, nameOf, full, best, title, draft, pack, unpack, days, places, hours, kms, isWinter } from './trip.js';
import { $, $$, icon, say, share, CALM, sum, suns } from './ui.js';
import { get, set } from './store.js';
import { schedule, cost, num } from './cost.js';
import { stayIn } from './stay.js';

let { ids, back } = location.hash.length > 1 ? unpack(location.hash.slice(1)) : draft(), map, pins = {};
ids = ids.filter(byId); let seeking = false;
// По ссылке от друга считаем из того же города, чтобы дни совпали с картинкой. Свой выбор человека не трогаем
{ const by = location.hash.match(/,by-(\w+)/)?.[1]; if (by && CITIES[by] && unknown()) { skip(); if (by !== 'bishkek' && setStart(by)) location.reload(); } }
function seek() { seeking = true; locate().then(r => { if (r === 'new') { location.reload(); return; } if (seeking) { seeking = false; draw(); } }); }

const small = id => id === HOME ? '' : `<img src="img/s/${id}.webp" alt="" style="width:52px;height:44px;object-fit:cover;border-radius:6px;flex:none;margin-right:8px">`;
// Один день: что смотрим, сколько едем, где ночуем
const inn = d => d.night[1] && !d.night[2] && d.at !== 'alakul' ? stayIn(byId(d.at)) : { town: '', price: '' };
function dayHtml(d, li) {
  const start = d.day === 1 ? li(HOME, -1, START.approx ? tt`Старт, дорога посчитана примерно` : tt`Старт`, `<button type="button" class="link" data-start>${START.t ? tt`Изменить` : tt`Ехать от меня`}</button>`) : '';
  const rows = d.stops.map(s => { const i = s.i, way = s.km < 1 ? tt`Рядом` : tt`${kms(s.km)} км, ${hours(s.min)}`; return s.id === HOME ? li(HOME, i, `${tt`Дорога домой`}<br>${way}`) : li(s.id, i, `${way}<br>${GUIDE[s.id].stay > 8 ? tt`Весь день на месте` : tt`На месте около ${hours(GUIDE[s.id].stay * 60)}`}`, `<button type="button" class="ib" data-up="${i}" ${i ? '' : 'disabled'} aria-label="${tt`Раньше: ${nameOf(s.id)}`}">${icon('up')}</button><button type="button" class="ib" data-down="${i}" ${i < ids.length - 1 ? '' : 'disabled'} aria-label="${tt`Позже: ${nameOf(s.id)}`}">${icon('dn')}</button><button type="button" class="ib" data-del="${i}" aria-label="${tt`Убрать: ${nameOf(s.id)}`}">${icon('x')}</button>`); }).join('');
  return `<div class="day"><h3>${tt`День ${d.day}`}<small>${d.km >= 1 ? tt`${kms(d.km)} км, ${hours(d.min)} за рулём` : d.same ? tt`остаётесь на месте` : ''}</small></h3>${start || rows ? `<ol class="way">${start}${rows}</ol>` : ''}${d.night ? `<p class="night">${icon('moon', 22)}<span>${tt`Ночёвка: ${d.night[0]}`}${d.night[1] ? `<small>${inn(d).price || d.night[1]}</small>` : ''}</span>${inn(d).town ? `<a href="tools.html#stay=${inn(d).town}">${tt`Жильё`}</a>` : ''}</p>` : ''}</div>`;
}
function draw(fit = true) {
  set('route', { ids, back, one: true }); history.replaceState(null, '', ids.length ? '#' + pack(ids, back) : location.pathname); const p = schedule(ids), b = $('#rbody');
  $('#share').hidden = !ids.length; if (ids.length && !seeking && unknown()) seek();
  if (ids.length && seeking) { b.innerHTML = `<div class="lead"><h1>${title(ids)}</h1><i class="sun-m" data-sun="think" style="margin-top:10px"></i><button type="button" class="pill" data-do="skip" style="margin:4px 0 10px">${tt`Ехать из Бишкека`}</button><p class="mut" role="status">${ASK}</p></div>`; suns(); return; }
  if (!ids.length) b.innerHTML = `<section class="start"><h1>${tt`Соберите поездку`}</h1><p class="mut" style="margin-top:6px">${tt`Выберите места, а порядок и дни посчитаются сами.`}</p><div class="btns" style="margin-top:16px"><button type="button" class="btn pri" data-do="add">${icon('plus', 22)}${tt`Выбрать места`}</button></div></section>
    <div class="leaf"><section><h2>${tt`Готовые поездки`}</h2>${TRIPS.map(t => ({ ...t, ids: HOME === 'bishkek' ? t.ids : best(t.ids, true) })).map(t => { const q = full(t.ids); return `<div class="trip"><a href="#${pack(t.ids, false)}"><span class="fan">${t.ids.slice(0, 2).map(x => `<img src="img/s/${x}.webp" alt="">`).join('')}</span><span><b>${t.name}</b><small>${tt`${days(q.days)}, ${kms(q.km)} км${t.summer ? tt`, летом` : ''}`}</small></span></a></div>`; }).join('')}</section></div>`;
  else {
    const li = (id, i, sub, act = '') => `<li>${small(id)}<span><b>${nameOf(id)}</b><small>${sub}</small></span>${act}</li>`, winter = isWinter() && ids.filter(x => GUIDE[x].summer), shorter = full(best(ids, true)).min < p.min - 20, c = cost(ids);
    b.innerHTML = `<div class="lead"><h1>${title(ids)}</h1>${sum(kms(p.km))}<p class="mut">${tt`${days(p.days)} вместе с дорогой домой, за рулём около ${hours(p.min)}`}</p>
      <div class="dots"><a href="live.html#${pack(ids, back)}">${icon('car', 26)}<span>${tt`Поехали`}</span></a><a href="map.html#trip=${pack(ids, back)}">${icon('play', 26, 'currentColor')}<span>${tt`Показать путь`}</span></a><button type="button" data-do="save">${icon('save', 26)}<span>${tt`Сохранить`}</span></button><a href="tools.html#money">${icon('money', 26)}<span>${tt`${c.about} сом`}</span><small>${tt`с человека, примерно`}</small></a></div></div>
      <div class="leaf"><section>${winter?.length ? `<p class="warn">${tt`${winter.map(nameOf).join((` ${tt`и`} `))}: туда ездят летом. Сейчас дорогу может закрыть снег.`}</p>` : ''}
      ${ids.some(x => GUIDE[x].alt > 2750) ? `<p class="warn">${tt`Маршрут поднимается выше 3000 м.`} <a href="tools.html#help" style="text-decoration:underline">${tt`Как вести себя на высоте`}</a></p>` : ''}
      ${reason() ? `<p class="warn">${reason()} <button type="button" class="link" data-start>${tt`Выбрать старт`}</button></p>` : ''}
      <h2>${tt`План по дням`}</h2>${p.list.map(d => dayHtml(d, li)).join('')}<button type="button" class="btn pri" data-do="send" style="width:100%;margin-top:18px">${icon('share', 22)}${tt`Отправить план друзьям`}</button>
      <div class="btns" style="margin-top:12px"><button type="button" class="btn" data-do="add">${icon('plus', 22)}${tt`Добавить`}</button>${shorter ? `<button type="button" class="btn" data-do="best">${icon('bolt', 22)}${tt`Короче`}</button>` : ''}</div>
      <label class="check" style="margin-top:6px"><span>${START.back}<small class="mut" style="display:block">${tt`Навигатор поведёт и обратно`}</small></span><input id="ret" type="checkbox" ${back ? 'checked' : ''} style="width:24px;height:24px;accent-color:var(--ac)"></label>
</section>
      <section id="price"><h2>${tt`Сколько стоит`}</h2><dl>${c.rows.map(([n, v, h]) => `<div><dt>${n}</dt><dd>${num(v)} ${tt`сом`} <span class="mut small">${h}</span></dd></div>`).join('')}</dl><p class="total"><span>${tt`С человека, вас ${c.men}`}</span><b>${tt`${c.about} сом`}</b></p><p class="mut small">${tt`Это примерно: гостевые дома, кафе и своя машина. Аренды машины здесь нет.`} <a href="tools.html#money" style="text-decoration:underline">${tt`Поставить свои цены`}</a></p></section>
      <section><h2>${tt`Открыть в навигаторе`}</h2><div class="btns" style="margin-top:10px"><a class="btn" target="_blank" rel="noopener" href="${google()}">${tt`Google Карты`}</a><a class="btn" target="_blank" rel="noopener" href="${yandex()}">${tt`Яндекс Карты`}</a></div>
      <p class="mut small" style="margin:14px 0 24px">${tt`Километры и время посчитаны по дорогам OpenStreetMap, без остановок. В горах, в темноте и зимой закладывайте больше.`}</p></section></div>`;
  }
  line(fit); needLines(ids, back).then(ok => ok && line(false));
}
const spots = () => [START.at, ...ids.map(id => byId(id).at), ...(back ? [START.at] : [])], ll = ([x, y]) => `${y.toFixed(4)},${x.toFixed(4)}`;
const google = () => { const s = spots().map(ll); return 'https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=' + s[0] + '&destination=' + s.at(-1) + (s.length > 2 ? '&waypoints=' + s.slice(1, -1).join('%7C') : ''); };
const yandex = () => 'https://yandex.ru/maps/?rtt=auto&rtext=' + spots().map(ll).join('~');
function line(fit) {
  if (!map || seeking) return; const path = [HOME, ...ids, ...(back && ids.length ? [HOME] : [])], c = path.slice(1).flatMap((id, i) => road(path[i], id).line());
  map.getSource('way').setData({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: c.length > 1 ? c : [START.at, START.at] } });
  for (const p of PLACES) pins[p.id].classList.toggle('dim', ids.length > 0 && !ids.includes(p.id)); tidy();
  if (fit) { const wide = innerWidth >= 860, e = c.length > 1 ? boundsOf(c.map(at => ({ at }))) : [[74.1, 41.45], [78.75, 43.1]]; map.fitBounds(e, { padding: wide ? 90 : { top: 74, bottom: 36, left: 40, right: 40 }, maxZoom: 12, duration: CALM ? 0 : 900 }); }
}
const tidy = () => declutter(map, [...PLACES].sort((a, b) => ids.includes(b.id) - ids.includes(a.id)), pins);

document.addEventListener('click', e => {
  const b = e.target.closest('[data-up],[data-down],[data-del],[data-do]'); if (!b) return; const { up, down, del } = b.dataset, act = b.dataset.do;
  if (up) { const i = +up;[ids[i - 1], ids[i]] = [ids[i], ids[i - 1]]; draw(); $(`[data-up="${i - 1}"]:not([disabled])`)?.focus(); }
  if (down) { const i = +down;[ids[i + 1], ids[i]] = [ids[i], ids[i + 1]]; draw(); $(`[data-down="${i + 1}"]:not([disabled])`)?.focus(); }
  if (del) { const n = nameOf(ids[+del]); ids.splice(+del, 1); draw(); say((`${tt`Убрали:`} `) + n); }
  if (act === 'send') post();
  if (act === 'skip') { skip(); seeking = false; draw(); }
  if (act === 'best') { ids = best(ids, true); draw(); say(tt`Порядок стал короче`); }
  if (act === 'save') { const t = get('trips', []).filter(x => pack(x.ids, x.back) !== pack(ids, back)); t.unshift({ ids: [...ids], back, one: true, t: Date.now() }); set('trips', t); say(tt`Поездка сохранена в «Моё»`); }
  if (act === 'add') { $('#add .list').innerHTML = PLACES.map(p => `<label class="pick"><img src="img/s/${p.id}.webp" alt=""><span><b>${p.name}</b><span class="mut small">${p.cat}, ${p.dist}</span></span><input type="checkbox" value="${p.id}" ${ids.includes(p.id) ? 'checked' : ''}></label>`).join(''); count(); $('#add').showModal(); }
});
const chosen = () => $$('#add input:checked').map(x => x.value), count = () => { const n = chosen().length; $('#add .main').textContent = n ? (`${tt`Построить,`} `) + places(n) : tt`Без мест`; };
$('#add .list').onchange = count; $('#add').onclick = e => { if (e.target === $('#add')) $('#add').close('no'); };
$('#add').onclose = () => { if ($('#add').returnValue !== 'ok') return; const c = chosen(), same = c.length === ids.length && c.every(x => ids.includes(x)); if (same) return; ids = best(c, true); draw(); };
$('#rbody').addEventListener('change', e => { if (e.target.id === 'ret') { back = e.target.checked; draw(); } });
const post = async () => { try { (await import('./tripcard.js')).send(ids); } catch { share(title(ids) + tt`, поездка с Сапаром`); } };
$('#share').onclick = post;
addEventListener('hashchange', () => { ({ ids, back } = unpack(location.hash.slice(1))); draw(); scrollTo(0, 0); });
draw(); if (stale()) locate().then(r => { if (r === 'new') location.reload(); });
try {
  const maplibregl = await maps(), m = await pageMap(maplibregl, 'map', { bounds: [[74.1, 41.45], [78.75, 43.1]] }); foldCredits(m);
  const top = m.getStyle().layers.find(l => l.type === 'symbol').id, dark = document.documentElement.dataset.theme === 'dark'; m.addSource('way', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  for (const [id, w, c] of [['way-edge', 9, dark ? '#081733' : '#fff'], ['way-line', 5, dark ? '#FF8FA8' : '#C2304C']]) m.addLayer({ id, type: 'line', source: 'way', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-width': w, 'line-color': c } }, top);
  for (const p of PLACES) { pins[p.id] = makePin(maplibregl, m, p, () => { location.href = 'place.html#' + p.id; }); pins[p.id].classList.remove('wait'); } startDot(maplibregl, m); map = m; map.on('move', tidy); line(true); fullMap(m, $('#rmap'), { onChange: () => line(true) });
} catch (e) { console.error('Карта не загрузилась:', e); $('#map').innerHTML = `<p class="mut" style="padding:80px 16px">${tt`Карта не загрузилась. Проверьте интернет.`}</p>`; }

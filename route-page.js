import { tt } from './i18n.js';
import { pageMap, maps } from './map-style.js';
import { PLACES, boundsOf, makePin, declutter, foldCredits } from './places.js';
import { GUIDE, TRIPS } from './guide.js';
import { road, needLines, setStart, CITIES, gate } from './roads.js';
import './lines.js';
import { startDot } from './start.js';
import { fullMap } from './full.js';
import { unknown, stale, locate, reason, skip, ASK } from './locate.js';
import { HOME, START, isSki, byId, nameOf, full, best, title, draft, pack, unpack, days, places, hours, kms, isWinter, dry, DRY } from './trip.js';
import { $, $$, icon, say, share, CALM, sum, suns } from './ui.js';
import { get, set } from './store.js';
import { schedule, cost, num } from './cost.js';
import { stayIn } from './stay.js';
import { warmNear, cold } from './warm.js';
import { pic } from './winter.js';

let { ids, back } = location.hash.length > 1 ? unpack(location.hash.slice(1)) : draft(), map, pins = {};
ids = ids.filter(byId); let seeking = false;
// По ссылке от друга считаем из того же города, чтобы дни совпали с картинкой. Свой выбор человека не трогаем
{ const by = location.hash.match(/,by-(\w+)/)?.[1]; if (by && CITIES[by] && unknown()) { skip(); if (by !== 'bishkek' && setStart(by)) location.reload(); } }
function seek() { seeking = true; locate().then(r => { if (r === 'new') { location.reload(); return; } if (seeking) { seeking = false; draw(); } }); }

const small = id => id === HOME ? '' : `<img src="img/s/${pic(id)}.webp" alt="" style="width:52px;height:44px;object-fit:cover;border-radius:6px;flex:none;margin-right:8px">`;
// Один день: что смотрим, сколько едем, где ночуем
const inn = d => d.night[1] && !d.night[2] && d.at !== 'alakul' ? stayIn(byId(d.at)) : { town: '', price: '' };
const startRow = li => li(HOME, -1, START.approx ? tt`Старт, дорога посчитана примерно` : reason() ? tt`Считаю от Бишкека.` : tt`Старт`, `<button type="button" class="link" data-start>${START.t ? tt`Изменить` : tt`Ехать от меня`}</button>`);
const hop = s => `<p class="hop">${icon('car', 20)}${s.km < 1 ? tt`Рядом` : tt`${kms(s.km)} км, ${hours(s.min)}`}</p>`;
const stop = s => s.id === HOME ? `<p class="hop home">${icon('home', 20)}${tt`Дорога домой`}: ${tt`${kms(s.km)} км, ${hours(s.min)}`}</p>` : `${hop(s)}<a class="stop" href="place.html#${s.id}"><img src="img/${pic(s.id)}.webp" alt="" loading="lazy" style="object-position:${GUIDE[s.id].where}"><span><b>${nameOf(s.id)}</b><small>${s.id === 'karakolgorge' && isSki() ? tt`Подъёмники с 9 до 16` : GUIDE[s.id].stay > 8 ? tt`Весь день на месте` : tt`На месте около ${hours(GUIDE[s.id].stay * 60)}`}</small></span></a>`;
// В холода после дня в горах или у озера: источник рядом с ночёвкой, каждый один раз, в последний вечер рядом с ним
const soak = d => d.night && cold() && d.at ? warmNear(d.at)[0] : null;
const bath = w => w ? `<p class="night">${icon('steam', 22)}<span>${tt`Вечером погреться: ${w.name}`}<small>${w.open}, ${w.price}</small></span><a href="tel:+${w.tel}">${tt`Позвонить`}</a></p>` : '';
function dayHtml(d, i, all) {
  const w = soak(d);
  return `<div class="day"><h3>${tt`День ${d.day}`}<small>${d.km >= 1 ? d.stops.length > 1 ? tt`${kms(d.km)} км, ${hours(d.min)} за рулём` : '' : d.same ? tt`остаётесь на месте` : ''}</small></h3>${d.stops.map(stop).join('')}${bath(all.slice(i + 1).some(x => soak(x) === w) ? null : w)}${d.night ? `<p class="night">${icon('moon', 22)}<span>${tt`Ночёвка: ${d.night[0]}`}${d.night[1] ? `<small>${inn(d).price || d.night[1]}</small>` : ''}</span>${inn(d).town ? `<a href="tools.html#stay=${inn(d).town}">${tt`Жильё`}</a>` : ''}</p>` : ''}</div>`;
}
// Правка: порядок, лишние места, старт и дорога домой. Открывается кнопкой «Изменить»
function editHtml(li, shorter) {
  return `<ol class="way">${ids.map((id, i) => li(id, i, byId(id).cat, `<button type="button" class="ib" data-up="${i}" ${i ? '' : 'disabled'} aria-label="${tt`Раньше: ${nameOf(id)}`}">${icon('up')}</button><button type="button" class="ib" data-down="${i}" ${i < ids.length - 1 ? '' : 'disabled'} aria-label="${tt`Позже: ${nameOf(id)}`}">${icon('dn')}</button><button type="button" class="ib" data-del="${i}" aria-label="${tt`Убрать: ${nameOf(id)}`}">${icon('x')}</button>`)).join('')}</ol>
    <div class="btns" style="margin-top:12px"><button type="button" class="btn" data-do="add">${icon('plus', 22)}${tt`Добавить`}</button>${shorter ? `<button type="button" class="btn" data-do="best">${icon('bolt', 22)}${tt`Короче`}</button>` : ''}</div>
    <label class="check" style="margin-top:6px"><span>${START.back}<small class="mut" style="display:block">${tt`Навигатор поведёт и обратно`}</small></span><input id="ret" type="checkbox" ${back ? 'checked' : ''} style="width:24px;height:24px;accent-color:var(--ac)"></label>`;
}
let edit = false;
function draw(fit = true) {
  set('route', { ids, back, one: true }); history.replaceState(null, '', ids.length ? '#' + pack(ids, back) : location.pathname); const p = schedule(ids), b = $('#rbody');
  $('#share').hidden = !ids.length; if (ids.length && !seeking && unknown()) seek();
  if (ids.length && seeking) { b.innerHTML = `<div class="lead"><h1>${title(ids)}</h1><i class="sun-m" data-sun="think" style="margin-top:10px"></i><button type="button" class="pill" data-do="skip" style="margin:4px 0 10px">${tt`Ехать из Бишкека`}</button><p class="mut" role="status">${ASK}</p></div>`; suns(); return; }
  if (!ids.length) b.innerHTML = `<section class="start"><h1>${tt`Соберите поездку`}</h1><p class="mut" style="margin-top:6px">${tt`Выберите места, а порядок и дни посчитаются сами.`}</p><div class="btns" style="margin-top:16px"><button type="button" class="btn pri" data-do="add">${icon('plus', 22)}${tt`Выбрать места`}</button></div></section>
    <div class="leaf"><section><h2>${tt`Готовые поездки`}</h2>${TRIPS.map(t => ({ ...t, ids: HOME === 'bishkek' ? t.ids : best(t.ids, true) })).map(t => { const q = full(t.ids); return `<div class="trip"><a href="#${pack(t.ids, false)}"><span class="fan">${t.ids.slice(0, 2).map(x => `<img src="img/s/${pic(x)}.webp" alt="">`).join('')}</span><span><b>${t.name}</b><small>${tt`${days(q.days)}, ${kms(q.km)} км${t.summer ? tt`, летом` : ''}`}</small></span></a></div>`; }).join('')}</section></div>`;
  else {
    const li = (id, i, sub, act = '') => `<li>${small(id)}<span><b>${nameOf(id)}</b><small>${sub}</small></span>${act}</li>`, winter = isWinter() && ids.filter(x => GUIDE[x].summer), shorter = full(best(ids, true)).min < p.min - 20, c = cost(ids);
    b.innerHTML = `<div class="lead"><h1>${title(ids)}</h1><ul class="three"><li><b>${days(p.days)}</b><small>${tt`с дорогой домой`}</small></li><li><b>${tt`${kms(p.km)} км`}</b><small>${tt`${hours(p.min)} за рулём`}</small></li><li><b>${tt`${c.about} сом`}</b><small>${tt`с человека, примерно`}</small></li></ul></div>
      <div class="leaf"><section>${ids.some(x => dry(x)) ? `<p class="warn">${DRY}</p>` : ''}${winter?.length ? `<p class="warn">${tt`${winter.map(nameOf).join((` ${tt`и`} `))}: туда ездят летом. Сейчас дорогу может закрыть снег.`}</p>` : ''}
      ${!winter?.length && ids.some(x => GUIDE[x].alt > 2750) ? `<p class="warn">${tt`Маршрут поднимается выше 3000 м.`} <a href="tools.html#help" style="text-decoration:underline">${tt`Как вести себя на высоте`}</a></p>` : ''}
      <div class="h"><h2>${edit ? tt`Изменить поездку` : tt`План по дням`}</h2><button type="button" class="pill" data-do="edit" aria-expanded="${edit}">${edit ? tt`Готово` : tt`Изменить`}</button></div>
      ${edit ? editHtml(li, shorter) : `<ol class="way begin">${startRow(li)}</ol>${p.list.map(dayHtml).join('')}`}</section>
      <section class="folds"><button type="button" class="li" data-do="send">${icon('share')}<span>${tt`Отправить план друзьям`}</span>${icon('fwd', 18)}</button><a class="li" href="map.html#trip=${pack(ids, back)}">${icon('play', 24, 'currentColor')}<span>${tt`Показать путь на карте`}</span>${icon('fwd', 18)}</a><button type="button" class="li" data-do="save">${icon('save')}<span>${tt`Сохранить в «Моё»`}</span></button>
      <details class="fold" id="price"><summary>${tt`Из чего цена`}</summary><div><dl>${c.rows.map(([n, v, h]) => `<div><dt>${n}</dt><dd>${num(v)} ${tt`сом`} <span class="mut small">${h}</span></dd></div>`).join('')}</dl><p class="total"><span>${tt`С человека, вас ${c.men}`}</span><b>${tt`${c.about} сом`}</b></p><p class="mut small">${tt`Это примерно: гостевые дома, кафе и своя машина. Аренды машины здесь нет.`} <a href="tools.html#money" style="text-decoration:underline">${tt`Поставить свои цены`}</a></p></div></details><details class="fold"><summary>${tt`Открыть в Google или Яндекс`}</summary><div><div class="btns" style="margin-top:10px"><a class="btn" target="_blank" rel="noopener" href="${google()}">${tt`Google Карты`}</a><a class="btn" target="_blank" rel="noopener" href="${yandex()}">${tt`Яндекс Карты`}</a></div>
      <p class="mut small" style="margin-top:14px">${tt`Километры и время посчитаны по дорогам OpenStreetMap, без остановок. В горах, в темноте и зимой закладывайте больше.`}</p></div></details></section></div>
      <a class="btn pri gobar" href="live.html#${pack(ids, back)}">${icon('car', 24)}${tt`Поехали`}</a>`;
  }
  line(fit); needLines(ids, back).then(ok => ok && line(false));
}
const spots = () => [START.at, ...ids.map(id => gate(byId(id))), ...(back ? [START.at] : [])], ll = ([x, y]) => `${y.toFixed(4)},${x.toFixed(4)}`;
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
  if (act === 'edit') { edit = !edit; draw(false); $('[data-do=edit]').focus({ preventScroll: true }); }
  if (act === 'send') post();
  if (act === 'skip') { skip(); seeking = false; draw(); }
  if (act === 'best') { ids = best(ids, true); draw(); say(tt`Порядок стал короче`); }
  if (act === 'save') { const t = get('trips', []).filter(x => pack(x.ids, x.back) !== pack(ids, back)); t.unshift({ ids: [...ids], back, one: true, t: Date.now() }); set('trips', t); say(tt`Поездка сохранена в «Моё»`); }
  if (act === 'add') { $('#add .list').innerHTML = PLACES.map(p => `<label class="pick"><img src="img/s/${pic(p.id)}.webp" alt=""><span><b>${p.name}</b><span class="mut small">${p.cat}, ${p.dist}</span></span><input type="checkbox" value="${p.id}" ${ids.includes(p.id) ? 'checked' : ''}></label>`).join(''); count(); $('#add').showModal(); }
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

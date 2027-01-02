import { tt, LANG, VOICE } from './i18n.js';
import { pageMap, maps } from './map-style.js';
import { PLACES, makePin, foldCredits, AREAS, areaOf } from './places.js';
import { GUIDE } from './guide.js';
import { road } from './roads.js';
import { byId, hours, kms, HOME, START, best, draft, pack, places, dry, DRY } from './trip.js';
import { weather, deg } from './weather.js';
import { $, $$, icon, row, saveBtn, sum, say, share, back, suns, CALM } from './ui.js';
import './start.js';
import { fullMap } from './full.js';
import { seen, set } from './store.js';
import { lake, LAKE_ALL, RING } from './lake.js';
import { hillsFold, hillSide } from './eat.js';
import { bus, showBus } from './transit.js';
import { stamps, STAMP, INK, stampSvg, putStamp, onSpot, blurry, where, between, dateOf } from './stamps.js';
import { sunTimes, hm } from './sun.js';
import { swimBox, SWIM_SRC } from './swim.js';
import { warmBox, warmSrc } from './warm.js';
import { priceBox, PRICE_SRC, ASK_PRICE } from './price.js';
import { shots, leaf, authors } from './photos.js';
import { shut, shutSay, credits } from './fresh.js';
import { party } from './party.js';
import { CITY_GAMES, surprised, surprise, check } from './surprise.js';
import { src, winterPic } from './winter.js';

const land = p => { const a = AREAS.find(a => a.id === areaOf(p)); return a.id === 'city' ? '' : ', ' + a.full; }; // в какой области место
const talk = window.speechSynthesis; let reading = 0;
function open() {
  hush(); const p = byId(location.hash.slice(1)); if (!p) { location.replace('places.html'); return; }
  const g = GUIDE[p.id], cold = winterPic(p.id), r = road(HOME, p.id), near = PLACES.filter(x => x !== p && !dry(x.id)).sort((a, b) => road(p.id, a.id).min - road(p.id, b.id).min).slice(0, 3);
  document.title = p.name + tt`, Сапар`; seen(p.id); scrollTo(0, 0); 
  $('#page').innerHTML = `
  <div class="hero">${shots(p.id, `<img src="${src(p.id)}" alt="${p.name}" style="object-position:${g.where}">`)}<div class="bar"><button type="button" class="ib on-photo" id="back" aria-label="${tt`Назад`}">${icon('back')}</button><button type="button" class="ib on-photo" id="share" aria-label="${tt`Поделиться`}">${icon('share')}</button>${saveBtn(p).replace('class="save"', 'class="save ib on-photo"')}</div></div>
  <div class="lead"><h1>${p.name}</h1><p class="closed" id="closed"${shut(p.id) ? '' : ' hidden'}>${shutSay(p.id)}</p>${r.km < 1 ? `<p class="mut">${p.cat}${land(p)}. ${HOME === 'bishkek' ? tt`В центре Бишкека` : tt`Совсем рядом с вами`}.</p>` : `${sum(kms(r.km))}<p class="mut">${p.cat}${land(p)}. ${tt`${START.from} по дороге, около ${hours(r.min)}`}</p>`}<button type="button" class="link from-me" data-start>${START.t ? tt`Другой старт` : tt`Посчитать от меня`}</button>
    <div class="calm"><a href="live.html#${p.id}">${icon('car', 24)}<span>${tt`Доехать`}</span></a><a href="map.html#${p.id}">${icon('map', 24)}<span>${tt`На карте`}</span></a>${talk ? `<button type="button" id="listen">${icon('play', 24, 'currentColor')}<span>${tt`Послушать`}</span></button>` : ''}</div></div>
  <div class="leaf"><div><section>${g.spring && dry(p.id) && !shut(p.id) ? `<p class="warn">${DRY}</p>` : ''}<h2>${tt`Погода`}</h2><div id="w" class="mut">${tt`Загружаю прогноз`}</div><p class="mut small dawn">${icon('sun', 20)}${tt`Рассвет ${hm(sunTimes(p.at).rise)}, закат ${hm(sunTimes(p.at).set)}`}</p></section>
  <section><button type="button" class="box win" id="been">${stampPic(p.id)}<span>${stampText(p.id)}</span>${icon('fwd', 18)}</button><button type="button" class="box" id="sur" hidden></button></section>
  ${priceBox(p.id)}${swimBox(p.id)}<section><h2>${tt`Полезно знать`}</h2><dl>${g.facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}${ASK_PRICE.includes(p.id) ? `<div><dt>${tt`Цена`}</dt><dd>${tt`Свежей цены мы не нашли, уточните у них. Возьмите наличные`}</dd></div>` : ''}<div><dt>${tt`Что взять`}</dt><dd>${g.wear}</dd></div></dl></section>${warmBox(p.id)}
  <section class="folds"><details class="fold"><summary>${tt`Рассказ о месте`}</summary><div id="story">${g.story.map(t => `<p>${t}</p>`).join('')}</div></details>${bus(p.id) ? `<details class="fold"><summary>${tt`Как доехать без машины`}</summary><div id="bus"></div></details>` : ''}${hillSide(p.id) ? hillsFold(false, hillSide(p.id)) : ''}<details class="fold"><summary>${tt`Откуда сведения`}</summary><ul class="src">${[...g.src, ...(PRICE_SRC[p.id] || []), ...(SWIM_SRC[p.id] || []), ...warmSrc(p.id)].map(([n, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${n}</a></li>`).join('')}</ul>${p.own ? `<p class="mut small">${tt`Место добавил автор гида.`}</p>` : ''}<p class="mut small">${tt`Цены, часы работы и дороги меняются. Проверьте их перед выездом.`}</p><p class="mut small" style="margin-top:8px">${g.drawn ? tt`Это рисунок, а не фото: своего снимка этого места у нас пока нет.` : g.own ? tt`Фото: ${g.by}` : g.site ? tt`Фото: ${`<a href="${g.site}" target="_blank" rel="noopener">${g.by}</a>`}` : tt`Фото: ${authors(p.id, g.by)}, Wikimedia Commons`}</p>${credits(p.id).length ? `<p class="mut small" style="margin-top:8px">${tt`Ещё фото: ${credits(p.id).map(c => c.url ? `<a href="${c.url}" target="_blank" rel="noopener">${c.text}</a>` : c.text).join('; ')}`}</p>` : ''}${cold ? `<p class="mut small" style="margin-top:8px">${tt`Зимнее фото: ${`<a href="${cold.url}" target="_blank" rel="noopener">${cold.by}</a>`}, Flickr`}${cold.more ? `. <a href="${cold.more[1]}" target="_blank" rel="noopener">${cold.more[0]}</a>` : ''}</p>` : ''}</details></section></div>
  <div><section><h2>${tt`Где это`}</h2><div class="minimap"><div id="map"></div></div></section>
  <section><h2>${tt`Ближе всего по дороге`}</h2>${near.map(x => { const d = road(p.id, x.id); return row(x, tt`${kms(d.km)} км, ${hours(d.min)}`); }).join('')}</section></div></div><div id="trip-bar"></div>`;
  bar(p); extra(p); leaf($('.hero'));
  if (bus(p.id)) showBus($('#bus'), p.id);
  suns(); $('#been').onclick = () => been(p); $('#back').onclick = back; $('#share').onclick = () => share(p.name + tt`, гид Сапар`); if (talk) $('#listen').onclick = () => { if (reading) return hush(); $('#story').parentNode.open = true; read(p); };
  weather(p.at, g.alt).then(w => { if (location.hash.slice(1) !== p.id) return; $('#w').className = ''; $('#w').innerHTML = `<div id="sky"><strong>${deg(w.now)}</strong><span>${w.sky[0].toUpperCase() + w.sky.slice(1)}<br><span class="mut">${tt`ветер ${Math.round(w.wind)} м/с`}</span></span></div><ul class="fore">${w.days.map(d => `<li><b>${d.name}</b>${deg(d.max)} <span>${deg(d.min)}</span><span>${d.sky === tt`переменная облачность` ? tt`местами облака` : d.sky}</span></li>`).join('')}</ul><p class="mut small" style="margin-top:10px">${tt`Прогноз: MET Norway`}</p>`; }).catch(() => { $('#w').textContent = tt`Прогноз не загрузился. Проверьте интернет.`; });
  const box = $('.minimap'); new IntersectionObserver((e, o) => { if (!e.some(x => x.isIntersecting)) return; o.disconnect(); let maplibregl; maps().then(g => pageMap(maplibregl = g, $('#map'), { center: p.at, zoom: Math.min(p.zoom, 13) - 2.2 })).then(m => { foldCredits(m); fullMap(m, box); makePin(maplibregl, m, p, () => { location.href = 'map.html#' + p.id; }).classList.remove('wait'); }).catch(() => { box.innerHTML = `<p class="mut" style="padding:16px">${tt`Карта не загрузилась. Проверьте интернет.`}</p>`; }); }, { rootMargin: '200px' }).observe(box);
}
const stampText = id => { if (id === 'issykkul') return `<b>${tt`Главный штамп`}</b><small>${tt`${lake().n} из ${LAKE_ALL}`}</small>`; const s = stamps()[id], part = RING.includes(id); return s ? `<b>${tt`Штамп ваш`}</b><small>${tt`В дневнике с ${dateOf(s.t)}`}</small>` : `<b>${tt`Получить штамп на месте`}</b>${part ? `<small>${tt`И часть главного штампа Иссык-Куля`}</small>` : CITY_GAMES[id] ? `<small>${tt`И сюрприз, он откроется только здесь`}</small>` : ''}`; };
// Сюрприз видит тот, кто уже получил здесь штамп. Играть можно, только стоя на месте
let here = '';
function extra(p) {
  const b = $('#sur'), n = surprised(p.id); if (!b || !CITY_GAMES[p.id] || !stamps()[p.id]) return; b.hidden = false;
  b.innerHTML = `<i class="sun-s" data-sun="small"></i><span>${tt`Сюрприз этого места`}${n && p.id !== 'victory' ? `<small class="mut" style="display:block">${tt`Ваш результат: ${n} из 3`}</small>` : ''}</span>${icon('fwd', 18)}`; suns(b);
  b.onclick = async () => { b.disabled = true; here === p.id ? await surprise(p.id) : await check(p.id); b.disabled = false; };
}
addEventListener('sur', () => { const p = byId(location.hash.slice(1)); if (p) extra(p); });
const stampPic = id => stampSvg(id, stamps()[id], stamps()[id] && STAMP[id] ? INK[document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'][STAMP[id][2]] : 'var(--mut)');
// Главная кнопка: место в поездку, а потом сразу в план
function bar(p) {
  const { ids, back } = draft(), b = $('#trip-bar'); b.className = 'gobar-box';
  b.innerHTML = ids.includes(p.id) ? `<a class="btn pri gobar" href="route.html#${pack(ids, back)}">${icon('route', 24)}${tt`Открыть план, ${places(ids.length)}`}</a>` : `<button type="button" class="btn pri gobar">${icon('plus', 24)}${tt`Добавить в поездку`}</button>`;
  const add = $('button', b); if (add) add.onclick = () => { set('route', { ids: best([...ids, p.id], true), back, one: true }); bar(p); $('.gobar', b).focus({ preventScroll: true }); navigator.vibrate?.(12); };
}
async function been(p) {
  if (p.id === 'issykkul') { location.href = 'round.html#stamp'; return; }
  if (stamps()[p.id]) { location.href = 'pass.html#stamps'; return; } const b = $('#been'), t = b.children[1]; b.disabled = true; t.textContent = tt`Проверяю, где вы`; let won = false;
  try { const c = await where({ maximumAge: 0 }), at = [c.longitude, c.latitude]; if (!onSpot(p.id, at)) say(tt`До места ещё ${kms(between(at, p.at))} км по прямой. Штамп ставится только на месте`, 5000); else if (blurry(p.id, c.accuracy)) say(tt`Сигнал слишком неточный. Выйдите под открытое небо и попробуйте ещё раз`, 5000); else won = putStamp(p.id, at, c.accuracy); }
  catch (e) { say(e.code === 1 ? tt`Без геолокации штамп не поставить. Разрешите её в настройках браузера` : tt`Нет сигнала. Выйдите под открытое небо и попробуйте ещё раз`, 5000); } b.disabled = false; t.innerHTML = stampText(p.id); if (won) { b.firstElementChild.outerHTML = stampPic(p.id); here = p.id; extra(p); party([p.id]); }
}
// Чтение вслух голосом телефона, по предложениям: длинные куски браузеры обрывают
function hush() { reading = 0; talk?.cancel(); $$('#story .now').forEach(x => x.classList.remove('now')); const b = $('#listen'); if (b) { b.firstElementChild.outerHTML = icon('play', 24, 'currentColor'); b.children[1].textContent = tt`Послушать`; } }
let token = 0;
function read() {
  const v = talk.getVoices().filter(x => x.lang.toLowerCase().startsWith(LANG)), voice = v.find(x => /milena|google|premium|enhanced/i.test(x.name)) || v[0], me = ++token;
  if (talk.getVoices().length && !voice) { say(tt`На этом устройстве нет русского голоса`, 4000); return; }
  reading = 1; const b = $('#listen'); b.firstElementChild.outerHTML = icon('pause', 26); b.children[1].textContent = tt`Остановить`;
  const q = $$('#story p').flatMap(el => el.textContent.match(/[^.!?]+[.!?]+["»]?/g).map(s => [el, s.trim()])); talk.cancel();
  const next = () => { if (me !== token || !reading) return; const x = q.shift(); if (!x) { hush(); return; }
    if (!x[0].classList.contains('now')) { $$('#story .now').forEach(y => y.classList.remove('now')); x[0].classList.add('now'); x[0].scrollIntoView({ behavior: CALM ? 'auto' : 'smooth', block: 'nearest' }); }
    const u = new SpeechSynthesisUtterance(LANG !== 'ru' ? x[1] : x[1].replace(/(\d)–(\d)/g, '$1, $2').replace('XX века', 'двадцатого века').replace('XIX века', 'девятнадцатого века').replace('к XI или началу XII века', 'к одиннадцатому или началу двенадцатого века').replace('XI века', 'одиннадцатого века').replace('VI–X веков', 'шестого–десятого веков').replace('XV веку', 'пятнадцатому веку').replace('X века', 'десятого века').replace('XVI века', 'шестнадцатого века').replace('XI веке', 'одиннадцатом веке')); u.lang = VOICE; if (voice) u.voice = voice; u.rate = .97; u.onend = next; u.onerror = e => { if (me === token && !/cancel|interrupt/.test(e.error)) { hush(); say(tt`Не получилось прочитать вслух`); } }; talk.speak(u); };
  next();
}
talk?.getVoices(); addEventListener('pagehide', () => talk?.cancel()); addEventListener('hashchange', open); open();
// Правка пришла, когда страница уже открыта: «закрыто» показываем сразу, остальное при следующем открытии
addEventListener('fresh', () => { const id = location.hash.slice(1), b = $('#closed'); if (b) { b.hidden = !shut(id); b.textContent = shutSay(id); } });

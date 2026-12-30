import { tt, LANG, VOICE } from './i18n.js';
import { pageMap, maps } from './map-style.js';
import { PLACES, makePin, foldCredits } from './places.js';
import { GUIDE } from './guide.js';
import { road } from './roads.js';
import { byId, hours, kms, HOME, START } from './trip.js';
import { weather, deg } from './weather.js';
import { $, $$, icon, row, saveBtn, sum, say, share, back, suns, CALM } from './ui.js';
import './start.js';
import { fullMap } from './full.js';
import { seen } from './store.js';
import { lake, LAKE_ALL, RING } from './lake.js';
import { findSvg } from './way.js';
import { bus, showBus } from './transit.js';
import { stamps, putStamp, onSpot, blurry, where, between, dateOf } from './stamps.js';
import { sunTimes, hm } from './sun.js';

const talk = window.speechSynthesis; let reading = 0;
function open() {
  hush(); const p = byId(location.hash.slice(1)); if (!p) { location.replace('places.html'); return; }
  const g = GUIDE[p.id], r = road(HOME, p.id), near = PLACES.filter(x => x !== p).sort((a, b) => road(p.id, a.id).min - road(p.id, b.id).min).slice(0, 3);
  document.title = p.name + tt`, Сапар`; seen(p.id); scrollTo(0, 0); const part = RING.includes(p.id), mins = Math.max(1, Math.round(g.story.join(' ').length / 850));
  $('#page').innerHTML = `
  <div class="hero"><img src="img/${p.id}.webp" alt="${p.name}" style="object-position:${g.where}"><div class="bar"><button type="button" class="ib on-photo" id="back" aria-label="${tt`Назад`}">${icon('back')}</button><button type="button" class="ib on-photo" id="share" aria-label="${tt`Поделиться`}">${icon('share')}</button>${saveBtn(p).replace('class="save"', 'class="save ib on-photo"')}</div></div>
  <div class="lead"><h1>${p.name}</h1>${r.km < 1 ? `<p class="mut">${p.cat}. ${HOME === 'bishkek' ? tt`В центре Бишкека` : tt`Совсем рядом с вами`}.</p>` : `${sum(kms(r.km))}<p class="mut">${p.cat}. ${tt`${START.from} по дороге, около ${hours(r.min)}`}</p>`}<button type="button" class="pill" data-start>${icon('loc', 18)}${START.t ? tt`Другой старт` : tt`Посчитать от меня`}${icon('fwd', 16)}</button>
    <div class="dots"><a href="route.html#${p.id}">${icon('route', 26)}<span>${tt`Маршрут`}</span></a><a href="map.html#${p.id}">${icon('map', 26)}<span>${tt`На карте`}</span></a>${talk ? `<button type="button" id="listen">${icon('play', 26, 'currentColor')}<span>${tt`Послушать рассказ`}</span><small>${tt`${mins} мин`}</small></button>` : ''}</div></div>
  <div class="leaf"><div><section><h2>${tt`Погода`}</h2><div id="w" class="mut">${tt`Загружаю прогноз`}</div><p class="mut small dawn">${icon('sun', 20)}${tt`Рассвет ${hm(sunTimes(p.at).rise)}, закат ${hm(sunTimes(p.at).set)}`}</p></section>
  <section>
    <a class="box" href="ask.html#${p.id}"><i class="sun-s" data-sun="small"></i><span>${tt`Спросить Нура об этом месте`}</span>${icon('fwd', 18)}</a>
    <button type="button" class="box" id="been">${icon('stamp')}<span>${stampText(p.id)}</span>${icon('fwd', 18)}</button>
    ${part ? `<a class="box" href="round.html#stamp"><i class="patch">${findSvg(p.id, lake().got[p.id] ? 2 : 1)}</i><span>${lake().got[p.id] ? tt`Эта часть главного штампа уже ваша` : tt`Здесь можно получить часть главного штампа`}</span>${icon('fwd', 18)}</a>` : ''}</section>
  <section><h2>${tt`Полезно знать`}</h2><dl>${g.facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}<div><dt>${tt`Что взять`}</dt><dd>${g.wear}</dd></div></dl></section>
  <section class="folds"><details class="fold"><summary>${tt`Рассказ о месте`}</summary><div id="story">${g.story.map(t => `<p>${t}</p>`).join('')}</div></details>${bus(p.id) ? `<details class="fold"><summary>${tt`Как доехать без машины`}</summary><div id="bus"></div></details>` : ''}<details class="fold"><summary>${tt`Откуда сведения`}</summary><ul class="src">${g.src.map(([n, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${n}</a></li>`).join('')}</ul><p class="mut small">${tt`Цены, часы работы и дороги меняются. Проверьте их перед выездом.`}</p><p class="mut small" style="margin-top:8px">${tt`Фото: ${g.by}, Wikimedia Commons`}</p></details></section></div>
  <div><section><h2>${tt`Где это`}</h2><div class="minimap"><div id="map"></div></div></section>
  <section><h2>${tt`Ближе всего по дороге`}</h2>${near.map(x => { const d = road(p.id, x.id); return row(x, tt`${kms(d.km)} км, ${hours(d.min)}`); }).join('')}</section></div></div>`;
  if (bus(p.id)) showBus($('#bus'), p.id);
  suns(); $('#been').onclick = () => been(p); $('#back').onclick = back; $('#share').onclick = () => share(p.name + tt`, гид Сапар`); if (talk) $('#listen').onclick = () => { if (reading) return hush(); $('#story').parentNode.open = true; read(p); };
  weather(p.at, g.alt).then(w => { if (location.hash.slice(1) !== p.id) return; $('#w').className = ''; $('#w').innerHTML = `<div id="sky"><strong>${deg(w.now)}</strong><span>${w.sky[0].toUpperCase() + w.sky.slice(1)}<br><span class="mut">${tt`ветер ${Math.round(w.wind)} м/с`}</span></span></div><ul class="fore">${w.days.map(d => `<li><b>${d.name}</b>${deg(d.max)} <span>${deg(d.min)}</span><span>${d.sky === tt`переменная облачность` ? tt`местами облака` : d.sky}</span></li>`).join('')}</ul><p class="mut small" style="margin-top:10px">${tt`Прогноз: MET Norway`}</p>`; }).catch(() => { $('#w').textContent = tt`Прогноз не загрузился. Проверьте интернет.`; });
  const box = $('.minimap'); new IntersectionObserver((e, o) => { if (!e.some(x => x.isIntersecting)) return; o.disconnect(); let maplibregl; maps().then(g => pageMap(maplibregl = g, $('#map'), { center: p.at, zoom: Math.min(p.zoom, 13) - 2.2 })).then(m => { foldCredits(m); fullMap(m, box); makePin(maplibregl, m, p, () => { location.href = 'map.html#' + p.id; }).classList.remove('wait'); }).catch(() => { box.innerHTML = `<p class="mut" style="padding:16px">${tt`Карта не загрузилась. Проверьте интернет.`}</p>`; }); }, { rootMargin: '200px' }).observe(box);
}
const stampText = id => { if (id === 'issykkul') return tt`Главный штамп: ${lake().n} из ${LAKE_ALL}`; const s = stamps()[id]; return s ? tt`В дневнике с ${dateOf(s.t)}` : tt`Получить штамп на месте`; };
async function been(p) {
  if (p.id === 'issykkul') { location.href = 'round.html#stamp'; return; }
  if (stamps()[p.id]) { location.href = 'pass.html#stamps'; return; } const b = $('#been'), t = b.children[1]; b.disabled = true; t.textContent = tt`Проверяю, где вы`;
  try { const c = await where({ maximumAge: 0 }), at = [c.longitude, c.latitude]; if (!onSpot(p.id, at)) say(tt`До места ещё ${kms(between(at, p.at))} км по прямой. Штамп ставится только на месте`, 5000); else if (blurry(p.id, c.accuracy)) say(tt`Сигнал слишком неточный. Выйдите под открытое небо и попробуйте ещё раз`, 5000); else { putStamp(p.id, at, c.accuracy); say(tt`Штамп в дневнике`); } }
  catch (e) { say(e.code === 1 ? tt`Без геолокации штамп не поставить. Разрешите её в настройках браузера` : tt`Нет сигнала. Выйдите под открытое небо и попробуйте ещё раз`, 5000); } b.disabled = false; t.textContent = stampText(p.id);
}
// Чтение вслух голосом телефона, по предложениям: длинные куски браузеры обрывают
function hush() { reading = 0; talk?.cancel(); $$('#story .now').forEach(x => x.classList.remove('now')); const b = $('#listen'); if (b) { b.firstElementChild.outerHTML = icon('play', 26, 'currentColor'); b.children[1].textContent = tt`Послушать рассказ`; } }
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

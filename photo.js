import { tt, dec, dayMonth } from './i18n.js';
import { load, whatIs, keep, small, gps, toCanvas } from './recog.js';
import { where } from './stamps.js';
import { byId } from './trip.js';
import { GUIDE } from './guide.js';
import { $, $$, icon, row, suns, say, CALM } from './ui.js';
import { get, set } from './store.js';
import { pic } from './winter.js';

const box = $('#photo'), file = $('#pickfile'), HINT = tt`Наведите на здание, скалу или озеро`;
let spot, last, stream, turn = 0, note = '', watch, hintT, digital = 1, glide;
const day = t => dayMonth(t);
function stopCam() { clearInterval(watch); cancelAnimationFrame(glide); stream?.getTracks().forEach(t => t.stop()); stream = null; }

/* Стартовый экран */
function start() {
  stopCam(); turn++; document.body.classList.remove('shooting'); $('header').inert = false; const shots = get('shots', []).filter(s => byId(s.id)), can = navigator.mediaDevices?.getUserMedia;
  box.innerHTML = `<div class="empty"><i class="sun-l" data-sun="${note ? 'sorry' : 'idle'}"></i><h1>${note ? tt`Камера не включилась` : tt`Что это за место?`}</h1><p class="mut" style="max-width:360px" ${note ? 'role="alert"' : ''}>${note || tt`Снимите башню, гору или озеро, а я попробую узнать. Фото остаётся на вашем устройстве.`}</p>
    <div class="go">${can ? `<button type="button" class="btn pri" id="on">${icon('cam', 22)}${note ? tt`Попробовать ещё раз` : tt`Включить камеру`}</button>` : ''}<button type="button" class="btn" data-file>${icon('img', 22)}${tt`Выбрать фото`}</button></div>
    ${get('model', false) ? '' : `<p class="mut small" style="max-width:340px">${tt`В первый раз загрузится модель, около 30 МБ. Лучше сделать это по Wi‑Fi, дальше она работает без интернета.`}</p>`}</div>
    <section><a class="picker" href="pick.html"><span class="stack">${['sonkul', 'skazka', 'burana'].map(x => `<img src="img/s/${pic(x)}.webp" alt="">`).join('')}</span><span><b>${tt`Листайте фото, соберу поездку`}</b><span>${tt`Под ваши дни и сезон`}</span></span></a></section>
    ${shots.length ? `<section><h2>${tt`Прошлые фото`}</h2><ul class="film" style="margin-top:12px">${shots.map(s => `<li><a href="place.html#${s.id}"><img src="${s.img}" alt=""><b>${byId(s.id).name}</b><small>${day(s.t)}</small></a></li>`).join('')}</ul></section>` : ''}`;
  note = ''; suns(box); if ($('#on')) $('#on').onclick = camera;
}
// Кнопка «назад» на телефоне закрывает камеру, а не уводит со страницы
const leave = (why = '') => { note = why; history.state?.cam ? history.back() : start(); };
addEventListener('popstate', () => { if ($('#cam')) start(); });
box.addEventListener('click', e => { if (e.target.closest('[data-file]')) file.click(); if (e.target.closest('[data-again]')) camera(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && $('#cam')) leave(); });

/* Полный экран: один и тот же для съёмки, ожидания и ответа */
function stage(state) {
  if (!history.state?.cam) history.pushState({ cam: 1 }, '');
  const first = !$('#cam'); document.body.classList.add('shooting'); $('header').inert = true; scrollTo(0, 0);
  box.innerHTML = `<div id="cam" data-s="${state}" class="${first ? 'in' : ''}"><div class="view"><div class="pic"></div><p class="hint" role="status"></p><div class="zoom" role="group" aria-label="${tt`Приближение`}"></div></div>
    <button type="button" class="ib on-cam" id="off" aria-label="${tt`Закрыть`}">${icon('x')}</button><div class="shoot"><button type="button" data-file>${icon('img', 26)}${tt`Галерея`}</button><button type="button" id="snap" aria-label="${tt`Сфотографировать`}" disabled><i data-sun="think"></i></button><button type="button" id="torch" aria-pressed="false" hidden>${icon('bolt', 26)}${tt`Фонарик`}</button></div></div>`;
  suns(box); $('#off').onclick = () => leave();
}
function hint(t, ms) { const h = $('#cam .hint'); if (!h) return; clearTimeout(hintT); if (h.textContent !== t) h.textContent = t; h.classList.toggle('on', !!t); if (ms) hintT = setTimeout(() => h.classList.remove('on'), ms); }

async function camera() {
  stopCam(); const me = ++turn; stage('live'); hint(tt`Включаю камеру`); let s;
  try { s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false }); }
  catch (e) { if (me === turn) leave(e.name === 'NotAllowedError' ? tt`Доступ к камере закрыт. Разрешите его в настройках браузера для этого сайта или выберите готовое фото.` : e.name === 'NotReadableError' ? tt`Камеру занимает другое приложение. Закройте его и попробуйте снова.` : tt`Камера не нашлась. Выберите готовое фото.`); return; }
  if (me !== turn) return s.getTracks().forEach(t => t.stop());
  stream = s; const v = document.createElement('video'); v.playsInline = v.muted = v.autoplay = true; v.srcObject = s; $('.pic').append(v);
  if (get('model', false)) load().catch(() => { });
  // Если место на карте уже разрешали, берём его к снимку. Сами разрешения здесь не просим
  spot = null; navigator.permissions?.query({ name: 'geolocation' }).then(x => x.state === 'granted' && where()).then(c => { if (c && me === turn) spot = c; }).catch(() => { });
  const track = s.getVideoTracks()[0], caps = track.getCapabilities?.() || {};
  track.onended = () => { if (me === turn) leave(tt`Камера отключилась. Попробуйте включить её снова.`); };
  v.onloadeddata = () => { if (me !== turn) return; $('#snap').disabled = false; $('#snap').focus({ preventScroll: true }); hint(HINT, 4000); v.classList.add('on'); };
  zoomer(track, caps, v); if (caps.torch) torch(track); focus(track, caps, v); light(v, me);
  $('#snap').onclick = () => { if (!v.videoWidth) return; navigator.vibrate?.(12); $('.view').classList.add('blink'); const c = seenPart(v); stopCam(); look(c, spot && [spot.longitude, spot.latitude], false, spot?.accuracy); };
}
// В снимок попадает ровно то, что было видно на экране
function seenPart(v) {
  const r = $('.view').getBoundingClientRect(), k = Math.max(r.width / v.videoWidth, r.height / v.videoHeight) * digital, w = r.width / k, h = r.height / k, m = Math.min(1, 1024 / Math.max(w, h)), c = document.createElement('canvas');
  c.width = Math.round(w * m); c.height = Math.round(h * m); c.getContext('2d', { willReadFrequently: true }).drawImage(v, (v.videoWidth - w) / 2, (v.videoHeight - h) / 2, w, h, 0, 0, c.width, c.height); return c;
}
function zoomer(track, caps, v) {
  const lens = caps.zoom?.max > 1, max = lens ? Math.min(8, caps.zoom.max) : 4, min = lens ? Math.max(1, caps.zoom.min) : 1, box = $('.zoom'), pic = $('.pic'), at = new Map(); let z = 1, from, busy = false, want; digital = 1;
  const step = () => { const d = z - digital; digital = Math.abs(d) < .004 ? z : digital + d * (CALM ? 1 : .22); v.style.transform = `scale(${digital})`; if (digital !== z) glide = requestAnimationFrame(step); };
  box.innerHTML = [1, 2, 4].filter(x => x <= max).map(x => `<button type="button" data-z="${x}"></button>`).join('');
  const push = async () => { if (busy) return; busy = true; while (want) { const x = want; want = 0; try { await track.applyConstraints({ advanced: [{ zoom: x }] }); } catch { } } busy = false; };
  const to = x => {
    z = Math.min(max, Math.max(min, x)); if (lens) { want = z; push(); } else { cancelAnimationFrame(glide); step(); }
    const b = $$('button', box), on = b.findLast(e => z >= e.dataset.z - .05) || b[0]; b.forEach(e => { e.setAttribute('aria-pressed', e === on); e.textContent = `${e === on ? dec(Math.round(z * 10) / 10) : e.dataset.z}×`; e.setAttribute('aria-label', tt`Приблизить в ${e.dataset.z}`); });
  };
  box.onclick = e => { const b = e.target.closest('button'); if (b) to(+b.dataset.z); };
  const gap = () => { const [a, b] = [...at.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
  pic.onpointerdown = e => { at.set(e.pointerId, [e.clientX, e.clientY]); if (at.size === 2) from = [gap(), z]; };
  pic.onpointermove = e => { if (!at.has(e.pointerId)) return; at.set(e.pointerId, [e.clientX, e.clientY]); if (at.size === 2 && from) to(from[1] * gap() / from[0]); };
  pic.onpointerup = pic.onpointercancel = pic.onpointerleave = e => { at.delete(e.pointerId); from = null; };
  to(1);
}
// Касание наводит резкость там, где телефон это умеет
function focus(track, caps, v) {
  if (!caps.pointsOfInterest && !caps.focusMode?.includes('single-shot')) return; const view = $('.view'); let down;
  view.addEventListener('pointerdown', e => { down = e.target.closest('button') || !e.isPrimary ? null : [e.clientX, e.clientY]; });
  view.addEventListener('pointerup', async e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 10) return; const r = view.getBoundingClientRect(), k = Math.max(r.width / v.videoWidth, r.height / v.videoHeight) * digital, x = e.clientX - r.left, y = e.clientY - r.top, ring = document.createElement('i'); ring.className = 'ring'; ring.style.left = x + 'px'; ring.style.top = y + 'px'; $('.ring')?.remove(); view.append(ring); setTimeout(() => ring.remove(), 1100);
    const p = { x: .5 + (x - r.width / 2) / k / v.videoWidth, y: .5 + (y - r.height / 2) / k / v.videoHeight }; try { await track.applyConstraints({ advanced: [{ ...(caps.pointsOfInterest ? { pointsOfInterest: [p] } : {}), ...(caps.focusMode?.includes('single-shot') ? { focusMode: 'single-shot' } : {}) }] }); } catch { }
  });
}
function torch(track) {
  const b = $('#torch'); b.hidden = false;
  b.onclick = async () => { const on = b.getAttribute('aria-pressed') !== 'true'; try { await track.applyConstraints({ advanced: [{ torch: on }] }); b.setAttribute('aria-pressed', on); } catch { say(tt`Фонарик не включился`); } };
}
// Подсказка, если в кадре слишком темно
function light(v, me) {
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = 16; let dark = false;
  watch = setInterval(() => {
    if (me !== turn || !v.videoWidth) return; g.drawImage(v, 0, 0, 16, 16); const d = g.getImageData(0, 0, 16, 16).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11;
    const now = s / 256 < (dark ? 42 : 32); if (now !== dark) { dark = now; dark ? hint($('#torch').hidden ? tt`Темно, могу не узнать место` : tt`Темно, включите фонарик`) : hint(HINT, 2500); }
  }, 800);
}
document.addEventListener('visibilitychange', () => { if ($('#cam')?.dataset.s !== 'live') return; if (document.hidden) { turn++; stopCam(); } else camera(); });

file.onchange = async () => {
  const f = file.files[0]; file.value = ''; if (!f) return; stopCam(); const me = ++turn, at = await gps(f);
  try { const b = await createImageBitmap(f, { imageOrientation: 'from-image' }); if (me === turn) look(toCanvas(b, 1024), at, true); } catch { if (me !== turn) return; say(tt`Этот файл не открылся. Попробуйте JPG или PNG`, 4000); $('#cam')?.dataset.s === 'live' ? camera() : $('#cam') || start(); }
};

/* Снимок замирает на месте, а кнопка превращается в Сапара: лучи показывают загрузку */
async function look(canvas, at, own, acc) {
  const me = ++turn; last = { canvas, own }; if (own || !$('#cam')) stage('think'); const cam = $('#cam'); cam.dataset.s = 'think'; $('.sheet')?.remove(); canvas.className = own ? 'own' : 'snapped'; $('.pic').style.transform = ''; $('.pic').replaceChildren(canvas); hint(tt`Смотрю на снимок`);
  const snap = $('#snap'); snap.disabled = true; $('#off').focus({ preventScroll: true });
  try {
    const rays = $$('#snap svg>g:first-child path');
    const g = await whatIs(canvas, at, acc, v => { if (me !== turn) return; if (v >= 1) set('model', true); snap.classList.toggle('part', v < 1); rays.forEach((r, i) => { r.style.opacity = i < v * rays.length ? 1 : .25; }); hint(v < 1 ? tt`Загружаю модель, ${Math.round(v * 100)}%` : v > 1 ? tt`Сравниваю с местами гида` : tt`Смотрю на снимок`); });
    if (me !== turn) return; snap.classList.remove('part');
    g.id ? done(canvas, g.id, g.how === 'look' ? tt`Похоже, это` : own ? tt`По координатам в снимке это` : tt`Вы сейчас здесь`, g.list, own) : lost(g.list, g.how === 'far' ? tt`Снимок сделан далеко от мест гида.` : '', own, !at);
  } catch (e) { console.error('Распознавание:', e); if (me === turn) lost([], tt`Модель не загрузилась. Проверьте интернет и попробуйте ещё раз.`, own, !at); }
}
// Снимок уходит в чат к Акылу. Это та же память устройства, в сеть он не отправляется
function toAkyl(id, list) { set('ask', { img: small(last.canvas), id, list }); location.href = 'ask.html#photo'; }
async function here(b) {
  const { canvas, own } = last, me = turn; b.disabled = true; b.textContent = tt`Ищу вас на карте`;
  try { const c = await where(); if (me === turn) look(canvas, [c.longitude, c.latitude], own, c.accuracy); } catch { if (me === turn) { b.remove(); say(tt`Не вижу, где вы. Разрешите геолокацию в настройках браузера`, 4000); } }
}
function sheet(html, own) {
  const cam = $('#cam'), s = document.createElement('div'), can = navigator.mediaDevices?.getUserMedia; hint(''); cam.dataset.s = 'done'; s.className = 'sheet';
  s.innerHTML = `<button type="button" class="grip" aria-label="${tt`Показать снимок целиком`}"></button>${html}<div class="btns more">${can ? `<button type="button" class="btn" data-again>${icon('cam', 22)}${own ? tt`Снять самому` : tt`Снять ещё`}</button>` : ''}<button type="button" class="btn" data-file>${icon('img', 22)}${tt`Из галереи`}</button></div>`;
  cam.append(s); suns(s); slide(cam, s); $('h1', s).focus({ preventScroll: true });
}
// Панель тянется пальцем. Касание снимка прячет её и показывает фото целиком
function slide(cam, s) {
  const pic = $('.pic'), grip = $('.grip', s), side = matchMedia('(min-width:860px),(orientation:landscape) and (max-height:520px)'); let low = false, y = 0, from;
  const put = (v, soft = true) => { y = v; const t = soft ? '' : 'none'; s.style.transition = pic.style.transition = t; if (side.matches) { s.style.transform = pic.style.transform = ''; return; } const over = innerHeight - $('.view').getBoundingClientRect().bottom, up = Math.max(0, s.offsetHeight - v - over) / 2; s.style.transform = v ? `translateY(${v}px)` : ''; pic.style.transform = `translateY(${-up}px)`; };
  const peek = () => Math.max(0, s.offsetHeight - $('.who', s).offsetTop - $('.who', s).offsetHeight - 24), to = v => { low = v && !side.matches; s.scrollTop = 0; s.classList.toggle('low', low); [...s.children].forEach(e => { if (!e.matches('.grip,.who')) e.inert = low; }); grip.setAttribute('aria-label', low ? tt`Показать ответ` : tt`Показать снимок целиком`); put(low ? peek() : 0); };
  const start = e => { if (side.matches || s.scrollTop > 0 && !low || e.target.closest('a')) return; from = { at: e.clientY, y, t: e.timeStamp, id: e.pointerId, moved: false }; };
  const zone = e => e.target.closest('.grip,.who') || low;
  s.addEventListener('pointerdown', e => { if (zone(e)) { start(e); if (from) s.setPointerCapture(e.pointerId); } });
  s.addEventListener('pointermove', e => { if (!from || e.pointerId !== from.id) return; const d = e.clientY - from.at; if (Math.abs(d) > 6) from.moved = true; if (from.moved) put(Math.min(peek(), Math.max(0, from.y + d)), false); });
  const end = e => { if (!from || e.pointerId !== from.id) return; const f = from, d = e.clientY - f.at, v = d / Math.max(1, e.timeStamp - f.t); from = null; if (f.moved) to(Math.abs(v) > .4 ? v > 0 : y > peek() / 2); else if (e.type === 'pointerup') to(!low); };
  s.addEventListener('pointerup', end); s.addEventListener('pointercancel', end); grip.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); to(!low); } };
  pic.onpointerdown = pic.onpointermove = pic.onpointerup = pic.onpointercancel = pic.onpointerleave = null; pic.onclick = () => to(!low); new ResizeObserver(() => { if (!from) to(low); }).observe(s);
}
function done(canvas, id, lead, rest, own) {
  const p = byId(id); keep(canvas, id);
  sheet(`<div class="who"><i class="sun-m" data-sun="happy"></i><div><p class="mut">${lead}</p><h1 tabindex="-1">${p.name}</h1></div></div><p class="tell">${GUIDE[id].story[0]}</p><div class="btns"><a class="btn pri" href="place.html#${id}">${tt`Открыть место`}</a><button type="button" class="btn" id="akyl">${tt`Спросить Акыла`}</button></div>${rest.length ? `<h2>${tt`Не то? Посмотрите похожие`}</h2>${rest.map(x => row(byId(x))).join('')}` : ''}`, own);
  $('#akyl').onclick = () => toAkyl(id, rest);
}
function lost(ids, why, own, ask) {
  sheet(`<div class="who"><i class="sun-m" data-sun="${ids.length ? 'idle' : 'sorry'}"></i><div><h1 tabindex="-1">${why ? tt`Не получилось` : ids.length ? tt`Может быть, это` : tt`Не узнал это место`}</h1></div></div>${ids.length ? ids.map(x => row(byId(x))).join('') : `<p class="tell">${why || tt`Здание или озеро снимите целиком, при дневном свете. Или расскажите Акылу, где вы, и он подскажет.`}</p>`}<div class="btns more">${!own && ask ? `<button type="button" class="btn pri" id="here">${icon('loc', 22)}${tt`Уточнить по моему месту`}</button>` : ''}<button type="button" class="btn" id="akyl">${tt`Спросить Акыла`}</button></div>`, own);
  $('#akyl').onclick = () => toAkyl(null, ids); if ($('#here')) $('#here').onclick = e => here(e.currentTarget);
}
addEventListener('pagehide', stopCam); start();
// Если камера уже разрешена, вкладка «Фото» открывает её сразу, как в Google Объективе
if (navigator.mediaDevices?.getUserMedia && !history.state?.cam && performance.getEntriesByType('navigation')[0]?.type === 'navigate') navigator.permissions?.query({ name: 'camera' }).then(p => { if (p.state === 'granted' && turn === 1 && !document.hidden) camera(); }).catch(() => { });

// Поездка одной картинкой: фото, карта с дорогой, план по дням и цена. Рисуется прямо в телефоне, никуда не отправляется
import { tt } from './i18n.js';
import { byId, nameOf, title, days, kms, pack, HOME, START } from './trip.js';
import { CITIES, road } from './roads.js';
import './lines.js';
import { schedule, cost } from './cost.js';
import { GUIDE, TRIPS } from './guide.js';
import { LAKE } from './lake-map.js';
import { icon, say, suns } from './ui.js';
import { src, pic, winterPic } from './winter.js';
import { photos } from './fresh.js';

const W = 1080, M = 56, HEAD = '800 PXpx Onest,Arial', TEXT = '500 PXpx "Golos Text",Arial', BOLD = '700 PXpx "Golos Text",Arial', INK = '#0D2049', BLUE = '#2447B2', MUT = '#51618A', ROAD = '#C2304C', APR = '#F6C5A4';
const img = src => new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = no; i.src = src; });
const SITE = /^(localhost|127\.|\[::1\])/.test(location.hostname) ? 'https://konurux.github.io/sapar/' : new URL('.', location.href).href;
const city = Object.keys(CITIES).find(k => CITIES[k] === START);
// Ссылка открывает ту же поездку. Своё место в неё не пишем, только город, если выбран он
export const link = ids => `${SITE}route.html#${pack(ids, false)}${city ? ',by-' + city : ''}`;
export const words = ids => { const s = schedule(ids); return `${title(ids)}: ${days(s.days)}, ${kms(s.km)} км, ${tt`около ${cost(ids).about} сом с человека`}\n` + s.list.map(d => `${tt`День ${d.day}`}: ${line(d)}${d.night ? `. ${tt`Ночёвка: ${d.night[0]}`}` : ''}`).join('\n') + `\n${link(ids)}`; };
const line = d => { const t = d.stops.filter(s => s.id !== HOME || s.km > 15 || d.stops.length < 2).map(s => s.id === HOME ? tt`дорога домой` : nameOf(s.id)).join(', ') || tt`остаётесь на месте`; return t[0].toUpperCase() + t.slice(1); };

function wrap(x, text, w, max = 9) { const out = ['']; for (const t of text.split(' ')) { const s = out.at(-1) ? out.at(-1) + ' ' + t : t; if (x.measureText(s).width <= w || !out.at(-1)) out[out.length - 1] = s; else out.push(t); } if (out.length > max) { out.length = max; out[max - 1] += '…'; } return out; }
function cover(x, i, a, b, w, h, fy = .5) { const k = Math.max(w / i.naturalWidth, h / i.naturalHeight), sw = w / k, sh = h / k; x.drawImage(i, (i.naturalWidth - sw) / 2, (i.naturalHeight - sh) * fy, sw, sh, a, b, w, h); }
const box = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };

export async function picture(ids) {
  const s = schedule(ids), c = cost(ids), T = TRIPS.find(t => t.name === title(ids)), hero = T?.img || ids.find(i => !byId(i).city) || ids[0];
  const f = (x, F, px) => { x.font = F.replace('PX', px); };
  await Promise.all(['800 60px Onest', '500 30px "Golos Text"', '700 30px "Golos Text"'].map(q => document.fonts.load(q, 'AЯӨ').catch(() => { })));
  const [photo, sun, ...pins] = await Promise.all([img(`${src(hero)}`), fetch('icon.svg').then(r => r.text()).then(t => img('data:image/svg+xml,' + encodeURIComponent(t.replace('<svg ', '<svg width="300" height="300" ')))), ...ids.map(i => img(`${src(i, 's/')}`).catch(() => null))]);
  const cv = document.createElement('canvas'), x = cv.getContext('2d');
  // Карта: своё место человека на картинку не попадает
  const mine = !city, path = [HOME, ...ids, HOME], legs = path.slice(1).map((id, i) => mine && (id === HOME || path[i] === HOME) ? [] : road(path[i], id).line()), at = ids.map(i => byId(i).at), pts = [...legs.flat(), ...at, ...(mine ? [] : [START.at])];
  const my = y => Math.log(Math.tan(Math.PI / 4 + y * Math.PI / 360)) * 180 / Math.PI, X = pts.map(p => p[0]), Y = pts.map(p => my(p[1])), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y);
  const mw = W - 2 * M, pad = 64, mh = Math.round(Math.min(500, Math.max(300, (mw - 2 * pad) * (y1 - y0) / Math.max(x1 - x0, .001) + 2 * pad))), k = Math.min((mw - 2 * pad) / Math.max(x1 - x0, .005), (mh - 2 * pad) / Math.max(y1 - y0, .005)), on = ([a, b]) => [M + mw / 2 + (a - (x0 + x1) / 2) * k, mh / 2 - (my(b) - (y0 + y1) / 2) * k];
  // Высоту считаем по строкам плана
  f(x, BOLD, 33); const rows = s.list.map(d => ({ d, l: wrap(x, line(d), W - 2 * M - 210) })), rh = r => r.l.length * 42 + (r.d.night ? 38 : 0) + 34, top = 520, mapY = top + 40, planY = mapY + mh + 48, H = planY + rows.reduce((a, r) => a + rh(r), 0) + 150;
  cv.width = W; cv.height = H; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
  // Фото и название
  cover(x, photo, 0, 0, W, top, .55); let g = x.createLinearGradient(0, 0, 0, top); g.addColorStop(0, 'rgba(13,32,73,.55)'); g.addColorStop(.32, 'rgba(13,32,73,.08)'); g.addColorStop(1, 'rgba(13,32,73,.9)'); x.fillStyle = g; x.fillRect(0, 0, W, top);
  x.drawImage(sun, M - 6, 34, 84, 84); x.fillStyle = '#fff'; f(x, HEAD, 44); x.fillText('Сапар', M + 92, 92);
  let px = 74, t; do { f(x, HEAD, px); t = wrap(x, title(ids), W - 2 * M); px -= 4; } while (t.length > 2 && px > 44); t.slice(0, 3).reverse().forEach((q, i) => x.fillText(q, M, top - 128 - i * (px + 10)));
  let cx = M; for (const [q, bg] of [[`${days(s.days)}, ${kms(s.km)} км`, APR], [tt`около ${c.about} сом с человека`, '#fff']]) { f(x, BOLD, 32); const w = x.measureText(q).width + 44; x.fillStyle = bg; box(x, cx, top - 96, w, 62, 14); x.fill(); x.fillStyle = INK; x.fillText(q, cx + 22, top - 54); cx += w + 14; }
  // Карта
  x.save(); x.translate(0, mapY); box(x, M, 0, mw, mh, 28); x.clip(); x.fillStyle = '#E4ECFA'; x.fillRect(M, 0, mw, mh);
  { const LX = 76.02, KX = 386.9, KY = 523, p = new Path2D(LAKE), [a, b] = on([LX, 43]), [a2] = on([LX + 1000 / KX, 43]), [, b2] = on([LX, 43 - 610 / KY]); x.save(); x.translate(a, b); x.scale((a2 - a) / 1000, (b2 - b) / 610); x.fillStyle = '#8DB3F2'; x.fill(p); x.restore(); }
  x.lineJoin = x.lineCap = 'round'; for (const [w, col] of [[15, '#fff'], [8, ROAD]]) { x.lineWidth = w; x.strokeStyle = col; for (const l of legs) { if (l.length < 2) continue; x.beginPath(); l.forEach((p, i) => { const [a, b] = on(p); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.stroke(); } }
  const dot = (a, b, r, col) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.fillStyle = '#fff'; x.fill(); x.beginPath(); x.arc(a, b, r - 5, 0, 7); x.fillStyle = col; x.fill(); }, put = [];
  if (!mine) { const [a, b] = on(START.at); dot(a, b, 15, BLUE); put.push([a, b]); }
  const free = at.map((p, i) => { const q = on(p), ok = pins[i] && put.every(o => Math.hypot(o[0] - q[0], o[1] - q[1]) > 82); if (ok) put.push(q); else dot(...q, 13, ROAD); return ok && q; });
  free.forEach((q, i) => { if (!q) return; const [a, b] = q, r = 40; x.beginPath(); x.arc(a, b, r + 5, 0, 7); x.fillStyle = '#fff'; x.fill(); x.save(); x.beginPath(); x.arc(a, b, r, 0, 7); x.clip(); cover(x, pins[i], a - r, b - r, 2 * r, 2 * r); x.restore(); });
  x.restore();
  // План по дням
  let y = planY; rows.forEach(({ d, l }, i) => {
    const h = rh({ d, l }); x.fillStyle = BLUE; f(x, HEAD, 34); x.fillText(tt`День ${d.day}`, M, y + 32); x.fillStyle = INK; f(x, BOLD, 33); l.forEach((q, j) => x.fillText(q, M + 210, y + 32 + j * 42));
    if (d.night) { x.fillStyle = MUT; f(x, TEXT, 28); x.fillText(tt`Ночёвка: ${d.night[0]}`, M + 210, y + 32 + l.length * 42 - 2); }
    if (i < rows.length - 1) { x.fillStyle = '#DCE5F5'; x.fillRect(M, y + h - 20, mw, 2); } y += h;
  });
  x.fillStyle = BLUE; x.fillRect(0, H - 118, W, 118); x.fillStyle = '#fff'; f(x, BOLD, 34); x.fillText(SITE.replace(/^https?:\/\/|\/$/g, ''), M, H - 66); x.fillStyle = '#C9D7F8'; f(x, TEXT, 20); x.fillText(pic(hero)[0] === 'u' ? tt`Фото: ${photos(hero).up[pic(hero)].by || tt`Сапар`}. Дороги: © OpenStreetMap` : winterPic(hero) ? tt`Фото: ${winterPic(hero).by}, Flickr. Дороги: © OpenStreetMap` : GUIDE[hero].drawn ? tt`Рисунок: Сапар. Дороги: © OpenStreetMap` : GUIDE[hero].site ? tt`Фото: ${GUIDE[hero].by}. Дороги: © OpenStreetMap` : tt`Фото: ${GUIDE[hero].by}, Wikimedia Commons. Дороги: © OpenStreetMap`, M, H - 28, W - 2 * M);
  return new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('нет картинки')), 'image/jpeg', .9));
}

let d;
export async function send(ids) {
  if (!d) { d = document.createElement('dialog'); d.id = 'send'; d.className = 'sheet'; d.setAttribute('aria-labelledby', 'sendh'); document.body.append(d); d.onclick = e => { if (e.target === d) d.close(); }; }
  d.innerHTML = `<h2 id="sendh">${tt`Отправить поездку`}</h2><div class="shot"><i class="sun-m" data-sun="think"></i></div><div class="btns"></div><form method="dialog"><button class="btn">${tt`Закрыть`}</button></form>`; suns(); d.showModal();
  const text = words(ids), wa = `https://wa.me/?text=${encodeURIComponent(text)}`; let b, u;
  try { b = await picture(ids); } catch (e) { console.error(e); }
  if (!d.open) return; const f = b && new File([b], 'sapar.jpg', { type: 'image/jpeg' }), can = f && matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] });
  if (b) { u = URL.createObjectURL(b); d.querySelector('.shot').innerHTML = `<img src="${u}" alt="${tt`Картинка поездки: ${title(ids)}`}">`; } else d.querySelector('.shot').innerHTML = `<p class="mut">${tt`Картинка не получилась, но ссылку отправить можно.`}</p>`;
  d.querySelector('.btns').innerHTML = (can ? `<button type="button" class="btn pri" data-s="pic">${icon('share', 22)}${tt`Отправить картинку`}</button>` : b ? `<a class="btn pri" download="sapar.jpg" href="${u}">${icon('save', 22)}${tt`Сохранить картинку`}</a>` : '') + `<a class="btn" target="_blank" rel="noopener" href="${wa}">${tt`Текст в WhatsApp`}</a><button type="button" class="btn" data-s="link">${tt`Скопировать ссылку`}</button>`;
  d.querySelector('.btns').onclick = async e => {
    const k = e.target.closest('[data-s]')?.dataset.s;
    if (k === 'pic') { try { await navigator.share({ files: [f], text }); } catch (er) { if (er.name !== 'AbortError') say(tt`Не получилось отправить. Попробуйте «Текст в WhatsApp»`); } }
    if (k === 'link') { try { await navigator.clipboard.writeText(link(ids)); say(tt`Ссылка скопирована`); d.close(); } catch { say(tt`Не получилось скопировать`); } }
  };
  d.onclose = () => { if (u) URL.revokeObjectURL(u); };
}

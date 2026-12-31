// Акыл: солнце-помощник с именем на бирке. Живёт на каждой странице, в навигаторе и камере прячется, чтобы не мешать.
import { tt } from './i18n.js';
const mem = { get: k => { try { return localStorage.getItem('sapar.' + k) || ''; } catch { return '1'; } }, set: (k, v) => { try { localStorage.setItem('sapar.' + k, v); } catch { } } };
const page = (location.pathname.match(/(\w+)\.html/) || [, 'index'])[1], calm = matchMedia('(prefers-reduced-motion:reduce)').matches, bar = document.querySelector('.akyl');
const a = document.createElement('a'); a.id = 'nur'; a.setAttribute('aria-label', tt`Спросить Акыла`); a.innerHTML = `<i>${SAPAR.idle}</i><b>${tt`Акыл`}</b>`;
// На странице места вопрос сразу про это место
const aim = () => { const id = page === 'place' && location.hash.slice(1); a.href = 'ask.html' + (id ? '#' + id : ''); };
aim(); addEventListener('hashchange', aim); document.body.append(a);

// Листают вниз, Акыл выглядывает из-за края; чуть вверх, выходит целиком
let was = scrollY; addEventListener('scroll', () => { const y = Math.max(0, scrollY), d = y - was; if (Math.abs(d) < 8) return; was = y; const off = d > 0 && y > 40; a.classList.toggle('away', off); if (off) hush(); }, { passive: true });
// На главной есть большая строка Акыла: пока её видно, второе солнце не нужно
if (bar) new IntersectionObserver(([e]) => a.classList.toggle('off', e.isIntersecting), { rootMargin: '0px 0px -76px' }).observe(bar);

// Своя реплика на каждой странице, по одному разу. Кто уже зашёл в чат, знает Акыла, и реплики больше не нужны
const LINE = { places: tt`Не знаете, что выбрать? Спросите меня`, place: tt`Спросите меня про это место`, map: tt`Подскажу, куда поехать`, route: tt`Помогу с дорогой и ценами`, photo: tt`Расскажу про любое место`, tools: tt`Спросите меня о чём угодно в поездке` };
let hi; const hush = () => { hi?.remove(); hi = null; };
const told = mem.get('hi').split(',');
if (LINE[page] && !mem.get('akyl') && !told.includes(page)) setTimeout(() => {
  if (a.classList.contains('away') || getComputedStyle(a).visibility === 'hidden') return;
  hi = document.createElement('a'); hi.id = 'nurhi'; hi.href = a.href; hi.textContent = LINE[page]; a.after(hi); hop(); mem.set('hi', [...told, page].filter(Boolean).join(',')); setTimeout(hush, 8000);
}, 2200);

// Время от времени Акыл подпрыгивает и крутит лучами: пару раз за страницу, чтобы не отвлекать и не греть телефон
const hop = () => { if (calm || document.hidden) return; for (const e of [a, bar]) { if (!e) continue; e.classList.remove('jump'); void e.offsetWidth; e.classList.add('jump'); } };
[1200, 12000, 30000].slice(0, mem.get('akyl') ? 1 : 3).forEach(t => setTimeout(hop, t));

// Запас сайта на устройстве готовим, когда страница уже загрузилась
if ('serviceWorker' in navigator) { const go = () => setTimeout(() => navigator.serviceWorker.register('sw.js').catch(() => { }), 3000); document.readyState === 'complete' ? go() : addEventListener('load', go); }

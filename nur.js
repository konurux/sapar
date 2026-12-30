// Нур: солнце-помощник без кружка на каждой странице. В навигаторе и камере прячется, чтобы не мешать.
import { tt } from './i18n.js';
const a = document.createElement('a'), seen = () => { try { return localStorage.getItem('sapar.nur'); } catch { return 1; } }, met = () => { try { localStorage.setItem('sapar.nur', 1); } catch { } document.getElementById('nurhi')?.remove(); };
a.id = 'nur'; a.setAttribute('aria-label', tt`Спросить Нура`); a.innerHTML = SAPAR.idle;
// На странице места вопрос сразу про это место
const aim = () => { const id = /place\.html/.test(location.pathname) && location.hash.slice(1); a.href = 'ask.html' + (id ? '#' + id : ''); };
aim(); addEventListener('hashchange', aim); a.addEventListener('click', met); document.body.append(a);
// Листают вниз, Нур уходит с дороги; чуть вверх, возвращается
let was = scrollY; addEventListener('scroll', () => { const y = Math.max(0, scrollY), d = y - was; if (Math.abs(d) < 8) return; was = y; const off = d > 0 && y > 40; a.classList.toggle('away', off); if (off) document.getElementById('nurhi')?.remove(); }, { passive: true });
// Знакомство один раз, на главной
if (document.getElementById('first') && !seen()) setTimeout(() => {
  if (a.classList.contains('away')) return; const b = document.createElement('button'); b.type = 'button'; b.id = 'nurhi'; b.textContent = tt`Я Нур. Спросите меня о дороге, погоде или месте`; b.onclick = met; a.after(b); setTimeout(met, 9000);
}, 4200);
// Запас сайта на устройстве готовим, когда страница уже загрузилась
if ('serviceWorker' in navigator) { const go = () => setTimeout(() => navigator.serviceWorker.register('sw.js').catch(() => { }), 3000); document.readyState === 'complete' ? go() : addEventListener('load', go); }

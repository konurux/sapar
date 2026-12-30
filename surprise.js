// Сюрпризы Бишкека: короткая игра про само место. Открывается только тому, кто стоит рядом
import { tt } from './i18n.js';
import { $, icon, say, suns, CALM } from './ui.js';
import { byId, kms } from './trip.js';
import { get, set } from './store.js';
import { where, between, onSpot } from './stamps.js';

export const CITY_GAMES = { manas: tt`Высота на глаз`, bazaar: tt`Список покупок`, philharmonic: tt`Конь Манаса`, oak: tt`Правда или выдумка`, victory: tt`Присмотритесь` };
const QUIET = 'victory'; // место памяти: без звёзд, соревнования и вибрации
export const surprised = id => get('sur', {})[id] || 0;
// Человек пришёл позже: сначала проверяем, что он правда на месте
export async function check(id) {
  try { const c = await where({ maximumAge: 0 }), at = [c.longitude, c.latitude]; if (c.accuracy > 1000) say(tt`Сигнал слишком неточный. Выйдите под открытое небо и попробуйте ещё раз`, 5000); else if (!onSpot(id, at)) say(tt`Сюрприз открывается только на месте. До него ${kms(between(at, byId(id).at))} км по прямой`, 5000); else await surprise(id); }
  catch (e) { say(e.code === 1 ? tt`Нужна геолокация. Разрешите её в настройках браузера` : tt`Нет сигнала. Выйдите под открытое небо и попробуйте ещё раз`, 5000); }
}
export async function surprise(id) {
  const { city, stars } = await import('./play.js'), G = city[id], quiet = id === QUIET, d = document.createElement('dialog'); let stop = null; d.id = 'play'; document.body.append(d);
  const sheet = (html, cls = '') => { stop?.(); stop = null; d.className = cls; d.innerHTML = `<button type="button" class="ib shut" data-shut aria-label="${tt`Закрыть`}">${icon('x')}</button>${html}`; suns(d); if (!d.open) d.showModal(); d.scrollTop = 0; };
  d.onclick = e => { if (e.target.closest('[data-shut]')) d.close(); }; const over = new Promise(ok => { d.onclose = () => { stop?.(); d.remove(); dispatchEvent(new Event('sur')); ok(); }; });
  const run = () => { sheet(`<div class="gm"><h2 tabindex="-1" autofocus>${CITY_GAMES[id]}</h2><p class="how">${G.how}</p><div id="field"></div><p id="note" role="status"></p></div>`, 'playing'); stop = G.start($('#field', d), { note: t => { $('#note', d).textContent = t; }, buzz: ok => quiet || navigator.vibrate?.(ok ? 12 : [30, 40, 30]), end: finish }); };
  function finish(n, line) {
    const best = surprised(id); if (n > best) set('sur', { ...get('sur', {}), [id]: n });
    sheet(quiet ? `<div class="st"><h2 tabindex="-1" autofocus>${tt`Спасибо, что пришли`}</h2><p>${tt`Под сводом женщина у очага ждёт мужа с войны. Рядом горит Вечный огонь.`}</p><button type="button" class="btn pri" data-shut>${tt`Закрыть`}</button></div>`
      : `<div class="st"><i class="sun-m ${CALM ? '' : 'drop'}" data-sun="happy"></i>${stars(n)}<h2 tabindex="-1" autofocus>${n === 3 ? tt`Отлично!` : tt`Готово!`}</h2><p>${line}</p><button type="button" class="btn pri" data-shut>${tt`Закрыть`}</button>${n < 3 ? `<button type="button" class="btn" id="again">${tt`Сыграть ещё раз`}</button>` : ''}</div>`);
    if ($('#again', d)) $('#again', d).onclick = run;
  }
  run(); return over;
}

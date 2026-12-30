// Путь сам начинается от человека. Город, выбранный вручную, не трогаем.
import { tt } from './i18n.js';
import { PLACES } from './places.js';
import { START, CITIES, setStart, measure } from './roads.js';
import { where, between } from './stamps.js';
import { get } from './store.js';

const KEY = 'sapar.auto', PAUSE = 3e5, mem = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch { return {}; } }, note = why => { try { sessionStorage.setItem(KEY, JSON.stringify({ t: Date.now(), why })); } catch { } last = { t: Date.now(), why }; };
let last = mem(), going;
const rested = () => !last.t || Date.now() - last.t > PAUSE, byHand = () => !!CITIES[get('start', null)];
// Место ещё не знаем: сначала спросить, потом считать
export const unknown = () => !START.t && !byHand() && rested();
// Место знаем, но человек мог уехать: проверить потихоньку
export const stale = () => !!START.t && rested();
export const ASK = tt`Определяю, откуда вы едете. Если браузер спросит, разрешите геолокацию. Координаты с точностью около 100 метров уйдут сервису дорог OSRM.`;
// Почему считаем не от человека
export const reason = () => START.t || byHand() ? '' : { closed: tt`Считаю от Бишкека: геолокация закрыта. Разрешите её в настройках браузера или выберите старт сами.`, far: tt`Считаю от Бишкека: вы далеко от мест гида.`, lost: tt`Считаю от Бишкека: не удалось вас найти.`, skip: tt`Считаю от Бишкека.` }[last.why] || '';
export const skip = () => note('skip');
// 'new': старт сменился, страницу надо открыть заново
export const locate = force => going ||= (async () => {
  if (force) note('');
  const late = new Promise((_, no) => setTimeout(() => no(new Error('долго')), 25000)); let c;
  try { c = await Promise.race([where({ enableHighAccuracy: false, maximumAge: 60000 }), late]); } catch (e) { note(e.code === 1 ? 'closed' : 'lost'); return 'no'; }
  const at = [c.longitude, c.latitude]; if (last.why === 'skip' && !rested()) return 'no'; // нажали «Ехать из Бишкека», пока искали
  if (START.t && !START.approx && between(at, START.at) < 2) { note(''); return 'same'; }
  const s = await measure(at, PLACES); if (last.why === 'skip' && !rested()) return 'no';
  if (s.far) { note('far'); return 'no'; } if (START.t && s.approx) { note(''); return 'same'; } // без сети точный старт не портим
  if (!setStart(s)) { note('lost'); return 'no'; } note(''); return 'new';
})().finally(() => { going = null; });

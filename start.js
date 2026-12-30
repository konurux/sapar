// Окно «Откуда едете»: моё место, город или точка на карте
import { tt } from './i18n.js';
import { PLACES } from './places.js';
import { START, CITIES, setStart, measure } from './roads.js';
import { $, icon, say } from './ui.js';
import { where } from './stamps.js';
let box;
export function openStart() {
  if (!box) { box = document.createElement('dialog'); box.id = 'start'; box.className = 'sheet'; box.setAttribute('aria-labelledby', 'sth'); document.body.append(box); box.onclick = e => { if (e.target === box) box.close(); }; }
  const on = START.t ? 'me' : Object.keys(CITIES).find(k => CITIES[k] === START);
  box.innerHTML = `<h2 id="sth">${tt`Откуда едете?`}</h2><button type="button" class="btn pri" id="here">${icon('loc', 22)}<span>${on === 'me' ? tt`Обновить моё место` : tt`Моё местоположение`}</span></button>
  <p class="mut small" id="stm" role="status">${on === 'me' ? tt`Сейчас считаю от вас${START.approx ? tt`, примерно: сервис дорог не ответил` : ''}.` : tt`Посчитаю дорогу от вас до каждого места. Для этого координаты с точностью около 100 метров уйдут сервису дорог OSRM.`}</p>
  <div class="btns">${Object.entries(CITIES).map(([k, c]) => `<button type="button" class="btn" data-city="${k}" aria-pressed="${k === on}">${c.name}</button>`).join('')}</div>
  <form method="dialog"><button class="btn" style="width:100%">${tt`Закрыть`}</button></form>`;
  $('#here', box).onclick = here; box.querySelectorAll('[data-city]').forEach(b => b.onclick = () => { setStart(b.dataset.city); location.reload(); }); box.showModal();
}
async function here() {
  const b = $('#here', box), m = $('#stm', box), t = b.lastElementChild; b.disabled = true; t.textContent = tt`Ищу вас`; let c;
  try { c = await where(); } catch (e) { b.disabled = false; t.textContent = tt`Попробовать ещё раз`; m.textContent = e.code === 1 ? tt`Геолокация закрыта. Разрешите её в настройках браузера или выберите город.` : tt`Не удалось поймать сигнал. Выйдите под открытое небо или выберите город.`; return; }
  t.textContent = tt`Считаю дороги`; const s = await measure([c.longitude, c.latitude], PLACES);
  if (s.far) { b.disabled = false; t.textContent = tt`Проверить ещё раз`; m.textContent = tt`До ближайшего места гида больше ${Math.floor(s.far / 100) * 100} км. Выберите город, куда прилетите.`; return; }
  if (!setStart(s)) { b.disabled = false; t.textContent = tt`Попробовать ещё раз`; m.textContent = tt`Браузер не даёт сохранить место. Проверьте, не включён ли частный режим.`; return; } location.reload();
}
document.addEventListener('click', e => { if (e.target.closest('[data-start]')) { e.preventDefault(); openStart(); } });
// «Вы здесь»: заметная точка с подписью. Точку можно подвинуть, когда место уточнилось
export function hereDot(gl, map, at, name = tt`Вы здесь`) { const e = document.createElement('div'); e.className = 'here'; e.innerHTML = `<i></i><b>${name}</b>`; e.style.zIndex = 70; return new gl.Marker({ element: e, opacityWhenCovered: '1' }).setLngLat(at).addTo(map); }
// Точка старта на карте, если едем не из Бишкека
export function startDot(gl, map) { if (START === CITIES.bishkek) return; if (START.t) return hereDot(gl, map, START.at); const e = document.createElement('div'); e.className = 'from'; e.title = START.name; return new gl.Marker({ element: e }).setLngLat(START.at).addTo(map); }

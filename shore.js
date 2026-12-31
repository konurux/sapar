// Погода по берегам Иссык-Куля: где в этот день теплее, суше и тише. Считаем по прогнозу с 9 до 20 часов
import { tt, weekday } from './i18n.js';
import { GUIDE } from './guide.js';
import { PLACES } from './places.js';
import { weather, deg } from './weather.js';

const SIDES = [['cholpon', tt`Север`, tt`На севере, в Чолпон-Ате,`], ['karakol', tt`Восток`, tt`На востоке, в Караколе,`], ['kajisay', tt`Юг`, tt`На юге, в Каджи-Сае,`], ['balykchy', tt`Запад`, tt`На западе, в Балыкчы,`]];
const zone = { timeZone: 'Asia/Bishkek' }, key = d => d.toLocaleDateString('en-CA', zone), WET = .5, STORM = 10; // мм за день, м/с
// После 17 часов день уже прошёл: начинаем с завтра
export const dayList = (now = new Date()) => { const h = +now.toLocaleString('en-GB', { ...zone, hour: '2-digit' }), from = h >= 17 ? 1 : 0; return [0, 1, 2].map(i => { const n = from + i, d = new Date(+now + n * 864e5); return { key: key(d), n, name: n ? n === 1 ? tt`Завтра` : weekday(d) : tt`Сегодня` }; }); };
export const shores = () => Promise.all(SIDES.map(async ([id, side, at]) => { const p = PLACES.find(x => x.id === id), w = await weather(p.at, GUIDE[id].alt); return { id, side, at, name: p.name, by: w.by }; }));

// Осадки важнее ветра, ветер важнее пары градусов. Жара выше 27° уже не радует
const score = d => Math.min(d.max, 27) - (d.wet >= WET ? 5 + Math.min(d.wet, 5) : 0) - Math.max(0, d.wind - 5) * 1.5;
export function verdict(list, k) {
  const l = list.filter(s => s.by[k]).map(s => ({ ...s, d: s.by[k] })).sort((a, b) => score(b.d) - score(a.d)); if (l.length < 2) return { l, text: '' };
  const [a, ...o] = l, dry = a.d.wet < WET, rain = o.filter(s => s.d.wet >= WET).length, T = s => Math.round(s.d.max), W = s => Math.round(s.d.wind);
  const all = l.every(s => s.d.wet >= WET), good = !all && score(a.d) - score(o[0].d) >= 1, why = [dry && rain === o.length && tt`сухо, на других берегах осадки`, o.every(s => T(a) - T(s) >= 2) && tt`теплее всего, до ${deg(a.d.max)}`, o.every(s => W(s) - W(a) >= 2) && tt`меньше ветра`].filter(Boolean).slice(0, 2);
  const wet = l.filter(s => s.d.wet >= WET), names = x => x.map(s => s.name).join(', '), top = Math.max(...l.map(T));
  const text = all ? tt`Осадки обещают на всех берегах.` : good && why.length ? `${a.at} ${why.join(', ')}.` : wet.length ? tt`Осадки обещают: ${names(wet)}. На остальных берегах сухо.` : top - Math.min(...l.map(T)) >= 4 ? tt`Теплее здесь: ${names(l.filter(s => top - T(s) <= 2))}.` : tt`Большой разницы между берегами нет, выбирайте по душе.`;
  const wind = l.filter(s => s.d.wind >= STORM); return { l, best: good && why.length ? a.id : '', text: text + (wind.length ? ' ' + tt`Сильный ветер: ${wind.map(s => `${s.name}, ${tt`${W(s)} м/с`}`).join('; ')}. На воду в такой день лучше не выходить.` : '') };
}
let at = 0;
export const shoreBox = () => `<div id="shores"><h3>${tt`Погода по берегам`}</h3><div class="seg" role="group" aria-label="${tt`День`}">${dayList().map((d, i) => `<button type="button" value="${i}" aria-pressed="${i === at}">${d.name}</button>`).join('')}</div><p aria-live="polite">${tt`Смотрю прогноз…`}</p><div class="four"></div><small class="mut">${tt`Прогноз: MET Norway`}</small></div>`;
export function fillShores(box) {
  if (!box) return; const days = dayList(), p = box.querySelector('p'), four = box.querySelector('.four');
  const draw = list => {
    const v = verdict(list, days[at].key); p.textContent = v.text;
    four.innerHTML = list.filter(s => s.by[days[at].key]).map(s => { const d = s.by[days[at].key]; return `<a href="place.html#${s.id}"${s.id === v.best ? ' class="best"' : ''}><span>${s.side}</span><strong>${deg(d.max)}</strong><b>${s.name}</b><small>${d.sky}<br>${tt`ветер до ${Math.round(d.wind)} м/с`}</small></a>`; }).join('');
    box.querySelectorAll('.seg button').forEach((b, i) => b.setAttribute('aria-pressed', i === at)); };
  shores().then(list => { draw(list); box.querySelector('.seg').onclick = e => { const b = e.target.closest('button'); if (b) { at = +b.value; draw(list); } }; }).catch(() => { p.textContent = tt`Прогноз не загрузился. Проверьте интернет.`; for (const x of box.querySelectorAll('.seg,.four,small')) x.remove(); });
}
// Для Акыла: день из вопроса, иначе ближайший
export async function shoreSay(tomorrow) {
  const list = await shores(), days = dayList(), d = tomorrow ? days.find(x => x.n === 1) : days[0], v = verdict(list, d.key);
  // Сторону света называем у каждого города, а самый холодный берег отдельно: иначе Акыл додумывает сам
  const l = [...v.l].sort((a, b) => b.d.max - a.d.max), low = l.at(-1), gap = l.length > 1 ? Math.round(l[0].d.max) - Math.round(low.d.max) : 0, cold = gap >= 4 ? { name: low.name, say: tt`Холоднее всего: ${low.name}, ${deg(low.d.max)}.` } : null;
  return { best: v.best, cold, say: [`${d.name}. ${v.text}${cold ? ' ' + cold.say : ''}`, l.map(s => tt`${`${s.side}, ${s.name}`}: ${deg(s.d.max)}, ${s.d.sky}, ветер до ${Math.round(s.d.wind)} м/с`).join('; ') + '.'] };
}

// Новый штамп: во весь экран, на бумагу, с тем, сколько осталось дальше
import { tt } from './i18n.js';
import { byId, plural } from './trip.js';
import { get, set } from './store.js';
import { INK, STAMP, stampSvg, stamps, rank, nextRank, RANK } from './stamps.js';
import { RING, LAKE_ALL, lake, lakeText } from './lake.js';
import { GUIDE } from './guide.js';

const one = (id, n) => new Promise(done => {
  const p = byId(id), nx = nextRank(n), from = RANK.findLast(r => n >= r[0])[0], up = from === n, d = document.createElement('dialog'), l = lake(), text = nx ? tt`До звания «${nx[1]}» ещё ${nx[0] - n} ${plural(nx[0] - n, tt`штамп`, tt`штампа`, tt`штампов`)}` : tt`Вы были везде!`;
  d.className = 'party'; d.setAttribute('aria-labelledby', 'pt');
  d.innerHTML = `<img src="img/${id}.webp" alt="" style="object-position:${GUIDE[id].where}"><form method="dialog"><div class="paper"><i class="burst"></i><i class="sheet"></i>${stampSvg(id, stamps()[id] || { t: Date.now() }, INK.light[STAMP[id][2]])}</div>
  <h2 id="pt">${p.name}</h2><p class="yes">${up ? tt`Новое звание: ${rank(n)}` : tt`Штамп ваш!`}</p>
  <div class="far"><progress max="${nx ? nx[0] : 1}" value="${nx ? n : 1}" aria-hidden="true"></progress><p>${text}</p>${RING.includes(id) ? `<p class="sea-part">${tt`Главный штамп: ${l.n} из ${LAKE_ALL}`}. ${lakeText()}</p>` : ''}</div>
  <button class="btn pri" autofocus>${tt`Дальше`}</button>${RING.includes(id) ? `<a class="diary" href="round.html#play">${tt`Открыть сюрприз станции`}</a>` : `<a class="diary" href="pass.html#stamps">${tt`Открыть дневник`}</a>`}</form>`;
  d.onclose = () => { d.remove(); done(); }; document.body.append(d); d.showModal(); setTimeout(() => navigator.vibrate?.([35, 50, 20]), 620);
});
export async function party(ids) { const n = Object.keys(stamps()).length; for (const [i, id] of ids.entries()) await one(id, n - ids.length + i + 1); }
// За рулём не отвлекаем: штамп из навигатора покажем потом
export const later = id => set('party', [...new Set([...get('party', []), id])]);
export function waiting() { const l = get('party', []).filter(id => stamps()[id] && STAMP[id]); if (!l.length) return; set('party', []); party(l); }

// План по дням: один вид в чате Акыла и на главной
import { tt } from './i18n.js';
import { nameOf, pack, days } from './trip.js';
import { icon } from './ui.js';
import { pic } from './winter.js';
const spot = id => `<a href="place.html#${id}">${nameOf(id)}</a>`;
export const planHtml = (p, top = true) => `<section class="plan">${top ? `<header><h2>${tt`План на ${days(p.list.length)}`}</h2><p>${tt`Примерно ${p.sum} сомов на человека`}</p></header>` : ''}${p.list.map((d, i) => `<details><summary>${d.ids.length ? `<img src="img/s/${pic(d.ids[0])}.webp" alt="">` : `<i>${icon('bed', 24)}</i>`}<span><small>${tt`День ${i + 1}`}</small><b>${d.t || d.ids.map(nameOf).slice(0, 2).join(', ')}${!d.t && d.ids.length > 2 ? ` ${tt`и ещё ${d.ids.length - 2}`}` : ''}</b></span>${icon('dn', 22)}</summary><div>${d.ids.length ? `<p class="spots">${d.ids.map(spot).join(', ')}</p>` : ''}<p>${d.note[0].toUpperCase() + d.note.slice(1)}.</p>${d.go ? `<p>${d.go}</p>` : ''}${d.eat ? `<p>${tt`Поесть`}: ${d.eat}.</p>` : ''}${d.sleep ? `<p>${tt`Ночь`}: ${d.sleep}.</p>` : ''}${d.map ? `<a class="btn" href="route.html#${pack(d.ids, false)}">${icon('map', 20)}${tt`День на карте`}</a>` : ''}</div></details>`).join('')}
  <details class="sums"><summary><i>${icon('money', 24)}</i><span><b>${tt`Из чего цена`}</b></span>${icon('dn', 22)}</summary><dl class="bill">${p.rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v === '?' ? tt`не знаю` : tt`${v} сомов`}</dd></div>`).join('')}</dl></details></section>`;

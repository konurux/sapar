// Страница игры «Вокруг Иссык-Куля»: карта с дорогой, станции, мини-игры
import { tt } from './i18n.js';
import { $, icon, say, suns, share, CALM } from './ui.js';
import { kms } from './trip.js';
import { where, between, putStamp, dateOf } from './stamps.js';
import { hitLake, lake, lakeName, lakeText, LEVELS, LAKE_ALL } from './lake.js';
import { sunTimes, hm } from './sun.js';
import { STOPS, MAX, LEGS, way, win, around, findSvg, lakeMap, grandSvg } from './way.js';
import { games } from './play.js';

const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500l2.300 5.600 5.700-2-2 5.700 5.500 2.200-5.500 2.300 2 5.600-5.700-2L12 23.500l-2.300-3.600-5.700 2 2-5.600L.5 14 6 11.800l-2-5.700 5.700 2z"/></svg>';
const stars = n => `<span class="stars" role="img" aria-label="${tt`Звёзд: ${n} из 3`}">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}">${STAR}</i>`).join('')}</span>`;
const main = $('#round'), box = document.createElement('dialog'); box.id = 'play'; document.body.append(box);
const TOLD = {
  balykchy: [tt`Отсюда начинается круг. «Балыкчы» значит «рыбак», раньше город так и звался: Рыбачье. Когда-то здесь стоял рыболовный флот озера.`, tt`По дороге из Бишкека, в Боомском ущелье, можно свернуть к красным каньонам Конорчек. Идти туда пешком около часа по узкому ущелью. В дождь не ходите: бывает сель.`],
  tamchy: [tt`«Тамчы» значит «капля». Село вытянулось вдоль пляжа, а рядом есть аэропорт «Иссык-Куль».`, tt`Купаться лучше с июня по сентябрь. На июль и август жильё на северном берегу бронируйте заранее.`],
  cholpon: [tt`Главный курортный город северного берега. Над ним раскинулось поле валунов с древними рисунками.`, tt`Спокойнее и дешевле здесь в мае, июне, сентябре и октябре.`],
  semenov: [tt`Дорога уходит от озера вверх, к елям и джайлоо Кырчын. Там ставили юрточный городок Всемирных игр кочевников.`, tt`Соседнее Григорьевское ущелье связано с Семёновским небольшим перевалом. К верхним озёрам нужна машина с полным приводом.`],
  ananyevo: [tt`Село основали в 1871 году и назвали Сазановкой. С 1942 года оно носит имя Николая Ананьева, панфиловца, который здесь родился.`, tt`По пути, в селе Чон-Урюкты, разводят форель. Уточните заранее, открыто ли кафе.`],
  tyup: [tt`Мы на восточном краю озера. Рядом в него впадает река Тюп.`, tt`Отсюда можно свернуть в долину Каркыра. Она у границы с Казахстаном, поэтому возьмите документы.`],
  pristan: [tt`На берегу стоят музей и памятник Николаю Пржевальскому. Путешественник умер в Караколе в 1888 году и просил похоронить его у озера.`, tt`Искупайтесь здесь: в самом Караколе озера нет.`],
  karakol: [tt`Мечеть без гвоздей, деревянный собор и ашлян-фу, холодный острый суп. За ним сюда едут со всей страны.`, tt`Оставьте на Каракол два или три дня. Дорога в Алтын-Арашан тяжёлая: нанимают подготовленную машину или идут пешком.`],
  jetioguz: [tt`Семь красных скал похожи на спины лежащих быков. Рядом стоит «Разбитое сердце».`, tt`От скал можно прогуляться к водопаду Девичьи косы.`],
  barskoon: [tt`По склонам ущелья спускаются водопады. Один из них зовут Чашей Манаса.`, tt`Выше водопадов дорога поднимается к холодным перевалам, по ней ходят грузовики рудника. Возьмите тёплое, даже если у озера жарко.`],
  tamga: [tt`В горах над селом лежат камни Тамга-Таш с тибетскими надписями. Когда их высекли, учёные ещё спорят.`, tt`В Тамге удобно заночевать: рядом и Барскоон, и Сказка.`],
  skazka: [tt`Дождь и ветер вырезали из цветной глины башни, гребни и стены.`, tt`Приезжайте ближе к закату: свет мягче и не так жарко. Вход платный, цену узнайте на месте.`],
  kajisay: [tt`Пляжный посёлок южного берега. Людей здесь меньше, чем на северном.`, tt`Следующую ночь проведите в юрте у воды: лагеря есть в Тосоре и Тоне.`],
  bokonbaevo: [tt`Село названо в честь поэта Жоомарта Боконбаева. Здешние беркутчи охотятся с беркутами.`, tt`Показ с беркутом заказывают заранее, спросите в гостевом доме.`]
};
let whole = false, riding = false, fresh = [];

/* Страница */
function draw() {
  const w = way(), now = STOPS[w.at], done = !now, l = lake(), S = sunTimes([77.0665, 42.6417]);
  main.innerHTML = `<div class="top"><a class="ib" href="pass.html" aria-label="${tt`Назад`}">${icon('back')}</a><h1>${tt`Вокруг Иссык-Куля`}</h1></div>
  <div id="board">${lakeMap(w, true)}<button type="button" id="whole" aria-pressed="${whole}">${whole ? tt`К Нуру` : tt`Весь круг`}</button><small>© OpenStreetMap</small></div>
  <div class="leaf"><section class="nowat">${done ? `<i class="coin">${findSvg('balykchy', 2)}</i><div><small>${tt`Все 14 станций пройдены`}</small><h2>${tt`Круг замкнут!`}</h2><p>${w.stars < MAX ? tt`Переиграйте станции, где не хватает звёзд.` : tt`Все звёзды ваши. Осталось проехать круг по-настоящему.`}</p></div><button type="button" class="btn pri" id="tell">${icon('share', 22)}${tt`Позвать друзей`}</button>`
    : `<i class="coin">${findSvg(now.id, w.gold[now.id] ? 2 : .5)}</i><div><small>${tt`Станция ${now.i + 1} из ${STOPS.length}`}</small><h2>${now.name}</h2><p>${now.game}. ${tt`Звёзд: ${w.stars} из ${MAX}`}</p></div><button type="button" class="btn pri" data-go="${now.id}">${w.at ? tt`Играть` : tt`Начать путь`}</button>`}</section>
  <section class="lake lv-${l.level.key}" id="stamp"><h2>${tt`Главный штамп`}</h2>${grandSvg(fresh)}<p class="lvl"><b>${tt`${l.n} из ${LAKE_ALL}`}</b>${l.n ? lakeText() : tt`Ещё не начат`}</p>
  <ol class="lv">${LEVELS.slice(1).map(v => `<li class="${l.n >= v.n ? 'on' : ''}"><i style="background:linear-gradient(135deg,${v.disc})"></i><b>${v.n}</b><span>${v.name.split(',')[0]}</span></li>`).join('')}</ol>
  <p class="mut">${tt`Сыграйте на станции, и её находка откроется. Приедете туда, и она станет золотой частью штампа.`}</p>
  <ul>${[['dawn', tt`Рассвет у озера`, tt`Сегодня в ${hm(S.rise)}. Отметьтесь за 40 минут до него или не позже чем через 40 минут после`], ['dusk', tt`Закат у озера`, tt`Сегодня в ${hm(S.set)}. Отметьтесь за 40 минут до него или не позже чем через 40 минут после`]].map(([id, n, t]) => `<li><i class="coin">${findSvg(id, l.got[id] ? 2 : 0)}</i><span><b>${n}</b><span>${l.got[id] ? tt`Отмечено ${dateOf(l.got[id])}` : t}</span></span></li>`).join('')}</ul>
  <button type="button" class="btn pri" id="here">${icon('loc', 22)}<span>${tt`Я на месте`}</span></button><a class="btn" href="route.html#balykchy,tamchy,semenov,karakol,jetioguz,barskoon,skazka,bokonbaevo">${icon('route', 22)}${tt`Маршрут вокруг озера`}</a></section>
  ${[...new Set(STOPS.map(s => s.side))].map(side => `<section class="side"><h2>${side}</h2><ol>${STOPS.filter(s => s.side === side).map(s => { const n = w.star[s.id], open = s.i <= w.at, g = w.gold[s.id]; return `<li class="${n ? 'on' : s.i === w.at ? 'now' : ''}"><button type="button" data-go="${s.id}"><i class="coin">${findSvg(s.id, g ? 2 : n ? 1 : open ? .5 : 0)}</i><span><b>${s.name}</b><span>${g ? tt`Золото, ${dateOf(g)}` : n ? s.find : open ? s.game : tt`Откроется после станции «${STOPS[s.i - 1].name}»`}</span></span>${n ? stars(n) : icon(open ? 'fwd' : 'dn', 18)}</button><em>${s.i < 13 ? tt`${s.km} км` : tt`${s.km} км до Балыкчы`}</em></li>`; }).join('')}</ol></section>`).join('')}</div>`;
  suns(); token(); look(); $('#whole').onclick = () => { whole = !whole; $('#whole').textContent = whole ? tt`К Нуру` : tt`Весь круг`; $('#whole').setAttribute('aria-pressed', whole); glide(); };
  $('#here').onclick = here; $('#tell')?.addEventListener('click', () => share(tt`Вокруг Иссык-Куля`));
}
main.addEventListener('click', e => { const b = e.target.closest('[data-go],[data-s]'); if (!b || riding) return; const s = STOPS.find(x => x.id === (b.dataset.go || b.dataset.s)), w = way(); if (s.i > w.at) return say(tt`Сначала пройдите станцию «${STOPS[w.at].name}»`); intro(s); });

/* Карта: камера и Нур */
let view, pos;
const map = () => $('#board .lk'), size = () => { const r = $('#board').getBoundingClientRect(); return r.height / r.width; };
function frame() { const k = size(); if (whole) { const w = Math.max(1000, 576 / k); return [500 - w / 2, 288 - w * k / 2, w]; } const w = Math.min(1000, 470 + Math.max(0, innerWidth - 390) * .9); return [Math.max(0, Math.min(1000 - w, pos[0] - w / 2)), Math.max(-30, Math.min(606 - w * k, pos[1] - w * k * .5)), w]; }
function look(v = frame()) { view = v; map().setAttribute('viewBox', [v[0], v[1], v[2], v[2] * size()].map(x => x.toFixed(1)).join(' ')); map().classList.toggle('far', v[2] > 800); }
function glide() { const a = view, b = frame(), t0 = performance.now(), T = CALM ? 1 : 500, step = t => { const k = Math.min(1, (t - t0) / T), e = 1 - (1 - k) ** 3; look(a.map((x, i) => x + (b[i] - x) * e)); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
function token(mood = 'idle') { const w = way(); pos ||= STOPS[w.at % STOPS.length].spot; map().insertAdjacentHTML('beforeend', `<g id="rider" transform="translate(${pos})"><svg x="-34" y="-72" width="68" height="68">${SAPAR[mood]}</svg><path d="M-8 -6L0 4 8 -6z" fill="#F2A900"/></g>`); }
async function ride(i) { // проехать отрезок после станции i
  riding = true; whole = false; const p = map().querySelector(`[data-leg="${i}"]`), L = p.getTotalLength(), r = $('#rider'), T = CALM ? 1 : Math.min(4200, 1500 + L * 7); r.querySelector('svg').innerHTML = SAPAR.ride; $('#board').scrollIntoView({ block: 'center', behavior: CALM ? 'auto' : 'smooth' });
  p.classList.add('on'); p.style.strokeDasharray = L; const t0 = performance.now(); await new Promise(ok => { const step = t => { if (!p.isConnected) return ok(); const k = Math.min(1, Math.max(0, (t - t0) / T)), e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2, q = p.getPointAtLength(L * e); pos = [q.x, q.y]; r.setAttribute('transform', `translate(${q.x} ${q.y})`); p.style.strokeDashoffset = L * (1 - e); const f = frame(); look(view.map((x, j) => x + (f[j] - x) * .14)); k < 1 ? requestAnimationFrame(step) : ok(); }; requestAnimationFrame(step); });
  riding = false; draw(); $('.nowat').classList.add('in');
}
addEventListener('resize', () => { if (map() && !riding) look(); });

/* Окно станции */
let stop = null;
const shut = () => { stop?.(); stop = null; box.close(); };
box.addEventListener('close', () => { stop?.(); stop = null; }); box.addEventListener('click', e => { if (e.target.closest('[data-shut]')) shut(); });
const sheet = (html, cls = '') => { stop?.(); stop = null; box.className = cls; box.innerHTML = `<button type="button" class="ib shut" data-shut aria-label="${tt`Закрыть`}">${icon('x')}</button>${html}`; suns(box); if (!box.open) box.showModal(); box.scrollTop = 0; };
function intro(s) {
  const w = way(), n = w.star[s.id], g = w.gold[s.id];
  sheet(`<div class="st"><i class="coin big">${findSvg(s.id, g ? 2 : n ? 1 : .5)}</i><small>${tt`Станция ${s.i + 1} из ${STOPS.length}`}</small><h2 tabindex="-1" autofocus>${s.name}</h2>${n ? stars(n) : ''}<p>${TOLD[s.id][0]}</p>${n ? `<p class="tip"><b>${tt`Совет Нура`}</b>${TOLD[s.id][1]}</p>` : ''}<button type="button" class="btn pri" id="run">${n ? tt`Сыграть ещё раз` : tt`Играть`}</button>${s.place ? `<a class="btn" href="place.html#${s.place}">${tt`Открыть место`}</a>` : ''}</div>`);
  $('#run').onclick = () => run(s);
}
function run(s) {
  const G = games[s.id]; sheet(`<div class="gm"><h2 tabindex="-1" autofocus>${s.game}</h2><p class="how">${G.how}</p><div id="field"></div><p id="note" role="status"></p></div>`, 'playing');
  stop = G.start($('#field'), { note: t => { $('#note').textContent = t; }, buzz: ok => navigator.vibrate?.(ok ? 12 : [30, 40, 30]), end: (n, line) => finish(s, n, line) });
}
function finish(s, n, line) {
  if (!n) { sheet(`<div class="st"><i class="sun-m" data-sun="sorry"></i><h2 tabindex="-1" autofocus>${tt`Ещё разок?`}</h2><p>${line}</p><button type="button" class="btn pri" id="run">${tt`Сыграть ещё раз`}</button></div>`); $('#run').onclick = () => run(s); return; }
  const old = win(s.id, n), first = !old, last = s.i === STOPS.length - 1, nx = STOPS[s.i + 1];
  sheet(`<div class="st"><i class="coin big ${first && !CALM ? 'drop' : ''}">${findSvg(s.id, way().gold[s.id] ? 2 : 1)}</i>${stars(n)}<h2 tabindex="-1" autofocus>${first ? s.find : n > old ? tt`Теперь лучше!` : n === 3 ? tt`Снова три звезды` : tt`Лучший результат прежний`}</h2><p>${line}</p>${first ? `<p class="mut">${tt`Находка теперь в вашем куржуне, дорожной сумке кочевника.`}</p>` : ''}<p class="tip"><b>${tt`Совет Нура`}</b>${TOLD[s.id][1]}</p>
  <button type="button" class="btn pri" id="on">${!first ? tt`К карте` : last ? tt`Замкнуть круг, ${s.km} км` : tt`Дальше: ${nx.name}, ${s.km} км`}</button>${n < 3 ? `<button type="button" class="btn" id="run">${tt`Сыграть ещё раз`}</button>` : ''}</div>`);
  let went = false; const go = async () => { if (went) return; went = true; if (first) { pos = s.spot; $('#rider') || draw(); await ride(s.i); if (last) finale(); } else if (!riding) draw(); };
  box.addEventListener('close', () => { if (box.dataset.again) { delete box.dataset.again; return; } go(); }, { once: true });
  $('#on').onclick = shut; const again = $('#run'); if (again) again.onclick = () => { if (first) { box.dataset.again = '1'; replay = go; } run(s); };
}
let replay = null; // станцию прошли и сразу переигрывают: поедем дальше, когда окно закроют
box.addEventListener('close', () => { const f = replay; replay = null; f?.(); });
function finale() {
  const w = way(); sheet(`<div class="st"><div class="kur ${CALM ? '' : 'pour'}">${STOPS.map((s, i) => `<i style="--i:${i}">${findSvg(s.id, w.gold[s.id] ? 2 : 1)}</i>`).join('')}</div><h2 tabindex="-1" autofocus>${tt`Круг замкнут!`}</h2><p>${tt`Вы обошли всё озеро: ${LEGS.reduce((a, l) => a + l[1], 0)} км дороги и 14 находок. Звёзд: ${w.stars} из ${MAX}.`}</p><p class="mut">${tt`Теперь повторите путь по-настоящему: на каждой станции находка станет золотой.`}</p><a class="btn pri" href="route.html#issykkul,semenov,karakol,jetioguz,barskoon,skazka">${icon('route', 22)}${tt`Построить маршрут`}</a><button type="button" class="btn" data-shut>${tt`К карте`}</button></div>`);
}

/* Настоящее место */
async function here() {
  const b = $('#here'); b.disabled = true; b.lastChild.textContent = tt`Ищу вас`;
  try {
    const c = await where({ maximumAge: 0 }), at = [c.longitude, c.latitude], near = around(at); if (c.accuracy > 1000) { draw(); return say(tt`Сигнал слишком неточный. Выйдите под открытое небо и попробуйте ещё раз`, 5000); }
    const was = lake().level.n, add = hitLake(at, c.accuracy); for (const s of near) if (s.place) putStamp(s.place, at, c.accuracy); fresh = add; draw(); fresh = [];
    if (add.length) { const l = lake(), up = l.level.n > was; sheet(`<div class="st lake lv-${l.level.key}">${grandSvg(add)}<h2 tabindex="-1" autofocus>${up ? l.level.name : add.length > 1 ? tt`Золотые находки!` : tt`Золотая находка!`}</h2><p>${add.map(x => { const s = STOPS.find(y => y.id === x); return s ? `${s.name}: ${s.find}` : lakeName(x); }).join('. ')}</p><p class="mut">${tt`Главный штамп: ${l.n} из ${LAKE_ALL}`}</p><button type="button" class="btn pri" data-shut>${tt`Отлично`}</button></div>`); navigator.vibrate?.([20, 60, 20, 60, 60]); return; }
    if (near.length) return say(tt`${near[0].name}: золото уже у вас`, 4000);
    const [s, d] = STOPS.map(x => [x, between(at, x.at)]).sort((a, b) => a[1] - b[1])[0]; say(tt`Ближайшая станция ${s.name}, по прямой ${kms(d)} км`, 5000);
  } catch (e) { draw(); say(e.code === 1 ? tt`Нужна геолокация. Разрешите её в настройках браузера` : tt`Нет сигнала. Выйдите под открытое небо и попробуйте ещё раз`, 5000); }
}
draw();
if (location.hash === '#stamp') $('#stamp').scrollIntoView();

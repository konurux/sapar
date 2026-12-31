// Мини-игры станций. start(поле, {note, buzz, end}) возвращает функцию остановки. end(звёзды от 0 до 3, что сказать)
import { tt } from './i18n.js';
import { get, set } from './store.js';
import { icon, CALM } from './ui.js';

const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const grade = miss => miss === 0 ? 3 : miss <= 2 ? 2 : 1;
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500l2.300 5.600 5.700-2-2 5.700 5.500 2.200-5.500 2.300 2 5.600-5.700-2L12 23.500l-2.300-3.600-5.700 2 2-5.600L.5 14 6 11.800l-2-5.700 5.700 2z"/></svg>';
export const stars = n => `<span class="stars" role="img" aria-label="${tt`Звёзд: ${n} из 3`}">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}">${STAR}</i>`).join('')}</span>`;
export const FISH = c => `<svg viewBox="0 0 64 34" aria-hidden="true"><path d="M3 17Q20 0 44 16L60 5q-5 12 0 24L44 18Q20 34 3 17z" fill="${c}"/><circle cx="14" cy="15" r="2.600" fill="#0D2049"/><path d="M25 9q5 8 0 16" fill="none" stroke="#0D2049" stroke-opacity=".35" stroke-width="2.400" stroke-linecap="round"/></svg>`;

/* Рыбалка: 25 секунд, рыбы плывут, коряга отнимает рыбу */
const fishing = { how: tt`Нажимайте на рыбу, пока она не уплыла. Старый сапог не трогайте. У вас 25 секунд.`, start(f, x) {
  f.className = 'sea'; f.innerHTML = `<div class="hud"><b>0</b><progress max="25" value="25" aria-label="${tt`Осталось времени`}"></progress></div>`; const hud = f.querySelector('.hud b'), bar = f.querySelector('progress'), all = new Set(); let n = 0, left = 25, next = 0, last = performance.now(), id, off = false;
  const COL = ['#DCE9EE', '#FFC93C', '#F4A07A', '#9ED8C4'];
  const add = () => { const boot = Math.random() < .17, b = document.createElement('button'), dir = Math.random() < .5 ? 1 : -1, W = f.clientWidth, H = f.clientHeight; b.type = 'button'; b.className = boot ? 'boot' : 'fish'; b.setAttribute('aria-label', boot ? tt`Сапог` : tt`Рыба`); b.innerHTML = boot ? '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 6h15v20q12 3 13 14H14z" fill="#8A5A34"/><path d="M12 40h32v4H12zM14 11h15" fill="#5A3A20" stroke="#5A3A20" stroke-width="3"/></svg>' : FISH(COL[Math.floor(Math.random() * 4)]); const o = { b, dir, x: dir > 0 ? -80 : W + 10, y: 52 + Math.random() * (H - 120), v: (CALM ? 45 : 70 + Math.random() * 75 + (25 - left) * 2.2) * Math.min(1.5, W / 340), p: Math.random() * 6 }; f.append(b); all.add(o);
    b.onpointerdown = b.onclick = e => { e.preventDefault(); if (o.gone || off) return; o.gone = true; n = Math.max(0, n + (boot ? -1 : 1)); hud.textContent = n; x.buzz(!boot); b.classList.add('hit'); setTimeout(() => { b.remove(); all.delete(o); }, 260); }; };
  const step = t => { const dt = Math.min(.05, (t - last) / 1000); last = t; left -= dt; next -= dt; bar.value = left; if (next <= 0) { add(); next = .62 + Math.random() * .4; } for (const o of all) { if (o.gone) continue; o.x += o.dir * o.v * dt; const y = o.y + Math.sin(left * 2 + o.p) * 9; o.b.style.transform = `translate(${o.x}px,${y}px) scaleX(${-o.dir})`; if (o.x < -90 || o.x > f.clientWidth + 20) { o.b.remove(); all.delete(o); } }
    if (left > 0) id = requestAnimationFrame(step); else { off = true; if (n > get('fish', 0)) set('fish', n); x.end(n >= 14 ? 3 : n >= 9 ? 2 : n >= 5 ? 1 : 0, n >= 5 ? tt`Улов: ${n}. Для трёх звёзд нужно 14.` : tt`Улов: ${n}. Чтобы ехать дальше, поймайте хотя бы пять.`); } };
  id = requestAnimationFrame(step); return () => { off = true; cancelAnimationFrame(id); };
} };

/* Угадай число ползунком */
const guess = (how, unit, min, max, step, real, ok, fair, line) => ({ how, start(f, x) {
  const v0 = Math.round((min + max) / 2 / step) * step; f.className = 'guess'; f.innerHTML = `<output>${v0} ${unit}</output><input type="range" min="${min}" max="${max}" step="${step}" value="${v0}" aria-label="${how}"><div class="ends"><span>${min}</span><span>${max}</span></div><button type="button" class="btn pri">${tt`Ответить`}</button>`;
  const r = f.querySelector('input'), o = f.querySelector('output'), b = f.querySelector('.btn'); r.oninput = () => { o.textContent = `${r.value} ${unit}`; }; b.onclick = () => { const d = Math.abs(r.value - real); x.buzz(d <= fair); x.end(d <= ok ? 3 : d <= fair ? 2 : 1, tt`Вы ответили ${r.value} ${unit}. ${line}`); }; return () => { };
} });

/* Пары: рисунки с камней */
export const PETRO = ['M12 40V27h22v13M34 27l5-6 5 2M38 21q-2-13-16-10M41 21q1-9-7-13M12 27l-4 5', 'M14 40V28h20v12M34 28l6-7 4 3M39 21l-3-12M39 15l-6-3M42 21l5-11M44 15l6-1', 'M8 38l5-10h22l5 10M35 28l7-3 3 4M8 30q-7-2-4-12M18 33h.1M26 33h.1', 'M22 12a4 4 0 100 .1M22 16v14l-6 11M22 30l7 11M22 20l12-2M36 8q9 10 0 21M36 8v21M30 18h16', 'M26 18a9 9 0 100 .1M26 4v5M26 28v5M11 18h5M36 18h5M15 8l4 4M33 24l4 4M37 8l-4 4M19 24l-4 4', 'M10 40V27h24v13M34 27l5-8 5 3M20 27v-9M20 11a3.500 3.500 0 100 .1M20 20l10 2 7-1M10 27l-5 8'];
const PNAME = [tt`Козёл`, tt`Олень`, tt`Барс`, tt`Лучник`, tt`Солнце`, tt`Всадник`];
const pairs = { how: tt`Переворачивайте камни и находите одинаковые рисунки.`, start(f, x) {
  const deck = mix([0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5]); let open = [], moves = 0, done = 0, t; f.className = 'stones';
  f.innerHTML = deck.map((k, i) => `<button type="button" data-i="${i}" aria-label="${tt`Камень ${i + 1}`}"><svg viewBox="-3 -3 58 52" aria-hidden="true"><path d="${PETRO[k]}"/></svg></button>`).join('');
  const B = [...f.children], close = () => { for (const b of open) { b.classList.remove('up'); b.setAttribute('aria-label', tt`Камень ${+b.dataset.i + 1}`); } open = []; };
  f.onclick = e => { const b = e.target.closest('button'); if (!b || b.matches('.up')) return; if (open.length === 2) { clearTimeout(t); close(); } b.classList.add('up'); b.setAttribute('aria-label', PNAME[deck[b.dataset.i]]); open.push(b); if (open.length < 2) return; moves++; x.note(tt`Ходов: ${moves}`);
    if (deck[open[0].dataset.i] === deck[open[1].dataset.i]) { open.forEach(o => o.classList.add('ok')); open = []; x.buzz(true); if (++done === 6) t = setTimeout(() => x.end(moves <= 10 ? 3 : moves <= 14 ? 2 : 1, tt`Все пары найдены, ходов: ${moves}. Для трёх звёзд хватит десяти.`), 700); } else t = setTimeout(close, 900); };
  return () => clearTimeout(t);
} };

/* Вопросы: сначала верный ответ, на экране они перемешаны */
const quiz = (...qs) => ({ how: tt`Меньше ошибок, больше звёзд.`, start(f, x) {
  let i = 0, miss = 0, t; f.className = 'quiz'; const show = () => { const [q, right, ...no] = qs[i]; f.innerHTML = `<p class="q">${q}</p>${mix([right, ...no]).map(a => `<button type="button">${a}</button>`).join('')}`; x.note(tt`Вопрос ${i + 1} из ${qs.length}`);
    f.onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const ok = b.textContent === right; x.buzz(ok); b.disabled = true; b.classList.add(ok ? 'yes' : 'no'); if (!ok) { miss++; x.note(tt`Не то. Попробуйте ещё`); return; } f.onclick = null; x.note(tt`Верно!`); t = setTimeout(() => ++i < qs.length ? show() : x.end(grade(miss), miss ? tt`Ошибок: ${miss}.` : tt`Ни одной ошибки!`), 800); }; };
  show(); return () => clearTimeout(t);
} });

/* Правда или выдумка: [утверждение, правда?, пояснение] */
const truth = (...qs) => ({ how: tt`Я говорю, а вы решаете: верить или нет.`, start(f, x) {
  let i = 0, miss = 0; f.className = 'quiz truth'; const show = () => { const [q, real, why] = qs[i]; f.innerHTML = `<p class="q">${q}</p><div><button type="button" data-v="1">${tt`Правда`}</button><button type="button" data-v="0">${tt`Выдумка`}</button></div>`; x.note(tt`${i + 1} из ${qs.length}`);
    f.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; const ok = !!+b.dataset.v === real; x.buzz(ok); miss += !ok; f.querySelectorAll('button').forEach(o => { o.disabled = true; }); b.classList.add(ok ? 'yes' : 'no'); f.onclick = null; x.note(''); f.insertAdjacentHTML('beforeend', `<p class="why"><b>${ok ? tt`Верно!` : tt`А вот и нет.`}</b> ${why}</p><button type="button" class="btn pri">${tt`Дальше`}</button>`); const n = f.querySelector('.btn'); n.focus({ preventScroll: true }); n.onclick = () => ++i < qs.length ? show() : x.end(grade(miss), miss ? tt`Ошибок: ${miss}.` : tt`Ни одной ошибки!`); }; };
  show(); return () => { };
} });

/* Собери суп */
const soup = { how: tt`Положите в миску четыре вещи, из которых делают ашлян-фу.`, start(f, x) {
  const YES = [tt`Лапша`, tt`Крахмальный студень`, tt`Уксусный бульон`, tt`Острый перец`], NO = [tt`Рис`, tt`Сахар`, tt`Виноград`, tt`Шоколад`]; let n = 0, miss = 0, t; f.className = 'soup';
  f.innerHTML = `<svg viewBox="0 0 200 110" aria-hidden="true"><path d="M8 34h184q-4 62-52 70H60Q12 96 8 34z" fill="#fff" stroke="#C9D5DB" stroke-width="3"/><path d="M30 52q14 12 28 0t28 0 28 0 28 0 28 0" fill="none" stroke="#2F6BD0" stroke-width="5" stroke-linecap="round"/><g class="in"><path d="M24 33q14-14 28 0t28 0 28 0 28 0 28 0" fill="none" stroke="#F4C95D" stroke-width="7" stroke-linecap="round"/><path d="M50 30l12-12 12 12zM92 28l12-14 12 14zM132 30l11-11 11 11z" fill="#EAF3F6" stroke="#B9CDD6" stroke-width="2"/><path d="M16 34h168q-3 7-8 7H24q-5 0-8-7z" fill="#C4702B"/><path d="M70 22q8-8 16 0M118 20q8-8 16 0M154 27q6-6 12 0" fill="none" stroke="#C2304C" stroke-width="5" stroke-linecap="round"/></g></svg><div>${mix([...YES, ...NO]).map(a => `<button type="button">${a}</button>`).join('')}</div>`;
  const P = f.querySelectorAll('.in>*'); f.onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const k = YES.indexOf(b.textContent), ok = k >= 0; b.disabled = true; b.classList.add(ok ? 'yes' : 'no'); x.buzz(ok); if (!ok) { miss++; x.note(tt`Этого в ашлян-фу не кладут`); return; } P[k].classList.add('on'); x.note(tt`${++n} из 4`); if (n === 4) t = setTimeout(() => x.end(grade(miss), tt`Готово! Подают холодным, часто с горячей картофельной лепёшкой.`), 900); };
  return () => clearTimeout(t);
} };

/* Запомни быков */
const bulls = { how: tt`Запомните номера быков. Когда они спрячутся, нажимайте по порядку от 1 до 7.`, start(f, x) {
  const cell = mix([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 7), at = Object.fromEntries(cell.map((c, i) => [c, i + 1])); let n = 1, miss = 0, live = false, t; f.className = 'herd';
  f.innerHTML = Array.from({ length: 9 }, (_, c) => at[c] ? `<button type="button" data-n="${at[c]}" aria-label="${tt`Бык ${at[c]}`}"><svg viewBox="0 0 70 50" aria-hidden="true"><path d="M8 46V26q3-16 20-15 14 0 20 4 4-8 13-5l6-6q3 9-1 13l1 11q-6 7-13 4l-3 14h-8V34H23v12z"/></svg><b>${at[c]}</b></button>` : '<i></i>').join('');
  const B = [...f.querySelectorAll('button')]; t = setTimeout(() => { live = true; f.classList.add('hid'); B.forEach((b, i) => b.setAttribute('aria-label', tt`Бык`)); x.note(tt`Где первый?`); }, 4500);
  f.onclick = e => { const b = e.target.closest('button'); if (!b || !live || b.matches('.ok')) return; if (+b.dataset.n === n) { b.classList.add('ok'); x.buzz(true); x.note(tt`${n} из 7`); if (n++ === 7) { live = false; t = setTimeout(() => x.end(grade(miss), miss ? tt`Стадо в сборе. Ошибок: ${miss}.` : tt`Стадо в сборе, и ни одной ошибки!`), 700); } } else { miss++; x.buzz(false); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); x.note(tt`Не этот. Ищем номер ${n}`); } };
  return () => clearTimeout(t);
} };

/* Собери слово */
const word = (how, W, more, line) => ({ how, start(f, x) {
  let got = '', miss = 0, t; f.className = 'word'; f.innerHTML = `<div class="slots" aria-live="polite">${[...W].map(() => '<i></i>').join('')}</div><div class="keys">${mix([...W, ...more]).map(c => `<button type="button">${c}</button>`).join('')}</div>`;
  const S = f.querySelectorAll('.slots i'); f.onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled || got.length === W.length) return; const ok = b.textContent === W[got.length]; x.buzz(ok); if (!ok) { miss++; x.note(tt`Эта буква не сюда`); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); return; } b.disabled = true; S[got.length].textContent = b.textContent; got += b.textContent; x.note(''); if (got === W) t = setTimeout(() => x.end(grade(miss), line), 800); };
  return () => clearTimeout(t);
} });

/* Список покупок: запомнить пять вещей и найти их на прилавке */
const shop = { how: tt`Акыл просит купить пять вещей. Запомните список, потом соберите сумку.`, start(f, x) {
  const all = mix([tt`Курт`, tt`Лепёшка`, tt`Курага`, tt`Мёд`, tt`Орехи`, tt`Специи`, tt`Изюм`, tt`Чай`, tt`Войлок`, tt`Калпак`]), list = all.slice(0, 5); let n = 0, miss = 0, t; f.className = 'shop';
  f.innerHTML = `<ol>${list.map(a => `<li>${a}</li>`).join('')}</ol><button type="button" class="btn pri">${tt`Запомнил, к прилавку`}</button>`;
  const go = () => { clearTimeout(t); f.innerHTML = `<div>${mix(all).map(a => `<button type="button">${a}</button>`).join('')}</div>`; x.note(tt`Что было в списке?`);
    f.onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled || n === 5) return; const ok = list.includes(b.textContent); b.disabled = true; b.classList.add(ok ? 'yes' : 'no'); x.buzz(ok); if (!ok) { miss++; x.note(tt`Этого в списке не было`); return; } x.note(tt`${++n} из 5`); if (n === 5) t = setTimeout(() => x.end(grade(miss), miss ? tt`Сумка собрана. Ошибок: ${miss}. А курт попробуйте по-настоящему: это солёные шарики из кислого молока.` : tt`Сумка собрана без ошибок. А курт попробуйте по-настоящему: это солёные шарики из кислого молока.`), 800); }; };
  f.querySelector('.btn').onclick = e => { e.stopPropagation(); go(); }; t = setTimeout(go, 9000); return () => clearTimeout(t);
} };

/* Эхо каньона */
const echo = { how: tt`Смотрите, в каком порядке загораются скалы, и повторите.`, start(f, x) {
  const LEN = [3, 4, 5]; let r = 0, seq = [], k = 0, live = false, miss = 0, T = []; f.className = 'echo';
  const C = ['#C4412B', '#E39A2D', '#8E3B22', '#D9705A']; f.innerHTML = C.map((c, i) => `<button type="button" data-i="${i}" style="--c:${c}" aria-label="${tt`Скала ${i + 1}`}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${['M0 100V60L18 30 34 48 52 8 70 40 84 26 100 58V100z', 'M0 100V44L22 14 40 38 60 22 78 50 100 30V100z', 'M0 100V50L14 36 32 60 50 24 66 46 88 12 100 40V100z', 'M0 100V66L20 40 38 20 56 54 74 30 100 62V100z'][i]}"/></svg></button>`).join('');
  const B = [...f.children], later = (g, ms) => T.push(setTimeout(g, ms)), glow = (i, ms = 420) => { B[i].classList.add('lit'); later(() => B[i].classList.remove('lit'), ms); };
  const play = () => { live = false; k = 0; f.classList.add('wait'); x.note(tt`Раунд ${r + 1} из 3. Смотрите`); seq.forEach((c, i) => later(() => glow(c), 700 + i * 680)); later(() => { live = true; f.classList.remove('wait'); x.note(tt`Теперь вы`); }, 700 + seq.length * 680); };
  const round = () => { seq = []; while (seq.length < LEN[r]) { const c = Math.floor(Math.random() * 4); if (c !== seq.at(-1)) seq.push(c); } play(); };
  f.onclick = e => { const b = e.target.closest('button'); if (!b || !live) return; const i = +b.dataset.i; glow(i, 200); if (i !== seq[k]) { miss++; x.buzz(false); live = false; x.note(tt`Не совсем. Покажу ещё раз`); return later(play, 1000); } x.buzz(true); if (++k < seq.length) return; live = false; if (++r < 3) { x.note(tt`Верно!`); later(round, 900); } else later(() => x.end(grade(miss), miss ? tt`Каньон ответил. Ошибок: ${miss}.` : tt`Каньон ответил, и ни одной ошибки!`), 700); };
  round(); return () => T.forEach(clearTimeout);
} };

export const games = {
  balykchy: fishing,
  tamchy: guess(tt`На какой высоте над уровнем моря лежит Иссык-Куль?`, tt`м`, 200, 3000, 10, 1607, 120, 400, tt`На самом деле 1607 метров, вдвое выше Бишкека.`),
  cholpon: pairs,
  semenov: quiz([tt`Что такое джайлоо?`, tt`Летнее горное пастбище`, tt`Зимний дом`, tt`Праздник урожая`], [tt`В какой игре всадники борются за тушу козла?`, tt`Кок-бору`, tt`Тогуз коргоол`, tt`Ордо`]),
  ananyevo: truth([tt`Из Иссык-Куля вытекает большая река.`, false, tt`Десятки рек впадают в озеро, но ни одна не вытекает.`], [tt`Зимой озеро не замерзает.`, true, tt`Помогают огромная глубина и солоноватая вода.`], [tt`Иссык-Куль глубже Байкала.`, false, tt`Байкал самый глубокий в мире, больше 1600 метров.`], [tt`Даже дно озера лежит выше уровня моря.`, true, tt`Самая глубокая точка на 900 с лишним метров выше моря.`]),
  tyup: guess(tt`Какая у Иссык-Куля самая большая глубина?`, tt`м`, 50, 1500, 10, 668, 70, 220, tt`Самое глубокое место 668 метров.`),
  pristan: quiz([tt`Какое животное назвали в честь Пржевальского?`, tt`Дикую лошадь`, tt`Снежного барса`, tt`Горного козла`], [tt`Как раньше назывался Каракол?`, tt`Пржевальск`, tt`Рыбачье`, tt`Фрунзе`]),
  karakol: soup, jetioguz: bulls,
  barskoon: quiz([tt`Кто такой Манас?`, tt`Богатырь из эпоса`, tt`Первый космонавт`, tt`Хозяин водопада`], [tt`Высоко в горах заболела голова. Что делать?`, tt`Спуститься ниже`, tt`Быстрее подняться`, tt`Лечь спать на перевале`]),
  tamga: word(tt`Так называли родовой знак, которым метили скот. Соберите слово из пяти букв.`, tt`ТАМГА`, tt`КОШ`, tt`Тамга! Такое же имя носит и село.`), skazka: echo,
  kajisay: truth([tt`Вода в Иссык-Куле солонее, чем в океане.`, false, tt`Она солоноватая, но примерно в шесть раз преснее океанской.`], [tt`Вокруг озера можно проехать на машине.`, true, tt`Так мы и едем. С заездами в ущелья выходит около 560 км.`], [tt`Летом на южном берегу людей больше, чем на северном.`, false, tt`Большие пансионаты стоят на севере, а на юге тише.`], [tt`Название озера переводят как «горячее».`, true, tt`«Ысык» по-кыргызски «горячий», «көл» значит «озеро».`]),
  bokonbaevo: quiz([tt`Кто такой беркутчи?`, tt`Охотник с беркутом`, tt`Сказитель эпоса`, tt`Мастер по юртам`], [tt`Что такое салбуурун?`, tt`Состязания охотников`, tt`Молочный напиток`, tt`Войлочный ковёр`])
};

/* Бишкек: факты те же, что на страницах мест в guide.js */
export const city = {
  manas: guess(tt`Посмотрите на памятник. Сколько в нём метров вместе с постаментом?`, tt`м`, 5, 80, 1, 33, 4, 11, tt`Примерно 33 метра. Нового Манаса поставили летом 2025 года.`),
  bazaar: shop,
  philharmonic: word(tt`Перед входом Манас верхом побеждает дракона. Соберите имя его коня из шести букв.`, tt`АККУЛА`, tt`ТОР`, tt`Ак-Кула! Рядом с ним стоят бюсты манасчи, сказителей эпоса.`),
  oak: truth([tt`Первые дубы посадили здесь больше ста лет назад.`, true, tt`Это было в 1890 году.`], [tt`Все скульптуры в парке сделал один мастер.`, false, tt`Мастера разные, получился музей под открытым небом.`], [tt`Парк носит имя писателя Чингиза Айтматова.`, true, tt`Но в городе его по-прежнему зовут Дубовым.`], [tt`За скульптуры нужно купить билет.`, false, tt`Гуляйте сколько хотите, вход свободный.`]),
  victory: quiz([tt`Сколько изогнутых рёбер поднимается над площадью?`, tt`Три`, tt`Четыре`, tt`Шесть`], [tt`На что они похожи все вместе?`, tt`На юрту`, tt`На корабль`, tt`На гору`], [tt`Кто стоит под сводом?`, tt`Женщина у очага`, tt`Всадник`, tt`Солдат`])
};
city.victory.how = tt`Оглянитесь вокруг и ответьте на три вопроса.`;

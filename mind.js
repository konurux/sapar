// Живой Акыл: языковая модель понимает и говорит, а места, цены и маршруты берёт из этих же файлов.
// Адрес сервера. Если стереть, Акыл отвечает сам, без модели. Ключей здесь нет и быть не должно.
const SERVER = 'https://akyl.sapar-kg.workers.dev/';
import { WARM, warmNear, warmSay } from './warm.js';
import { KIDS, kidsSay, WHERE } from './kids.js';
import { DO, DO_WORD, doSay, CRAFT, CRAFT_WORD } from './do.js';
import { HILLS, hillNamed } from './eat.js';
import { SKI, SKI_WORD, skiSay } from './ski.js';
import { off } from './season.js';
import { LANG, tt } from './i18n.js';
import { answer, plain, findPlaces } from './brain.js';
import { make, parse } from './planner.js';
import { GUIDE } from './guide.js';
import { priceSay } from './price.js';
import { road } from './roads.js';
import { byId, nameOf, hours, kms, HOME, START, dry, dryWhy } from './trip.js';
import { bus } from './transit.js';
import { get, set } from './store.js';
import { stayIn, beds } from './stay.js';
import { SWIM } from './swim.js';
import { PLACES } from './places.js';

const local = globalThis.location && /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
const URL_ = SERVER || (local && get('server', '')) || '';
export const alive = () => !!URL_ && navigator.onLine !== false;

const near = id => PLACES.filter(p => p.id !== id && !dry(p.id)).map(p => [p, road(id, p.id)]).sort((a, b) => a[1].min - b[1].min).slice(0, 4).map(([p, r]) => `${p.id} (${p.name}), ${kms(r.km)} km`);
// Часы работы: только то, что записано в гиде. «Круглый год» это про сезон, а не про часы
const TIME = /\d{1,2}:\d\d|до \d|с \d+ до|until \d|чейин/i;
const open = id => [GUIDE[id].facts.find(f => f[0] === tt`Часы работы`)?.[1], priceSay(id)].flat().filter(Boolean).filter((x, i) => !i || TIME.test(x)).join(' ') || 'not in the guide: say you do not know the hours, advise to check in 2ГИС or on the spot';
function about(id) {
  const p = byId(id), g = GUIDE[id]; if (!p) return { id, error: 'unknown place id' }; const r = road(HOME, id);
  return { id, name: p.name, kind: p.cat, from: `${START.name}: ${kms(r.km)} km, ${hours(r.min)} by car one way`, transport: bus(id) || 'unknown', story: g.story, facts: g.facts, season: g.season, summer_only: !!g.summer, ...(off(id) && { out_of_season_today: 'Say this first if asked to go now' }), ...(dry(id) && { warn_first: dryWhy([id]) }), wear: g.wear, visit_length_hours: g.stay, opening_hours: open(id), prices: priceSay(id) || (g.facts.some(f => /\d/.test(f[1]) && /сом|som/.test(f[1])) ? 'see facts' : 'unknown, say so'), near: near(id), ...(warmNear(id).length && { hot_springs_open_all_year: warmNear(id).map(warmSay) }) };
}
// Что модель может попросить. box копит то, что увидит человек: план, карточки, кнопки
const TOOLS = {
  make_plan(d, box) {
    // Что человек сказал прямо, важнее того, что модель забыла или додумала
    const h = box.heard; d = { ...d, car: d.car ?? h.car, people: d.people ?? h.men, kids: d.kids ?? h.kids, budget_som: h.fx ? h.money : d.budget_som ?? h.money, budget_per_person: d.budget_per_person ?? h.per, count_lodging: h.bed ?? undefined, at: h.at, by: h.by, cheap: h.cheap ?? (h.money ? undefined : d.cheap), stay_in_bishkek: h.base };
    if (d.area === 'bishkek' && h.dest !== 'bishkek') delete d.area;
    const m = make(d, box.t); if (m.error) return m; box.plan = m.plan; box.t = m.t; box.chips = m.chips;
    return { shown_to_person: 'The plan card with days, places, transport and sums is already on screen', days: m.plan.list, sums_som_per_person: m.plan.rows, total: m.plan.sum, ...(m.plan.list.length > 1 && { lodging: 'See notes. Unless the person said they have a place to stay, lodging is needed: never say it is not' }), notes: [...m.say, ...m.tail].filter(s => s.trim()) };
  },
  place_info(d, box) { const l = (Array.isArray(d.ids) ? d.ids : []).slice(0, 4); box.seen.push(...l.filter(byId)); return l.map(about); },
  async guide_search(d, box) {
    const a = await answer(String(d.question || '').slice(0, 200), { place: byId(d.place)?.id }); if (a.calls) box.calls = a.calls; if (a.link) box.link = a.link; if (a.credit) box.credit = a.credit; if (a.cards) box.seen.push(...a.cards);
    return { text: a.say.join(' ') || 'nothing found', places: a.cards || [] };
  },
  save_places(d) { const l = (Array.isArray(d.ids) ? d.ids : []).filter(byId); set('saved', [...new Set([...get('saved', []), ...l])]); return { saved: l.map(nameOf), where: 'tab «Моё»' }; } };

// Один шаг модели: читаем поток и собираем блоки ответа
async function step(messages, onText, signal) {
  const r = await fetch(URL_, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ lang: LANG, messages }), signal }); if (!r.ok || !r.body) throw Error('server ' + r.status);
  const content = [], rd = r.body.pipeThrough(new TextDecoderStream()).getReader(); let buf = '', stop = '', done = false;
  // Бесплатные модели Cloudflare шлют ответ в другом виде: приводим к одному
  const free = e => {
    const c = e.choices?.[0], d = c?.delta || {}, text = d.content || e.response || '';
    if (text) { let b = content.find(x => x.type === 'text'); if (!b) content.push(b = { type: 'text', text: '' }); b.text += text; onText(b.text); }
    for (const t of d.tool_calls || []) { let b = content.find(x => x.at === (t.index ?? 0)); if (!b) content.push(b = { type: 'tool_use', at: t.index ?? 0, id: '', name: '', input: '' }); if (t.id) b.id = t.id; if (t.function?.name) b.name = t.function.name; b.input += t.function?.arguments || ''; }
    if (c?.finish_reason) stop = c.finish_reason;
  };
  const take = e => {
    if (e.choices || 'response' in e) return free(e);
    if (e.type === 'error') throw Error('stream'); const b = content[e.index], d = e.delta;
    if (e.type === 'content_block_start') content[e.index] = { ...e.content_block, ...(e.content_block.type === 'tool_use' ? { input: '' } : {}) };
    else if (e.type === 'content_block_delta') { if (d.type === 'text_delta') { b.text += d.text; onText(content.filter(x => x?.type === 'text').map(x => x.text).join('\n')); } else if (d.type === 'input_json_delta') b.input += d.partial_json; else if (d.type === 'thinking_delta') b.thinking += d.thinking; else if (d.type === 'signature_delta') b.signature = (b.signature || '') + d.signature; }
    else if (e.type === 'content_block_stop' && b.type === 'tool_use') b.input = JSON.parse(b.input || '{}');
    else if (e.type === 'message_delta') stop = d.stop_reason || stop; else if (e.type === 'message_stop') done = true;
  };
  for (; ;) { const { value, done: end } = await rd.read(); if (end) break; buf += value; const parts = buf.split(/\r?\n\r?\n/); buf = parts.pop(); for (const x of parts) { const l = x.split(/\r?\n/).find(y => y.startsWith('data:')); if (l) l.slice(5).trim() === '[DONE]' ? done = true : take(JSON.parse(l.slice(5))); } }
  for (const b of content) if ('at' in b) { delete b.at; b.id ||= 'call_' + Math.random().toString(36).slice(2, 10); b.input = JSON.parse(b.input || '{}'); }
  if (stop === 'tool_calls' || (stop === 'stop' && content.some(b => b.type === 'tool_use'))) stop = 'tool_use'; else if (stop === 'stop' || !stop) stop = 'end_turn';
  if (!done && !stop) throw Error('cut'); return { content, stop };
}

// Прошлый разговор отдаём словами: условия последнего плана отдельно, чтобы менялось только то, о чём просят
const past = log => { const out = []; for (const m of log.slice(-12)) { const role = m.me ? 'user' : 'assistant', text = m.me || [...m.say, ...(m.plan ? [`[plan card: ${m.plan.list.map((d, i) => `${i + 1}) ${d.ids.join(', ')}`).join('; ')}; total ${m.plan.sum} som]`] : []), ...(m.tail || [])].join('\n').trim(); if (text) out.push({ role, content: text.slice(0, 1500) }); } while (out[0]?.role === 'assistant') out.shift(); return out; };
const known = t => t && Object.fromEntries(Object.entries({ days: t.days, budget_som: t.money, budget_per_person: t.per, people: t.men, car: t.car, kids: t.kids, cheap: t.cheap, count_lodging: t.bed, season: t.summer === undefined ? undefined : t.summer ? 'summer' : 'winter', area: t.dest, stay_in_bishkek: t.base, must_places: t.ids, skip_places: t.drop, avoid: t.not, interests: t.want, travel_date: t.at }).filter(([, v]) => v !== undefined && v !== '' && !(Array.isArray(v) && !v.length)));

// Все прямые условия из слов человека за разговор: последнее слово главнее
const hear = (log, q) => { const o = {}; for (const m of [...log.filter(x => x.me).slice(-10).map(x => x.me), q]) { const d = parse(plain(m), findPlaces); for (const k of ['car', 'men', 'kids', 'money', 'per', 'bed', 'cheap', 'base', 'dest', 'days', 'fx']) if (d[k] !== undefined) o[k] = d[k]; if (d.at) { o.at = d.at; o.by = d.by; } else if (d.summer !== undefined) { delete o.at; delete o.by; } } return o; };
// Ответ базы прикладываем к каждому вопросу: тогда модели незачем вспоминать цены самой
async function facts(q, ctx, box, log) {
  const late = new Promise(r => setTimeout(r, 3000)), a = await Promise.race([answer(q, { place: ctx.place }).catch(() => null), late]), ids = findPlaces(q).slice(0, 2);
  if (a && !a.plan && !a.dunno) { box.calls = a.calls; box.link = a.link; box.credit = a.credit; }
  const s = plain(q), more = {};
  if (a?.shores) { box.cold = a.cold; more.lake_shores = 'North: Чолпон-Ата. East: Каракол. South: Каджи-Сай. West: Балыкчы. guide_answer has the forecast for all four: compare them, always name the warmest and the coldest, and call each shore only as written here. The forecast is for the day named in guide_answer, not for this minute'; }
  // Окрестности Бишкека: без прямого указания модель советует одну Ала-Арчу и додумывает занятия
  if (a?.near) more.answer_with_these_facts = { facts: a.say.join(' '), note: 'This is the checked answer to exactly this question. Retell it in your own words: keep the order, name the first place in it first, keep numbers and phones. Do not replace it with another place and do not add activities, animals or sights that are not here.' };
  // Базы у Бишкека и бассейны Чуйской области тоже отдаём списком, иначе модель называет чужие цены
  if (SKI_WORD.test(s)) more.ski_bases_near_bishkek_all_we_know = { list: SKI.map(b => skiSay(b) + (b.more ? ` ${b.more}.` : '')), note: 'The list goes from the nearest to the farthest: Кашка-Суу, Кашкулак, Политех are the closest. Never call Чункурчак near: it is 49 km away and takes up to an hour and a half. Prices marked 2025 (Кашкулак, ЗиЛ, Орловка) may have gone up: always say so and advise to call. The other prices are for this season. Орловка had not opened by 23 December 2026. Тоо-Ашуу is 130 km away on a 3000 m pass, about two and a half hours, weekends only, and its own site still says the season is closed: advise to call first. There is also a large ski base in Karakol, but it needs an overnight trip. Season is December to March' };
  if (/ дет(и|ьми|ям|ей) |ребен|малыш| kids|child|балдар|бала менен|зоо|zoo|асман|asman|карусел|аттракцион/.test(s)) more.for_children_in_bishkek = { list: KIDS.map(kidsSay), where: WHERE, note: 'Both stand side by side in Bishkek. The price of entry to the Асман park is unknown: say so, never invent it. In Kyrgyz «асман» also means sky' };
  if (CRAFT_WORD.test(s)) more.crafts_and_strawberries = { list: CRAFT, note: 'This is all we know. Always advise to call first. Do not invent dates or other workshops' };
  if (DO_WORD.test(s)) more.rafting_paragliding_horses_near_bishkek = { list: DO.map(doSay), note: 'These four are all we know. Nobody publishes fresh prices: say so and advise to call, never invent a price. Rafting stops in winter. Several days on horseback: in summer, mostly to Song-Kul, about 2500–4000 som a day with a horse and a guide' };
  if (/источник|бассейн|погре|термал|теплы\S* ключ|булак|hot |spring|pool|thermal/.test(s)) more.hot_pools_near_bishkek = WARM.filter(w => w.chuy).map(w => warmSay(w));
  // Без списка пляжей модель советует берега, о которых в гиде ничего нет
  if (/купа|пляж|green ?city|грин ?сити|beach|swim|сууга|жээк\S* эс/.test(s)) more.beaches_all_we_know = { list: Object.entries(SWIM).map(([id, w]) => `${nameOf(id)}: ${w[1]}; ${tt`Вход`}: ${w[2]}; ${w[3]}; ${w[4]}`), note: 'These beaches ARE in the guide. Green City is the beach of Балыкчы: if asked why it is missing, say that it is in the guide, on the page of Балыкчы. Recommend only beaches from this list, and say only what is written here about entry, sand and depth. Never call a beach private or public on your own' };
  if (hillNamed(s) || /кафе|ресторан|форел|trout|поесть|покушать|кухн|еда |столов|тамак|ашкана|жеп |eat|food|restaurant|cafe/.test(s)) { const f = await Promise.race([answer('местная кухня').catch(() => null), late]); more.food_all_we_know = (f?.say.join(' ') || '') + ' ' + HILLS.map(c => `${c.name}: ${c.km} km from Bishkek, ${c.side === 'ala' ? 'on the way to Ала-Арча and Ата-Бейит' : 'on the way to Ущелье Аламедин'}, ${c.open}, average bill ${c.som} som. ${c.more}.`).join(' ') + ' No other cafes are in the guide: for more, the person opens the map and taps «Поесть».'; box.link = [tt`Что рядом`, 'map.html']; }
  if (/ночев|ночлег|переноч|жиль|гостиниц|отел|хостел|остановит|где жить|конок|мейманкана|түнө|туно|жатак|hotel|hostel|sleep|stay/.test(s)) { const trip = log.findLast(m => m.plan)?.plan.list.flatMap(d => d.ids).map(byId).find(x => x && stayIn(x).town), p = byId(ids[0]) || trip || byId(ctx.place) || byId('bazaar'), i = p && stayIn(p); more.lodging_all_we_know = { near: p?.name, usual_price: i?.price || 'unknown', houses: i?.town ? beds(i.town) : [], note: 'No other houses or prices are in the guide. Prices are from their sites, summer is higher.' }; if (i?.town) box.link = [tt`Открыть жильё`, 'tools.html#stay=' + i.town]; }
  if (LANG === 'ky' && !ids.length) more.names_in_kyrgyz_use_exactly = PLACES.filter(p => p.city).map(p => p.name);
  return { guide_answer: a && !a.plan && !a.dunno && !a.t ? a.say.join(' ').slice(0, 1200) : undefined, opening_hours_of_viewing_place: !ids.length && byId(ctx.place) ? open(ctx.place) : undefined, places: ids.length ? ids.map(id => { const { story, wear, near, ...rest } = about(id); return ids.length > 1 ? rest : { ...rest, story }; }) : undefined, ...more };
}

// Последняя проверка перед показом: сумма, расстояние, время в пути или название, которых нет в базе и в разговоре, до человека не доходят
const nums = s => [...s.replace(/(\d)[\s\u00a0\u202f](?=\d{3}(?!\d))/g, '$1').matchAll(/\d+(?:[.,]\d+)?/g)].map(m => [parseFloat(m[0].replace(',', '.')), m.index + m[0].length, m.input]);
const ROADS = PLACES.map(p => { const r = road(HOME, p.id); return [Math.round(r.km), r.min / 60]; });
const FREE = [/[^.!?\n]*(любое время(?! года)|любой час|круглосуточн|24 часа|any ?time(?! of)|any hour|around the clock|24\/7|24 hours|always open|каалаган (убак|саат)|күнү-түнү)[^.!?\n]*/gi, /[^.!?\n]*(служб\S*[^.!?\n]*(утр|вечер|воскрес)|(утр|вечер|воскрес)[^.!?\n]*служб|(morning|evening|sunday)[^.!?\n]*(service|mass))[^.!?\n]*/gi];
const CLAIM = /откры|работа|зайти|посе[тщ]|прийти|служб|open|visit|service|mass|ачык|иште|кир/i;
function strange(text, messages) {
  const src = JSON.stringify(messages), have = nums(src).map(n => n[0]), low = src.toLowerCase(), out = [];
  const close = (n, l, d) => l.some(x => Math.abs(x - n) <= d);
  for (const [n, end, s] of nums(text)) {
    const hour = /^\s?(?:[–-]\s?\d+\s?)?(ч[ .,]|час|саат|hour|h )/i.test(s.slice(end)); if (n < 30 && !hour) continue;
    if (!close(n, have, n >= 1000 ? n * .03 : n >= 100 ? 5 : hour ? .5 : 0) && !close(n, ROADS.map(r => r[hour ? 1 : 0]), hour ? .8 : 5)) out.push(String(n));
  }
  for (const r of FREE) if (!src.match(r)) out.push(...(text.match(r) || []).filter(x => CLAIM.test(x)).map(x => `opening or service hours in «${x.trim().slice(0, 120)}» (unknown: say you do not know them)`));
  if (LANG === 'ky') out.push(...(text.match(/дуб[ао]в[а-я]*/gi) || []).map(x => x + ' (its Kyrgyz name is Эмен паркы)'));
  const names = [...text.matchAll(/[«"“]([^»"”]{2,40})[»"”]/g)].map(m => m[1]); if (/[а-яё]/i.test(text)) names.push(...(text.match(/[A-Z][A-Za-z']{3,}/g) || []));
  out.push(...(text.match(/[а-яёңөү]+[a-z]+|[a-z]+[а-яёңөү]+/gi) || []));
  if (/(^|[^а-яёңөү])нур(а|у|ом|мун|дун|га|дан|ду)?(?![а-яёңөү])|\bnur\b/i.test(text)) out.push('the name Нур (your name is Акыл / Akyl, it means mind, wisdom)');
  for (const n of names) if (!low.includes(n.toLowerCase().slice(0, Math.max(4, n.length - 2))) && !PLACES.some(p => p.name.toLowerCase().includes(n.toLowerCase().slice(0, 5)))) out.push(n);
  return out;
}

export async function live(q, log, ctx) {
  const box = { seen: [], t: ctx.t, heard: hear(log, q) }, h = box.heard, state = { ...await facts(q, ctx, box, log), remember: ['Your name is Акыл (Akyl). «Акыл» means mind, wisdom in Kyrgyz. You are never called Нур', 'Ошский базар is a market in Bishkek, not in the city of Osh', 'Opening hours and times of services: only as opening_hours says. The season tells about months, not about hours. Never guess them', ...(/аэропорт|airport|прилет|прилёт|самол[её]т|153|flight|учак/i.test(q) ? ['Airport bus 153: 7:30 to 20:00 every 10–15 minutes, at night exactly three buses: 0:00, 3:00 and 5:00. Name all three. The night departure point must be checked in advance'] : []), ...(h.days ? [`The person already said: ${h.days} day(s). Asking how many days is a mistake`] : []), ...(h.days === 1 ? ['From Bishkek one day is enough for Ала-Арча or Бурана. Иссык-Куль is 4 hours one way: too far for one day'] : [])], said: { days: h.days, budget_som: h.money, budget_note: h.fx?.n ? `the person said ${h.fx.n} ${h.fx.c}, this is about ${h.money} som` : undefined, people: h.men, car: h.car, kids: h.kids, travel_date: h.at && (h.by === 'day' ? h.at : h.by !== 'month' ? `${h.by}, make_plan already knows it` : `month ${h.at.slice(0, 7)}, make_plan already knows it`) }, start: START.name, viewing_place: ctx.place, trip: known(ctx.t) }, stopper = new AbortController(); const bad = new Set(); let timer, again = false; const alarm = () => { clearTimeout(timer); timer = setTimeout(() => stopper.abort(), 25000); };
  const messages = [...past(log), { role: 'user', content: [...(`<app_state>${JSON.stringify(state)}</app_state>`.match(/[\s\S]{1,2900}/g)).slice(0, 8).map(text => ({ type: 'text', text })), { type: 'text', text: q }] }];
  try {
    for (let i = 0; i < 5; i++) {
      alarm(); const { content, stop } = await step(messages, alarm, stopper.signal); const uses = content.filter(b => b.type === 'tool_use');
      if (stop === 'tool_use' && uses.length) {
        clearTimeout(timer); messages.push({ role: 'assistant', content }); const results = [];
        for (const u of uses) { let r, bad = false; try { r = TOOLS[u.name] ? await TOOLS[u.name](u.input, box) : { error: 'no such tool' }; } catch { r = { error: 'failed' }; bad = true; } results.push({ type: 'tool_result', tool_use_id: u.id, content: JSON.stringify(r).slice(0, 9000), ...(bad ? { is_error: true } : {}) }); }
        messages.push({ role: 'user', content: results }); continue;
      }
      const say = content.filter(b => b.type === 'text').map(b => b.text).join('\n').replace(/\*\*|^#+ |^[-*•] /gm, '').split(/\n+/).map(s => s.trim()).filter(Boolean);
      if (stop !== 'end_turn' || !say.length) throw Error(stop || 'empty');
      // О днях уже сказано: лишний вопрос убираем. Акыл не «он» и не «она»
      const last = say.length - 1, cut = say[last].replace(/(^|[.!?…]\s+)[^.!?…]*(сколько\s+(у вас )?дн|какой срок|канча күн|how many days|how long)[^.!?…]*\?\s*$/i, '$1').trim();
      if (h.days || box.plan) { if (cut) say[last] = cut; else if (last) say.pop(); }
      say.forEach((x, k) => { say[k] = x.replace(/([Яя]) бы (?:вам )?(?:по)?советовала?(?= )/g, (_, c) => c === 'Я' ? 'Советую' : 'советую'); });
      if (box.cold && !say.join(' ').toLowerCase().includes(box.cold.name.toLowerCase().slice(0, 6))) say.push(box.cold.say);
      const odd = strange(say.join('\n'), messages.filter(m => !bad.has(m)));
      if (odd.length) {
        if (again) throw Error('made up: ' + odd.join(', ')); again = true;
        // Отвергнутый ответ не должен сам себя подтвердить при второй проверке
        const redo = [{ role: 'assistant', content: say.join('\n').slice(0, 1500) }, { role: 'user', content: `The person has not seen that reply: these are not in the guide data: ${odd.slice(0, 8).join(', ')}. Write the reply again in the same language without them and without any other name or number that is not in the data. If the data has no answer, say so honestly. Do not mention this check.` }]; redo.forEach(m => bad.add(m)); messages.push(...redo); continue;
      }
      const text = say.join(' ').toLowerCase(), cards = box.plan ? [] : [...new Set(box.seen)].filter(id => text.includes(byId(id).name.toLowerCase().slice(0, 6))).slice(0, 4);
      return { say, plan: box.plan, t: box.t, cards, calls: box.calls, link: box.link, credit: box.credit, chips: box.plan ? box.chips : [], place: cards[0] || ctx.place, live: true };
    }
    throw Error('loop');
  } finally { clearTimeout(timer); }
}

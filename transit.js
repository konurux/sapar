// Дорога без машины к местам Иссык-Куля. Цены за человека в сомах, сверено 30.12.2026. Чего источники не подтверждают, о том так и сказано.
import { tt } from './i18n.js';
import { road } from './roads.js';
import { kms, START, HOME } from './trip.js';

const NEW = tt`Новый автовокзал Бишкека, Алма-Атинская, 1/1`, MAIN = tt`Главный автовокзал Каракола, Пржевальского, 149`, SOUTH = tt`Южный автовокзал Каракола, угол Токтогула и Торгоева`, BAZAAR = tt`Большой базар Ак-Тилек в Караколе`;
const L = {
  bk: { go: tt`Маршрутка Бишкек – Каракол`, som: [500, 650], time: tt`6–7 ч`, at: NEW, tip: tt`Билет берут в кассе. Приезжайте утром. Есть и ночной автобус.` },
  bc: { go: tt`Маршрутка Бишкек – Чолпон-Ата`, som: [350, 600], time: tt`4–5 ч`, at: NEW, tip: tt`Летом дороже. GoBus с билетом заранее стоит около 650 сомов.` },
  bb: { go: tt`Маршрутка Бишкек – Балыкчы`, som: [250, 300], time: tt`3–4 ч`, at: NEW, tip: tt`Днём уходит каждые 30–60 минут.` },
  train: { go: tt`Или летний поезд Бишкек – Балыкчы`, som: [150, 180], time: tt`около 4 ч`, at: tt`Вокзал Бишкек-2`, tip: tt`Летом 2026 года ходил с 5 июня по 13 сентября: туда в 8:06, обратно в 18:40. Билеты разбирают заранее.` },
  south: { go: tt`Маршрутка на Каракол по южному берегу`, at: NEW, tip: tt`В кассе скажите, что нужен южный берег, и спросите цену: по этому пути источники расходятся.` },
  bbar: { go: tt`Маршрутка Бишкек – Барскоон`, som: [280], at: NEW, tip: tt`Цена из расписания министерства, летом может быть выше. Время рейса спросите в кассе.` },
  kc: { go: tt`Маршрутка Каракол – Чолпон-Ата`, som: [200, 300], time: tt`2 ч`, at: MAIN, tip: tt`Летом ходит днём примерно каждые полчаса.` },
  kb: { go: tt`Маршрутка Каракол – Балыкчы`, som: [200], time: tt`3 ч`, at: SOUTH, tip: tt`Отправление: 7:50, 8:50, 9:50, 10:50, 11:30, 12:50, 14:50.` },
  kbok: { go: tt`Маршрутка Каракол – Боконбаево`, som: [200], time: tt`2 ч`, at: SOUTH, tip: tt`Отправление: 12:20, 14:20, 15:20, 16:30.` },
  kbar: { go: tt`Маршрутка Каракол – Барскоон`, som: [100], time: tt`1,5 ч`, at: SOUTH, tip: tt`Отправление: 9:20, 12:00, 14:00, 15:00, 16:00, 17:00.` },
  kskaz: { go: tt`Маршрутка из Каракола в сторону Боконбаево`, som: [150], time: tt`2 ч`, at: SOUTH, tip: tt`Скажите водителю «Сказка»: он остановит у указателя на трассе. Выезжайте в 8–9 утра.` },
  kj: { go: tt`Маршрутка или общее такси в Джети-Огуз`, som: [80, 150], time: tt`20–40 мин`, at: BAZAAR, tip: tt`80 сомов до села, 150 до курорта у красных скал. Спросите, идёт ли машина до курорта.` },
  ka: { go: tt`Маршрутка 350 в Ак-Суу`, som: [50], time: tt`20 мин`, at: BAZAAR, tip: tt`Ходит с 7:20 каждые 10 минут. Попросите высадить у поворота на Алтын-Арашан.` },
  kg: { go: tt`Маршрутка 101 до Каракольского ущелья`, som: [20], at: BAZAAR, tip: tt`Номер и место посадки уточните у местных. На такси проще: в городе работает Yandex Go.` },
};
export const TRAIN = L.train;
const on = (go, tip) => ({ go, tip }), taxi = (a, b, tip = '') => on(tt`Такси, около ${kms(road(a, b).km)} км`, tip);
const NONE = tt`Маршрутку туда в источниках не нашёл. О цене договоритесь до выезда.`;
// b из Бишкека, k из Каракола, back про обратную дорогу
const TO = {
  boom: () => ({ b: [L.train, { ...L.bb, go: tt`Или маршрутка Бишкек – Балыкчы`, tip: tt`Она проезжает ущелье по пути. Из окна поезда его видно лучше.` }].map((x, i) => i ? x : { ...x, go: tt`Летний поезд Бишкек – Балыкчы` }) }),
  balykchy: () => ({ b: [L.bb, L.train], k: [L.kb] }),
  tamchy: () => ({ b: [{ ...L.bc, tip: tt`Попросите остановить в Тамчы: село стоит на этой дороге.` }] }),
  issykkul: () => ({ b: [L.bc], k: [L.kc] }),
  cholpon: () => ({ b: [L.bc], k: [L.kc] }),
  saltlake: () => ({ b: [L.south, taxi('bokonbaevo', 'saltlake', NONE)], k: [L.kbok, taxi('bokonbaevo', 'saltlake', NONE)] }),
  ruhordo: () => ({ b: [L.bc, on(tt`Пешком или на такси по Чолпон-Ате`, tt`Рух Ордо стоит в городе, у самой воды.`)], k: [L.kc, on(tt`Пешком или на такси по Чолпон-Ате`, tt`Рух Ордо стоит в городе, у самой воды.`)] }),
  petro: () => ({ b: [L.bc, on(tt`Пешком или на такси из Чолпон-Аты`, tt`Музей стоит выше города, дорога идёт в гору.`)], k: [L.kc, on(tt`Пешком или на такси из Чолпон-Аты`, tt`Музей стоит выше города, дорога идёт в гору.`)] }),
  semenov: () => ({ b: [L.bc, taxi('issykkul', 'semenov', NONE)], k: [L.kc, taxi('issykkul', 'semenov', NONE)] }),
  karakol: () => ({ b: [L.bk], back: tt`Маршрутки в Бишкек уходят с главного автовокзала весь день, ночные автобусы в 21:00, 22:00 и 23:00.` }),
  trinity: () => ({ b: [L.bk, on(tt`Пешком по городу`, tt`Собор стоит в центре Каракола.`)], k: [on(tt`Пешком по городу`, tt`Собор стоит в центре Каракола.`)] }),
  pristan: () => far([taxi('karakol', 'pristan', NONE)]),
  santash: () => far([taxi('karakol', 'santash', NONE)]),
  karakolgorge: () => far([L.kg]),
  alakul: () => far([L.kg, on(tt`Дальше пешком`, tt`К озеру идут несколько дней, машины туда не ездят.`)]),
  altynarashan: () => far([L.ka, on(tt`Дальше пешком или на вездеходе`, tt`Около 14 км по каменистой дороге. О цене вездехода договоритесь заранее.`)]),
  jetioguz: () => far([L.kj], tt`Возвращайтесь не позже 16:00: точного расписания нет.`),
  skazka: () => ({ b: [{ ...L.south, tip: tt`В кассе скажите, что нужен южный берег, и спросите цену. Водителя попросите остановить у «Сказки».` }], k: [L.kskaz], back: tt`Попутную маршрутку останавливают рукой на трассе. После обеда их меньше.` }),
  barskoon: () => ({ b: [L.bbar, on(tt`От села до водопадов около 15 км`, tt`Пешком это весь день. О такси договоритесь в селе.`)], k: [L.kbar, on(tt`От села до водопадов около 15 км`, tt`Пешком это весь день. О такси договоритесь в селе.`)], back: tt`После 17:00 уехать из Барскоона трудно.` }),
  bokonbaevo: () => ({ b: [L.south], k: [L.kbok] }),
  kajisay: () => ({ b: [{ ...L.south, tip: tt`Попросите остановить у пляжа Каджи-Сая на трассе. Цену спросите в кассе.` }], k: [{ ...L.kbok, tip: tt`Попросите остановить у пляжа Каджи-Сая. Отправление: 12:20, 14:20, 15:20, 16:30.` }] }),
  tamgatash: () => { const up = on(tt`От села Тамга до первого камня около 6 км`, tt`Пешком это около полутора часов в горку. О такси договоритесь в селе.`); return { b: [{ ...L.south, tip: tt`Попросите остановить в селе Тамга. Цену спросите в кассе.` }, up], k: [{ ...L.kbok, tip: tt`Попросите остановить в селе Тамга. Отправление: 12:20, 14:20, 15:20, 16:30.` }, up] }; },
};
const far = (k, back) => ({ b: [L.bk, ...k], k, back });
export const bus = id => TO[id]?.(), fromKarakol = () => START.as === 'karakol' || (HOME === 'me' && !START.as && road(HOME, 'karakol').km < 60);
export const som = s => s.som ? (s.som[1] ? tt`${s.som[0]}–${s.som[1]} сомов` : tt`от ${s.som[0]} сомов`) : '';
export const side = (t, k = fromKarakol()) => k && t.k ? t.k : t.b;
export const CHECKED = tt`Сверено 30 декабря 2026 года. Летом цены выше, зимой рейсов меньше: перед выездом переспросите на вокзале.`;
const SRC = [['Destination Karakol', 'https://destinationkarakol.com/plan-your-trip/transportation/'], ['24.kg', 'https://24.kg/obschestvo/380579_tsenyi_vtursezon_naissyik-kule_kak_dobratsya_iskolko_stoit_jile/'], ['KG Nomad', 'https://kgnomad.com/practical/transport/'], ['Asia Mix Travel', 'https://asiamixtravel.com/blog/bishkek-to-issyk-kul-transport']];

export function showBus(el, id) {
  const t = bus(id); let k = fromKarakol() && !!t.k;
  const draw = () => {
    el.innerHTML = `<h2>${tt`Без машины`}</h2>${t.k ? `<div class="seg"><button type="button" aria-pressed="${!k}">${tt`Из Бишкека`}</button><button type="button" aria-pressed="${k}">${tt`Из Каракола`}</button></div>` : ''}
    <ol class="bus">${side(t, k).map(s => `<li><b>${s.go}</b>${s.som || s.time ? `<p class="fare">${[som(s), s.time].filter(Boolean).map(x => `<span>${x}</span>`).join('')}</p>` : ''}${s.at ? `<p>${s.at}</p>` : ''}${s.tip ? `<p class="mut">${s.tip}</p>` : ''}</li>`).join('')}</ol>
    ${t.back ? `<p class="bus-back"><b>${tt`Обратно.`}</b> ${t.back}</p>` : ''}<p class="mut small">${CHECKED} ${tt`Источники:`} ${SRC.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join(', ')}</p>`;
    el.querySelectorAll('.seg button').forEach((b, i) => b.onclick = () => { k = !!i; draw(); el.querySelectorAll('.seg button')[i].focus(); });
  }; draw();
}

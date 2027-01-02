// Дополнительные фото главных мест: img/m/<место>-2.webp и дальше. Первое фото остаётся прежним
import { tt } from './i18n.js';
import { photos, photoUrl, caption } from './fresh.js';
export const PHOTOS = { // [подпись, автор и лицензия]
  koltor: [[tt`Цветы у берега`, 'Guliaim Aiylchy, CC BY-SA 4.0'], [tt`Юрты в ущелье по дороге к озеру`, 'Vilya Shoni, CC BY 4.0'], [tt`Река Кёль-Тор`, 'Vilya Shoni, CC BY 4.0']],
  dangi: [[tt`Вид на каньон с холма`, 'Aziret09, CC BY-SA 4.0'], [tt`Лошади над ущельем`, 'Marat Nadjibaev, CC BY-SA 4.0'], [tt`Папанское водохранилище`, 'Marat Nadjibaev, CC BY-SA 4.0']],
  alay: [[tt`Табун в долине`, 'Artur198686, CC BY-SA 4.0'], [tt`Юрты под снежными горами`, 'Artur198686, CC BY-SA 4.0'], [tt`Пик Ленина из Сары-Могола`, 'Nihongarden, CC BY-SA 3.0']],
  karashoro: [[tt`Ели и снег в горах парка`, 'Nomad’s Land'], [tt`Указатели парка`, 'Nomad’s Land']],
  kashkasuu: [[tt`База Кашкулак среди арчи`, 'Timjusup, CC BY-SA 4.0'], [tt`Весенние склоны`, 'Timjusup, CC BY-SA 4.0'], [tt`Село Кашка-Суу`, 'Lemniscateber, CC0']],
  chunkurchak: [[tt`Красные скалы`, 'Vilya Shoni, CC BY-SA 4.0'], [tt`Тропа среди цветов`, 'Vilya Shoni, CC BY-SA 4.0'], [tt`Чункурчак зимой`, 'Satchidananda Adhikary, CC BY-SA 4.0']],
  alaarcha: [[tt`Тропа к водопаду Ак-Сай`, 'Davide Mauro, CC BY-SA 4.0'], [tt`Водопад Ак-Сай осенью`, 'Davide Mauro, CC BY-SA 4.0']],
  les: [[tt`Деревья в воде`, 'Syrgazhan, CC BY-SA 4.0'], [tt`Лодка на водохранилище`, 'Syrgazhan, CC BY-SA 4.0'], [tt`Горы за водохранилищем`, 'Lemniscateber, CC0']],
  tokmok: [[tt`Самолёт МиГ-23`, 'Nikolai Bulykin, CC BY-SA 4.0'], [tt`Мечеть в Токмоке`, 'Ondřej Žváček, CC BY 2.5'], [tt`Памятник с датами истории страны`, 'TheDraperyFalls, CC BY-SA 4.0']],
  issykata: [[tt`Водопад в ущелье`, 'Vilya Shoni, CC BY 4.0']],
  alamedingorge: [[tt`Лошади на склоне`, 'Vilya Shoni, CC BY-SA 4.0']],
  kegety: [[tt`Водопад Кегеты`, 'Vilya Shoni, CC BY-SA 4.0']],
  jetioguz: [[tt`Скала «Разбитое сердце»`, 'Ada Awa, CC BY-SA 2.0'], [tt`Скалы «Семь быков»`, 'Kalpak Travel, CC BY 2.0'], [tt`Юрта у красных скал`, 'Bruno Rijsman, CC BY 2.0']],
  skazka: [[tt`Глиняные башни`, 'ThomasG, CC BY-SA 3.0'], [tt`За холмами видно озеро`, 'ThomasG, CC BY-SA 3.0'], [tt`Скала, похожая на замок`, 'Richard Mortel, CC BY 2.0']],
  karakol: [[tt`Дунганская мечеть`, 'Nikolai Bulykin, CC BY-SA 4.0'], [tt`Угол крыши мечети`, 'Adam Harangozó, CC BY-SA 4.0'], [tt`Резьба по дереву`, 'Nikolai Bulykin, CC BY-SA 4.0']],
  altynarashan: [[tt`Юрты в долине`, 'Adam Harangozó, CC BY-SA 4.0'], [tt`Долина сверху`, 'Adam Harangozó, CC BY-SA 4.0'], [tt`Река Арашан`, 'Aidar Em, CC BY-SA 4.0']],
  barskoon: [[tt`Водопад Барскоон`, 'Arina Pan, CC BY-SA 4.0'], [tt`Памятник Гагарину`, 'Nastasya Liliya, CC BY-SA 4.0'], [tt`Река ниже водопада`, 'Arina Pan, CC BY-SA 4.0']],
  alakul: [[tt`Озеро в ясный день`, 'Doron, CC BY-SA 3.0'], [tt`Палатки на берегу`, 'Bruno Rijsman, CC BY-SA 2.0'], [tt`У самой воды`, 'Bruno Rijsman, CC BY-SA 2.0']],
  petro: [[tt`Горный козёл на камне`, 'Bgag, CC0'], [tt`Каменные изваяния`, 'Bgag, CC0'], [tt`Лошадь среди валунов`, 'Bgag, CC0']],
  issykkul: [[tt`Яхты у Чолпон-Аты`, 'Thomas Depenbusch, CC BY 2.0'], [tt`Пляж на южном берегу`, 'Ninara, CC BY 2.0'], [tt`Чайки у причала`, 'Jaya govinda, CC BY-SA 4.0']],
  trinity: [[tt`Вход в собор`, 'Bruno Rijsman, CC BY 2.0'], [tt`Купола собора`, 'Bruno Rijsman, CC BY 2.0']] };
export const authors = (id, by) => [...new Set([by, ...(PHOTOS[id] || []).map(x => x[1])])].join('; ');
// Без правок хозяина идут свои фото по порядку, с правками порядок из админки
const more = id => { const own = k => PHOTOS[id]?.[k - 2]?.[0] || '', p = photos(id); return p ? p.more.map(k => [k[0] === 'u' ? caption(id, k) : own(k), photoUrl(id, k)]) : (PHOTOS[id] || []).map(([t], i) => [t, `img/m/${id}-${i + 2}.webp`]); };
export const shots = (id, first) => { const L = more(id); return L.length ? `<div class="shots" tabindex="0" role="group" aria-label="${tt`Фото, листайте вбок`}">${first}${L.map(([t, u]) => `<img data-src="${u}" alt="${t}">`).join('')}</div><button type="button" class="ib on-photo turn prev" aria-label="${tt`Предыдущее фото`}" hidden>‹</button><button type="button" class="ib on-photo turn next" aria-label="${tt`Следующее фото`}">›</button><p class="shot-n" aria-live="polite"></p>` : first; };
// Следующее фото грузим, только когда человек начал листать: на телефоне это экономит трафик
export function leaf(hero) {
  const box = hero.querySelector('.shots'); if (!box) return;
  const all = [...box.children], n = all.length, note = hero.querySelector('.shot-n'), [prev, next] = hero.querySelectorAll('.turn'); let at = -1;
  const load = i => { const m = all[i]; if (m?.dataset.src) { m.src = m.dataset.src; delete m.dataset.src; } };
  const go = i => { load(i); box.scrollTo({ left: i * box.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  const look = () => { const i = Math.min(n - 1, Math.round(box.scrollLeft / (box.clientWidth || 1))); if (box.scrollLeft > 4) { load(i); load(i + 1); } if (i === at) return; at = i; prev.hidden = !i; next.hidden = i === n - 1; note.innerHTML = `${i ? `<b>${all[i].alt}</b> ` : ''}${tt`${i + 1} из ${n}`}`; };
  for (const e of ['touchstart', 'pointerenter', 'focus']) box.addEventListener(e, () => load(at + 1), { passive: true });
  box.addEventListener('scroll', look, { passive: true }); prev.onclick = () => go(at - 1); next.onclick = () => go(at + 1); look();
}

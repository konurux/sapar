// Языки: русский исходный, остальные в lang-xx.js. Ключ перевода — русская строка, {0} {1} — то, что в неё подставляется.
export const LANGS = { ru: 'Русский', ky: 'Кыргызча', en: 'English' };
const page = globalThis.document, own = () => { try { return localStorage.getItem('sapar.lang'); } catch { return null; } };
export const LANG = globalThis.SAPAR_LANG || page?.documentElement.lang || 'ru';
export const pack = LANG === 'ru' ? { ui: {} } : (await import(`./lang-${LANG}.js`)).default;
export const VOICE = { ru: 'ru-RU', ky: 'ky-KG', en: 'en-US' }[LANG], LOC = { ru: 'ru', ky: 'ru', en: 'en-GB' }[LANG];
const miss = globalThis.saparMiss = new Set(), find = k => { k = k.replace(/\u00a0/g, ' '); const v = pack.ui[k]; if (v === undefined && LANG !== 'ru') miss.add(k); return v; };
export const tt = (s, ...v) => { const k = s.reduce((a, x, i) => a + (i ? `{${i - 1}}` : '') + x, '').replace(/\u00a0/g, ' '); return (find(k) ?? s.reduce((a, x, i) => a + (i ? `{${i - 1}}` : '') + x, '')).replace(/\{(\d)\}/g, (_, i) => v[i]); };
export const tr = k => (k && find(k)) ?? k;
export const lc = s => s && s[0].toLowerCase() + s.slice(1);
export const dec = n => LANG === 'en' ? String(n) : String(n).replace('.', ',');
const MON = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'], DAY = ['жек', 'дүй', 'шей', 'шар', 'бей', 'жум', 'ишм'], zone = { timeZone: 'Asia/Bishkek' };
export const dayMonth = x => { const d = new Date(x); return LANG === 'ky' ? `${d.getDate()}-${MON[d.getMonth()]}` : d.toLocaleDateString(LOC, { day: 'numeric', month: 'long' }); };
export const monthOf = d => { const s = LANG === 'ky' ? MON[d.getMonth()] : d.toLocaleDateString(LOC, { month: 'long' }); return s[0].toUpperCase() + s.slice(1); };
export const weekday = d => LANG === 'ky' ? DAY[['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(d.toLocaleDateString('en-US', { ...zone, weekday: 'short' }))] : d.toLocaleDateString(LOC, { ...zone, weekday: 'short' });
export function setLang(v) { try { localStorage.setItem('sapar.lang', v); } catch { } location.reload(); }

// Готовый текст в html страниц переводим один раз, до показа
if (page && LANG !== 'ru') {
  const RU = /[а-яё]/i, swap = s => { const k = s.trim(); return RU.test(k) ? s.replace(k, () => tr(k)) : s; }, w = page.createTreeWalker(page.documentElement, 4);
  while (w.nextNode()) { const n = w.currentNode; if (!/^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName) && RU.test(n.data)) n.data = swap(n.data); }
  for (const e of page.querySelectorAll('[aria-label],[placeholder],[alt],meta[name=description]')) for (const a of ['aria-label', 'placeholder', 'alt', 'content']) if (RU.test(e.getAttribute(a) || '')) e.setAttribute(a, swap(e.getAttribute(a)));
}
page?.documentElement.classList.remove('tr');

// Кнопка языка в шапке каждой страницы
const head = page?.querySelector('header');
if (head) {
  const b = page.createElement('button'), label = 'Тил, Язык, Language';
  b.type = 'button'; b.id = 'lang'; b.setAttribute('aria-label', label); b.innerHTML = `<span><svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><ellipse cx="12" cy="12" rx="4" ry="9"/></svg></span>`; head.append(b);
  const d = page.createElement('dialog'); d.id = 'langs'; d.setAttribute('aria-label', label);
  d.innerHTML = Object.entries(LANGS).map(([k, n]) => `<button type="button" lang="${k}" value="${k}" aria-pressed="${k === LANG}">${n}</button>`).join('');
  page.body.append(d); b.onclick = () => d.showModal();
  d.onclick = e => { const v = e.target.closest('button')?.value; if (v && v !== LANG) setLang(v); else d.close(); };
}

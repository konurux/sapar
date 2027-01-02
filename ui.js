// Общее для всех страниц: шапка, сообщения, строки мест, сохранение
import { tt, LANG, LANGS, setLang } from './i18n.js';
import { icon } from './icons.js';
import { PLACES, isSaved, toggleSaved } from './places.js';
import { src } from './winter.js';
import { shut } from './fresh.js';
export { icon };
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], wait = ms => new Promise(r => setTimeout(r, ms));
export const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const suns = (r = document) => $$('[data-sun]', r).forEach(e => { if (e.dataset.on !== e.dataset.sun) { e.innerHTML = SAPAR[e.dataset.sun]; e.dataset.on = e.dataset.sun; } });
let sayT; export function say(t, n = 2600, act) { clearTimeout(sayT); $('#say').textContent = t; if (act) { const a = document.createElement('a'); [a.href, a.textContent] = act; $('#say').append(a); } $('#say').classList.add('on'); sayT = setTimeout(() => $('#say').classList.remove('on'), n); }
export const saveBtn = p => `<button type="button" class="save" data-id="${p.id}" aria-pressed="${isSaved(p.id)}" aria-label="${tt`Сохранить: ${p.name}`}">${icon('save')}</button>`;
export const sum = n => `<p class="sum">${tt`${n} км`.replace(/^([\d\s.,]+)(.*)$/, '$1<small>$2</small>')}</p>`;
export const row = (p, sub, act) => `<div class="row"><a href="place.html#${p.id}"><img src="${src(p.id, 's/')}" alt="" loading="lazy"><span><b>${p.name}</b><span>${shut(p.id) ? `<b class="no">${tt`Закрыто`}</b> ` : ''}${sub || p.cat + ', ' + p.dist}</span></span></a>${act ?? saveBtn(p)}</div>`;
export const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export function clearable(input) { // крестик в поле: стирает запрос и оставляет клавиатуру
  const b = document.createElement('button'); b.type = 'button'; b.className = 'wipe'; b.setAttribute('aria-label', tt`Стереть запрос`); b.innerHTML = icon('x', 20); input.after(b);
  const show = () => { b.hidden = !input.value; }; input.addEventListener('input', show); b.onclick = e => { e.preventDefault(); input.value = ''; input.dispatchEvent(new Event('input', { bubbles: true })); input.focus(); }; show(); return show;
}
export function repaint() { $$('.save[data-id]').forEach(b => b.setAttribute('aria-pressed', isSaved(b.dataset.id))); }
document.addEventListener('click', e => {
  const b = e.target.closest('.save[data-id]'); if (!b) return;
  const on = toggleSaved(b.dataset.id); repaint(); b.classList.toggle('pop', on); on && location.hash !== '#saved' ? say(tt`Сохранено`, 5000, ['me.html#saved', tt`Открыть список`]) : say(on ? tt`Сохранено` : tt`Убрано из сохранённого`); dispatchEvent(new CustomEvent('saved'));
});
export async function share(title, url = location.href) {
  if (navigator.share) { try { await navigator.share({ title, url }); } catch { } return; }
  try { await navigator.clipboard.writeText(url); say(tt`Ссылка скопирована`); } catch { say(tt`Скопируйте ссылку из адресной строки`); }
}
export const back = () => { if (history.length > 1 && document.referrer.startsWith(location.origin)) history.back(); else location.href = 'index.html'; };
$$('[data-back]').forEach(b => b.onclick = back);
addEventListener('pageshow', e => { if (e.persisted) repaint(); });
suns();
import('./awards.js').then(m => m.watch()).catch(() => { });

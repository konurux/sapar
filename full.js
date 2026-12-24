// Карта на весь экран: кнопка в углу, закрывается ей же, кнопкой «Назад» на телефоне или Esc
import { tt } from './i18n.js';
import { icon } from './icons.js';
export function fullMap(map, box, { host = box, onChange } = {}) {
  const b = document.createElement('button'); let on = false; b.type = 'button'; b.className = 'grow'; box.append(b);
  const paint = () => { b.innerHTML = icon(on ? 'shrink' : 'grow', 24); b.setAttribute('aria-label', on ? tt`Свернуть карту` : tt`Карта на весь экран`); b.setAttribute('aria-expanded', on); };
  const put = v => { // в полном экране карта двигается одним пальцем
    if (on === v) return; on = v; host.classList.toggle('full', v); document.documentElement.classList.toggle('still', v); paint(); map.resize();
    if (matchMedia('(pointer: coarse)').matches && host === box) map.cooperativeGestures?.[v ? 'disable' : 'enable'](); onChange?.(v);
  };
  const close = () => { if (!on) return; if (history.state?.full) history.back(); else put(false); };
  b.onclick = () => { if (on) return close(); history.pushState({ full: 1 }, ''); put(true); };
  addEventListener('popstate', () => { if (!history.state?.full) put(false); }); addEventListener('keydown', e => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) close(); });
  if (history.state?.full) history.replaceState(null, ''); paint(); return { open: () => on || b.click(), close, get on() { return on; } };
}

// Подключается в <head>, чтобы тёмная тема не мигала белым
(() => { const r = document.documentElement, l = (navigator.language || 'ru').slice(0, 2); let g; try { g = localStorage.getItem('sapar.lang'); } catch { }
  r.lang = ['ru', 'ky', 'en'].includes(g) ? g : l === 'ky' ? 'ky' : ['ru', 'uk', 'be', 'kk', 'uz', 'tg'].includes(l) ? 'ru' : 'en';
  if (r.lang !== 'ru') { r.classList.add('tr'); setTimeout(() => r.classList.remove('tr'), 3000); } })();
(() => { let t = 'light'; try { t = localStorage.getItem('sapar.theme') || 'light'; } catch { } const m = matchMedia('(prefers-color-scheme: dark)');
  const set = () => { const d = t === 'dark' || (t === 'auto' && m.matches); document.documentElement.dataset.theme = d ? 'dark' : 'light'; document.querySelector('meta[name=theme-color]')?.setAttribute('content', d ? '#0B1F33' : '#E8EFF1'); };
  window.setTheme = v => { t = v; try { localStorage.setItem('sapar.theme', v); } catch { } set(); }; window.getTheme = () => t; m.addEventListener('change', set); set(); })();

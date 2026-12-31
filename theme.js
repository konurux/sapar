// Подключается в <head>, чтобы тёмная тема не мигала белым
(() => { const r = document.documentElement, l = (navigator.language || 'ru').slice(0, 2); let g; try { g = localStorage.getItem('sapar.lang'); } catch { }
  r.lang = ['ru', 'ky', 'en'].includes(g) ? g : l === 'ky' ? 'ky' : ['ru', 'uk', 'be', 'kk', 'uz', 'tg'].includes(l) ? 'ru' : 'en';
  if (r.lang !== 'ru') { r.classList.add('tr'); setTimeout(() => r.classList.remove('tr'), 3000); } })();
(() => { let t = 'light'; try { t = localStorage.getItem('sapar.theme') || 'light'; } catch { } const m = matchMedia('(prefers-color-scheme: dark)');
  const set = () => { const d = t === 'dark' || (t === 'auto' && m.matches); document.documentElement.dataset.theme = d ? 'dark' : 'light'; document.querySelector('meta[name=theme-color]')?.setAttribute('content', d ? '#081733' : '#E1ECF9'); };
  window.setTheme = v => { t = v; try { localStorage.setItem('sapar.theme', v); } catch { } set(); }; window.getTheme = () => t; m.addEventListener('change', set); set(); })();
// Сразу после публикации браузер может смешать старые и новые файлы, и страница останется пустой.
// Страница не собралась: берём свежие файлы и открываем её заново, не больше двух раз. Не помогло: говорим об этом и даём кнопку.
// Ошибка позже, когда страница уже работает: открываем заново, только если какой-то файл и правда устарел
(() => { let busy = false, built = false; const home = new URL('.', document.currentScript.src).href, own = u => u && u.startsWith(home), here = location.href.split('#')[0];
  addEventListener('DOMContentLoaded', () => { built = true; });
  const note = () => { const T = { ru: ['Страница не загрузилась до конца.', 'Обновить'], en: ['The page did not load fully.', 'Reload'], ky: ['Барак толук жүктөлгөн жок.', 'Жаңылоо'] }[document.documentElement.lang] || [], show = () => { const d = document.createElement('div'), b = document.createElement('button'); d.id = 'mend'; d.setAttribute('role', 'alert'); d.style.cssText = 'position:fixed;left:16px;right:16px;top:84px;z-index:99;max-width:420px;margin:auto;padding:16px;border-radius:16px;background:#fff;color:#0c1b45;box-shadow:0 6px 24px #0c1b4533;display:flex;gap:12px;align-items:center;justify-content:space-between'; b.style.cssText = 'padding:10px 16px;border:0;border-radius:12px;background:#1f45b0;color:#fff;font:inherit;font-weight:700'; d.textContent = T[0]; b.textContent = T[1]; b.onclick = () => { try { sessionStorage.removeItem('sapar.mend'); } catch { } location.reload(); }; d.append(b); document.body.append(d); }; document.body ? show() : addEventListener('DOMContentLoaded', show); };
  addEventListener('error', async e => {
    const lost = e.target?.tagName === 'SCRIPT' && own(e.target.src), broken = lost || !built;
    if (busy || !lost && (!e.message || !own(e.filename)) || !broken && performance.now() > 20000) return; busy = true;
    try {
      let m = {}; try { m = JSON.parse(sessionStorage.getItem('sapar.mend')) || {}; } catch { } if (!(Date.now() - m.t < 120000)) m = { n: 0 };
      if (navigator.onLine === false || m.n >= (broken ? 2 : 1)) { if (broken) note(); return; }
      if (m.n) await new Promise(ok => setTimeout(ok, 2500)); // серверы могли ещё не договориться, какая версия новая
      const links = [...document.querySelectorAll('link[rel=modulepreload],link[rel=stylesheet],script[src]')].map(x => x.href || x.src), all = new Set([here, ...links, ...performance.getEntriesByType('resource').map(x => x.name)].map(u => u.split('#')[0]).filter(u => own(u) && (u === here || /\.(js|css)$/.test(u))));
      const read = async (u, cache) => { const r = await fetch(u, { cache }); if (!r.ok) throw 0; return r.text(); };
      const old = await Promise.all([...all].map(async u => { const a = broken ? '' : await read(u, 'force-cache'); return a !== await read(u, 'reload'); }));
      if (broken || old.includes(true)) { sessionStorage.setItem('sapar.mend', JSON.stringify({ t: Date.now(), n: m.n + 1 })); location.reload(); }
    } catch { if (broken) note(); }
  }, true); })();

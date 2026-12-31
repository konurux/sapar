// Подключается в <head>, чтобы тёмная тема не мигала белым
(() => { const r = document.documentElement, l = (navigator.language || 'ru').slice(0, 2); let g; try { g = localStorage.getItem('sapar.lang'); } catch { }
  r.lang = ['ru', 'ky', 'en'].includes(g) ? g : l === 'ky' ? 'ky' : ['ru', 'uk', 'be', 'kk', 'uz', 'tg'].includes(l) ? 'ru' : 'en';
  if (r.lang !== 'ru') { r.classList.add('tr'); setTimeout(() => r.classList.remove('tr'), 3000); } })();
(() => { let t = 'light'; try { t = localStorage.getItem('sapar.theme') || 'light'; } catch { } const m = matchMedia('(prefers-color-scheme: dark)');
  const set = () => { const d = t === 'dark' || (t === 'auto' && m.matches); document.documentElement.dataset.theme = d ? 'dark' : 'light'; document.querySelector('meta[name=theme-color]')?.setAttribute('content', d ? '#081733' : '#E1ECF9'); };
  window.setTheme = v => { t = v; try { localStorage.setItem('sapar.theme', v); } catch { } set(); }; window.getTheme = () => t; m.addEventListener('change', set); set(); })();
// Сразу после публикации браузер без запаса сайта может смешать старые и новые файлы, и страница останется пустой.
// При ошибке в коде сверяем файлы с сервером: если какой-то устарел, берём свежие и один раз открываем страницу заново
(() => { let busy = false; const home = new URL('.', document.currentScript.src).href, own = u => u && u.startsWith(home);
  addEventListener('error', async e => {
    if (busy || !e.message || !own(e.filename) || performance.now() > 20000 || navigator.onLine === false) return; busy = true;
    try {
      if (Date.now() - (+sessionStorage.getItem('sapar.mend') || 0) < 120000) return;
      const links = [...document.querySelectorAll('link[rel=modulepreload],link[rel=stylesheet],script[src]')].map(x => x.href || x.src), all = new Set([location.href, ...links, ...performance.getEntriesByType('resource').map(x => x.name)].map(u => u.split('#')[0]).filter(u => own(u) && (u === location.href.split('#')[0] || /\.(js|css)$/.test(u))));
      const read = async (u, cache) => { const r = await fetch(u, { cache }); if (!r.ok) throw 0; return r.text(); };
      const old = await Promise.all([...all].map(async u => { const a = await read(u, 'force-cache'); return a !== await read(u, 'reload'); }));
      if (old.includes(true)) { sessionStorage.setItem('sapar.mend', Date.now()); location.reload(); }
    } catch { }
  }); })();

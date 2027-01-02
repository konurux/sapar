// Узнавание места по фото прямо в браузере: снимок никуда не отправляется.
// 1) координаты из файла снимка, 2) нейросеть DINOv2-small (Meta, Apache 2.0) сравнивает его с образцами.
import { PLACES } from './places.js';
import { news } from './fresh.js';
import { get, set as put, seen } from './store.js';
const LIB = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js', MODEL = 'Xenova/dinov2-small';
let ready, refs, tell = () => { };
export function load(onPart = () => { }) {
  tell = onPart; return ready ||= inWorker().catch(e => { console.warn('Отдельный поток недоступен:', e); return here(); }).catch(e => { ready = null; throw e; });
}
function inWorker() {
  return new Promise((ok, no) => {
    const w = new Worker('recog-worker.js', { type: 'module' }), jobs = new Map(); let n = 0;
    w.onerror = e => { w.terminate(); no(e.message || 'worker'); };
    w.onmessage = ({ data: m }) => { if (m.part) tell(m.part); else if (m.ready) ok((px, wd, h) => new Promise((a, b) => { jobs.set(++n, [a, b]); w.postMessage({ id: n, px, w: wd, h }, [px.buffer]); })); else if (m.id) { const [a, b] = jobs.get(m.id); jobs.delete(m.id); m.v ? a(m.v) : b(new Error(m.fail)); } else { w.terminate(); no(m.fail); } };
    w.postMessage({ lib: LIB, model: MODEL });
  });
}
async function here() {
  const { pipeline, RawImage } = await import(LIB), size = {};
  const run = await pipeline('image-feature-extraction', MODEL, { dtype: 'q8', device: 'wasm', progress_callback: e => { if (e.status === 'progress' && e.total > 1e6) { size[e.file] = [e.loaded, e.total]; const v = Object.values(size); tell(v.reduce((a, x) => a + x[0], 0) / v.reduce((a, x) => a + x[1], 0)); } } });
  return async (px, w, h) => { const t = await run(new RawImage(px, w, h, 4).rgb()); return Float32Array.from(t.data.slice(0, t.dims.at(-1))); };
}
export async function embed(canvas) {
  const run = await load(tell), c = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height), v = await run(c.data, c.width, c.height), n = Math.hypot(...v); return v.map(x => x / n);
}
export function toCanvas(img, max = 640) { const w = img.naturalWidth || img.videoWidth || img.width, h = img.naturalHeight || img.videoHeight || img.height, k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, c.width, c.height); return c; }
// Насколько снимок похож на образцы каждого места: среднее по двум самым близким
export function rank(v, set) {
  const by = {}; set.ids.forEach((id, i) => { let s = 0, n = 0; for (let k = 0; k < set.dim; k++) { const r = set.data[i * set.dim + k]; s += v[k] * r; n += r * r; } (by[id] ||= []).push(s / Math.sqrt(n)); });
  return Object.entries(by).map(([id, a]) => { a.sort((x, y) => y - x); return { id, score: (a[0] + (a[1] ?? a[0])) / 2 }; }).sort((a, b) => b.score - a.score);
}
// Решение. Уверенный ответ даём, только когда сошлись похожесть и обученные веса (set.lin). ok(id): возможно ли это место отсюда.
// Места, где образцов мало (их нет в весах) или которые легко спутать (set.soft), можно предложить, но не утверждать
export function decide(v, set, ok = () => true) {
  const like = rank(v, set), raw = Object.fromEntries(like.map(x => [x.id, x.score])), { ids, w, k, b } = set.lin;
  const sum = ids.map((id, c) => { let s = 0; for (let i = 0; i < set.dim; i++) s += v[i] * w[c * set.dim + i]; return { id, score: s * k[c] + b[c] + raw[id] }; }).filter(x => x.id === 'other' || ok(x.id)).sort((a, b) => b.score - a.score), [one, two] = sum;
  const list = like.filter(x => x.id !== 'other' && ok(x.id) && x.score >= set.maybe).map(x => x.id), rival = like.find(x => !ids.includes(x.id) && ok(x.id));
  const sure = one.id !== 'other' && !set.soft?.includes(one.id) && one.score >= set.pass[0] && (!two || one.score - two.score >= set.pass[1]) && !(rival?.score > raw[one.id]);
  return { sure, list: sure ? [one.id, ...list.filter(x => x !== one.id)] : list };
}
const bytes = s => Int8Array.from(atob(s), c => c.charCodeAt(0)), KM = 45; // дальше 45 км место в кадр не попадёт
/* Что на снимке. at: где стоит человек или координаты из файла, acc: их точность в метрах.
   Ответ: { how: 'at' | 'look' | 'far' | '', id, list }. Модель не грузим, если хватает координат */
export async function whatIs(canvas, at, acc = 0, onPart) {
  const near = at && PLACES.filter(p => far(at, p.at) <= KM + acc / 1000).map(p => p.id), here = at ? around(at, acc) : []; if (near && !near.length) return { how: 'far', id: null, list: [] }; if (here.length === 1) return { how: 'at', id: here[0], list: [] };
  let g; try {
    await load(onPart); onPart?.(2); refs ||= fetch('refs.json', { cache: 'no-cache' }).then(r => r.json()).then(j => ({ ...j, data: bytes(j.data), lin: { ...j.lin, w: bytes(j.lin.w) } })).catch(e => { refs = null; throw e; });
    g = decide(await embed(toCanvas(canvas, 448)), await refs, id => !near || near.includes(id));
  } catch (e) { if (!here.length) throw e; console.warn('Без модели, только по координатам:', e); g = { sure: false, list: [] }; }
  // Рядом несколько мест: снимок помогает выбрать, какое из них в кадре
  if (g.sure) return { how: 'look', id: g.list[0], list: g.list.slice(1, 3) };
  if (here.length) { const best = g.list.find(x => here.includes(x)) || here[0]; return { how: 'at', id: best, list: here.filter(x => x !== best).slice(0, 3) }; }
  return { how: '', id: null, list: g.list.slice(0, 3) };
}
// Узнанный снимок остаётся на устройстве: в дневнике и среди прошлых фото
export function keep(canvas, id) { seen(id, 'photo'); put('shots', [{ id, img: toCanvas(canvas, 360).toDataURL('image/jpeg', .7), t: Date.now() }, ...get('shots', [])].slice(0, 8)); }
// Уменьшенная копия для разговора с Акылом
export function small(canvas) { const c = toCanvas(canvas, 300); return { src: c.toDataURL('image/jpeg', .7), w: c.width, h: c.height }; }
// Широта и долгота из EXIF (JPEG)
export async function gps(file) {
  try {
    const d = new DataView(await file.slice(0, 262144).arrayBuffer()); if (d.getUint16(0) !== 0xFFD8) return null;
    for (let p = 2; p < d.byteLength - 12;) {
      const m = d.getUint16(p), len = d.getUint16(p + 2);
      if (m === 0xFFE1 && d.getUint32(p + 4) === 0x45786966) {
        const b = p + 10, le = d.getUint16(b) === 0x4949, u16 = o => d.getUint16(b + o, le), u32 = o => d.getUint32(b + o, le), tags = o => Object.fromEntries(Array.from({ length: u16(o) }, (_, i) => [u16(o + 2 + i * 12), o + 2 + i * 12]));
        const g = tags(u32(4))[0x8825]; if (!g) return null; const t = tags(u32(g + 8)), dms = x => { const o = u32(t[x] + 8), v = i => u32(o + i * 8) / (u32(o + i * 8 + 4) || 1); return v(0) + v(1) / 60 + v(2) / 3600; }, ref = x => String.fromCharCode(d.getUint8(b + t[x] + 8));
        if (!t[2] || !t[4]) return null; const at = [dms(4) * (ref(3) === 'W' ? -1 : 1), dms(2) * (ref(1) === 'S' ? -1 : 1)]; return at.every(Number.isFinite) && (at[0] || at[1]) ? at : null;
      }
      if ((m & 0xFF00) !== 0xFF00) return null; p += 2 + len;
    }
  } catch { } return null;
}
const REACH = { issykkul: 25, sonkul: 18, alaarcha: 12, jetioguz: 8, skazka: 4, tashrabat: 5, burana: 3, sulayman: 2, bazaar: .8, museum: .4, karakol: 4, sarychelek: 8, arslanbob: 9, kolsuu: 8, altynarashan: 6, tulparkul: 6, toktogul: 16, uzgen: 2, suusamyr: 16, semenov: 9, barskoon: 7, chonkemin: 12, petro: 1.2, finearts: 0.35, manas: 0.12, philharmonic: 0.2, oak: 0.2, victory: 0.15, opera: 0.12, mosque: 0.2, panfilov: 0.2, erkindik: 0.35, frunze: 0.08, cathedral: 0.15, circus: 0.12, alamedin: 0.3, dordoy: 1, atabeyit: 0.6, boom: 6, balykchy: 5, tamchy: 3, ruhordo: 0.5, pristan: 1.5, trinity: 0.2, karakolgorge: 5, alakul: 3, santash: 1.5, bokonbaevo: 4, cholpon: 4, saltlake: 2, manasordo: 2, beshtash: 4, madygen: 10, tamgatash: 1.5, kajisay: 4, bosteri: 3, malbazaar: .8, juuku: 8, issykata: 7, alamedingorge: 7, kegety: 8, belogorka: 2.5, tokmok: 5, koltor: 2.5, chunkurchak: 5, les: 4, konorchek: 3, orlovka: 3, kashkasuu: 3, karashoro: 5, dangi: 3, alay: 9, rotfront: 3, suyab: 2.5, shamshy: 6, tuyuk: 7, balastan: .5 };
export const far = (a, b) => { const r = Math.PI / 180, x = (b[0] - a[0]) * r * Math.cos((a[1] + b[1]) / 2 * r), y = (b[1] - a[1]) * r; return 6371 * Math.hypot(x, y); };
for (const n of news) REACH[n.id] = ['Горы', 'Озёра', 'Каньоны'].includes(n.cat) ? 4 : ['Города', 'Пляжи'].includes(n.cat) ? 3 : .6;
// Места, в границах которых стоит человек. Точность сигнала расширяет границы, но не больше чем на 300 м
export const around = (at, acc = 0) => PLACES.map(p => [p.id, far(at, p.at) / (REACH[p.id] + Math.min(acc, 300) / 1000)]).filter(x => x[1] <= 1).sort((a, b) => a[1] - b[1]).map(x => x[0]);

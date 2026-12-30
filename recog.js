// Узнавание места по фото прямо в браузере: снимок никуда не отправляется.
// 1) координаты из файла снимка, 2) нейросеть DINOv2-small (Meta, Apache 2.0) сравнивает его с образцами.
import { PLACES } from './places.js';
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
export async function guess(canvas) {
  refs ||= fetch('refs.json').then(r => r.json()).then(j => ({ ...j, data: Int8Array.from(atob(j.data), c => c.charCodeAt(0)) })).catch(e => { refs = null; throw e; });
  const set = await refs, r = rank(await embed(canvas), set), top = r[0], gap = top.score - r[1].score;
  return { list: r, sure: top.id !== 'other' && top.score >= set.sure[0] && gap >= set.sure[1], maybe: top.score >= set.maybe };
}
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
const REACH = { issykkul: 25, sonkul: 18, alaarcha: 12, jetioguz: 8, skazka: 4, tashrabat: 5, burana: 3, sulayman: 2, bazaar: .8, museum: .4, karakol: 4, sarychelek: 8, arslanbob: 9, kolsuu: 8, altynarashan: 6, tulparkul: 6, toktogul: 16, uzgen: 2, suusamyr: 16, semenov: 9, barskoon: 7, chonkemin: 12, petro: 1.2, finearts: 0.35, manas: 0.12, philharmonic: 0.2, oak: 0.2, victory: 0.15, opera: 0.12, mosque: 0.2, panfilov: 0.2, erkindik: 0.35, frunze: 0.08, cathedral: 0.15, circus: 0.12, alamedin: 0.3, dordoy: 1, atabeyit: 0.6, boom: 6, balykchy: 5, tamchy: 3, ruhordo: 0.5, pristan: 1.5, trinity: 0.2, karakolgorge: 5, alakul: 3, santash: 1.5, bokonbaevo: 4, cholpon: 4, saltlake: 2, manasordo: 2, beshtash: 4, madygen: 10, tamgatash: 1.5, kajisay: 4, bosteri: 3, malbazaar: .8, juuku: 8 };
export const far = (a, b) => { const r = Math.PI / 180, x = (b[0] - a[0]) * r * Math.cos((a[1] + b[1]) / 2 * r), y = (b[1] - a[1]) * r; return 6371 * Math.hypot(x, y); };
export const placeAt = at => PLACES.map(p => ({ p, km: far(at, p.at) })).filter(x => x.km <= REACH[x.p.id]).sort((a, b) => a.km / REACH[a.p.id] - b.km / REACH[b.p.id])[0]?.p;

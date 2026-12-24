// Нейросеть работает здесь, в отдельном потоке, чтобы экран не замирал
let run, RawImage;
onmessage = async ({ data: m }) => {
  try {
    if (m.lib) {
      const t = await import(m.lib), size = {}; RawImage = t.RawImage;
      run = await t.pipeline('image-feature-extraction', m.model, { dtype: 'q8', device: 'wasm', progress_callback: e => { if (e.status === 'progress' && e.total > 1e6) { size[e.file] = [e.loaded, e.total]; const v = Object.values(size); postMessage({ part: v.reduce((a, x) => a + x[0], 0) / v.reduce((a, x) => a + x[1], 0) }); } } });
      postMessage({ ready: true });
    } else { const t = await run(new RawImage(m.px, m.w, m.h, 4).rgb()); postMessage({ id: m.id, v: Float32Array.from(t.data.slice(0, t.dims.at(-1))) }); }
  } catch (e) { postMessage({ id: m.id, fail: String(e) }); }
};

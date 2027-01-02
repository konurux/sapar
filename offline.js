// Запас для поездки: страницы, фото и карта страны, у мест гида подробнее
import { PLACES } from './places.js';
import { WINTER } from './winter.js';
import { allPhotos } from './fresh.js';
const x = (lon, z) => Math.floor((lon + 180) / 360 * 2 ** z), y = (lat, z) => Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * 2 ** z);
export async function saveOffline(step) {
  const T = new Set(), add = (z, a, b) => T.add(z + '/' + a + '/' + b);
  for (let z = 0; z <= 8; z++) for (let a = x(69.2, z); a <= x(80.3, z); a++) for (let b = y(43.4, z); b <= y(39.1, z); b++) add(z, a, b);
  for (const p of PLACES) for (let z = 9; z <= 11; z++) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) add(z, x(p.at[0], z) + i, y(p.at[1], z) + j);
  const style = await (await fetch('https://tiles.openfreemap.org/styles/positron')).json(), src = Object.values(style.sources).find(s => s.type === 'vector'), tj = src.tiles ? src : await (await fetch(src.url)).json(), fonts = [...new Set(style.layers.flatMap(l => l.layout?.['text-font'] ? [l.layout['text-font'].join(',')] : []))];
  const urls = [...['index', 'map', 'place', 'route', 'ask', 'photo', 'me', 'pick', 'pass', 'live', 'tools', 'round', 'places'].map(n => n + '.html'), ...PLACES.filter(p => !p.own).flatMap(p => [`img/${p.id}.webp`, `img/s/${p.id}.webp`, `img/p/${p.id}.webp`]), ...Object.keys(WINTER).flatMap(id => [`img/${id}-w.webp`, `img/s/${id}-w.webp`, `img/p/${id}-w.webp`]), 'img/s/shyrdak.webp', ...'nur party surprise way round play lake-map lake progress locate nav full i18n lang-en lang-ky app home place route-page ask photo me brain guide places roads trip store ui icons weather recog offline map-style route sapar theme pick pass live tools along stamps sun phrases start awards transit cost tripcard near arrive stay list recog-worker'.split(' ').map(n => n + '.js'), 'site.css', 'style.css', 'sapar.css', 'icon.svg', 'manifest.webmanifest', 'refs.json', ...allPhotos(),
    ...fonts.flatMap(f => ['0-255', '256-511', '1024-1279'].map(r => style.glyphs.replace('{fontstack}', encodeURIComponent(f)).replace('{range}', r))), ...['.json', '.png', '@2x.json', '@2x.png'].map(e => (Array.isArray(style.sprite) ? style.sprite[0].url : style.sprite) + e),
    ...[...T].flatMap(t => { const [z, a, b] = t.split('/'); return [tj.tiles[0].replace('{z}', z).replace('{x}', a).replace('{y}', b), `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${t}.png`]; })];
  let i = 0, done = 0, bad = 0, bytes = 0; const work = async () => { while (i < urls.length) { const u = urls[i++]; try { const r = await fetch(u), n = (await r.arrayBuffer()).byteLength; r.ok ? bytes += n : bad++; } catch { bad++; } step(++done / urls.length); } };
  await Promise.all(Array.from({ length: 8 }, work)); return { bytes, bad, all: urls.length };
}

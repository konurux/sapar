// Карта «Сапара»: основа OpenFreeMap (данные OpenStreetMap), наши цвета, русские подписи и рельеф.
import { tt, LANG } from './i18n.js';
// Библиотека карты тяжёлая, поэтому грузится отдельно и не задерживает страницу
const GL = 'https://cdn.jsdelivr.net/npm/maplibre-gl@6.23.1/dist/maplibre-gl'; let gl;
export const maps = () => gl ||= Promise.all([import(GL + '.mjs'), new Promise(ok => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = GL + '.css'; l.onload = l.onerror = ok; document.head.prepend(l); })]).then(r => r[0], e => { gl = null; throw e; });
export const RATIO = Math.min(devicePixelRatio || 1, 2); // на экранах 3x разницы не видно, а рисовать вдвое меньше
const DEM = { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 13, encoding: 'terrarium',
  attribution: tt`Рельеф:` + ' <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener">Mapzen, USGS, NOAA</a>' };
const PAINT = [ // какие слои красим: [шаблон имени, тип, свойство, цвет]
  [/^background$/, 'background', 'background-color', '#F4F6EF'], [/^water$/, 'fill', 'fill-color', '#7FB2F0'], [/^waterway$/, 'line', 'line-color', '#8FBBF0'],
  [/^park$/, 'fill', 'fill-color', '#E3EDD9'], [/^landcover_wood$/, 'fill', 'fill-color', '#CFE3D2'], [/^landcover_glacier$/, 'fill', 'fill-color', '#FFFFFF'],
  [/^landuse_residential$/, 'fill', 'fill-color', '#E9E6DF'], [/^highway_(major|motorway)(_bridge)?_casing$/, 'line', 'line-color', '#E08F66'],
  [/^highway_(major|motorway)(_bridge)?_inner$/, 'line', 'line-color', '#FFD0B5'], [/^highway_(major|motorway)_subtle$/, 'line', 'line-color', '#EBA27E'],
  [/^boundary_2$/, 'line', 'line-color', '#7F8C96'], [/^boundary_3$/, 'line', 'line-color', '#BCC5CB']];

const NIGHT = [
  [/^background$/, 'background', 'background-color', '#17263A'], [/^water$/, 'fill', 'fill-color', '#23509F'], [/^waterway$/, 'line', 'line-color', '#2F5FB3'],
  [/^park$/, 'fill', 'fill-color', '#22332E'], [/^landcover_wood$/, 'fill', 'fill-color', '#243A30'], [/^landcover_glacier$/, 'fill', 'fill-color', '#5C6B75'],
  [/^landuse_residential$/, 'fill', 'fill-color', '#2A3439'], [/^highway_(major|motorway)(_bridge)?_casing$/, 'line', 'line-color', '#6B5130'],
  [/^highway_(major|motorway)(_bridge)?_inner$/, 'line', 'line-color', '#B8863F'], [/^highway_(major|motorway)_subtle$/, 'line', 'line-color', '#8F6A35'], [/^highway_(minor|path)/, 'line', 'line-color', '#3A474E'], [/^building/, 'fill', 'fill-color', '#303C42'], [/^tunnel_motorway/, 'line', 'line-color', '#6B5130'],
  [/^boundary_2$/, 'line', 'line-color', '#8FA0AC'], [/^boundary_3$/, 'line', 'line-color', '#43525B']];
export const isDark = () => document.documentElement.dataset.theme === 'dark';

export async function sapStyle({ route, terrain = true, streets = false, dark = isDark() } = {}) {
  const r = await fetch('https://tiles.openfreemap.org/styles/positron'); if (!r.ok) throw new Error('style ' + r.status);
  const s = await r.json();
  s.layers = s.layers.filter(l => !/shield|railway|aeroway|airport|label_state|label_other/.test(l.id) && (streets || !/highway-name/.test(l.id)));
  for (const l of s.layers) {
    for (const [re, type, prop, color] of dark ? NIGHT : PAINT) if (re.test(l.id) && l.type === type) l.paint = { ...l.paint, [prop]: color };
    if (l.type === 'symbol' && l.layout?.['text-field']) {
      l.layout['text-field'] = ['let', 'n', ['coalesce', ['get', 'name:' + LANG], ...(LANG === 'ky' ? [['get', 'name:ru']] : []), ['get', 'name:latin'], ['get', 'name']], ['match', ['var', 'n'], ['Киргизия', 'Киргизстан'], 'Кыргызстан', ['var', 'n']]];
      l.paint = { ...l.paint, 'text-color': dark ? (/water/.test(l.id) ? '#8CC4E6' : '#DCE4E9') : /water/.test(l.id) ? '#2F6F9B' : /country/.test(l.id) ? '#5A6772' : '#17212B', 'text-halo-color': dark ? 'rgba(18,27,32,.9)' : 'rgba(255,255,255,.9)', 'text-halo-width': 1.6, 'text-halo-blur': 0 };
    }
  }
  if (streets) for (const l of s.layers) if (/highway-name/.test(l.id)) l.layout = { ...l.layout, 'text-size': 14 };
  { const n = streets && s.layers.find(l => /highway-name/.test(l.id)); if (n) s.layers.push({ id: 'house', type: 'symbol', source: n.source, 'source-layer': 'housenumber', minzoom: 16, layout: { 'text-field': ['get', 'housenumber'], 'text-font': n.layout['text-font'], 'text-size': 12 }, paint: { 'text-color': dark ? '#A9B7C6' : '#66738C' } }); }
  if (terrain) s.sources.dem = DEM;
  s.sources.shade = terrain ? { ...DEM, attribution: '' } : { ...DEM, tileSize: 512 };
  if (route) s.sources.route = { type: 'geojson', lineMetrics: true, data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: route } } };
  const at = s.layers.findIndex(l => l.id === 'water');
  s.layers.splice(at, 0, { id: 'height', type: 'color-relief', source: 'shade', paint: { 'color-relief-opacity': .85, 'color-relief-color': ['interpolate', ['linear'], ['elevation'], ...(dark ? [400, '#1F2D2B', 1700, '#26382F', 2500, '#38402F', 3200, '#454436', 3700, '#565450', 4000, '#7C868C', 4400, '#A9B4BA'] : [
    400, '#EEF1E2', 900, '#E2EBCF', 1700, '#D3E0B4', 2500, '#DDD9AE', 3200, '#D8C9A6', 3700, '#CFC6B8', 4000, '#F1F3F3', 4400, '#FFFFFF'])] } }, { id: 'shade', type: 'hillshade', source: 'shade', paint: { 'hillshade-exaggeration': .55, 'hillshade-shadow-color': dark ? '#0A1113' : '#4B5A55', 'hillshade-highlight-color': dark ? '#66777A' : '#FFFFFF', 'hillshade-accent-color': dark ? '#10191B' : '#8C9A8C' } });
  const top = s.layers.findIndex(l => l.type === 'symbol'), line = (id, width) => ({ id, type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-width': width, 'line-gradient': progress('#000', 0) } });
  if (route) s.layers.splice(top, 0, line('route-edge', 10), line('route-line', 5.5));
  if (terrain) s.terrain = { source: 'dem', exaggeration: 1.5 };
  s.sky = dark ? { 'sky-color': '#0E1A26', 'horizon-color': '#26384A', 'fog-color': '#1C2A33', 'sky-horizon-blend': .7, 'horizon-fog-blend': .6, 'fog-ground-blend': .75 } : { 'sky-color': '#9CCBEA', 'horizon-color': '#EAF4FA', 'fog-color': '#EAF1F3', 'sky-horizon-blend': .7, 'horizon-fog-blend': .6, 'fog-ground-blend': .75 };
  return s;
}
// Линия видна до доли t от начала маршрута
export const progress = (color, t) => t <= 0 ? ['step', ['line-progress'], 'rgba(0,0,0,0)', 1, 'rgba(0,0,0,0)'] : t >= 1 ? ['step', ['line-progress'], color, 1, color] : ['step', ['line-progress'], color, t, 'rgba(0,0,0,0)'];
// Обычная карта на странице: одна загрузка стиля, русские подсказки, прокрутка страницы не ломается
export async function pageMap(gl, box, opts, style) {
  const m = new gl.Map({ container: box, style: await sapStyle({ terrain: false, ...style }), minZoom: 4, maxZoom: 14, pixelRatio: RATIO, attributionControl: { compact: true }, cooperativeGestures: matchMedia('(pointer: coarse)').matches, ...opts });
  await new Promise((ok, no) => { m.once('style.load', ok); setTimeout(() => no(new Error('timeout')), 20000); }); return m;
}

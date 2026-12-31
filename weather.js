// Погода: Норвежский метеоинститут (MET Norway), бесплатно и без ключа, CC BY 4.0
import { tt, weekday } from './i18n.js';
const NAMES = [[/thunder/, tt`гроза`], [/lightsnow/, tt`небольшой снег`], [/snow/, tt`снег`], [/sleet/, tt`мокрый снег`], [/lightrain/, tt`небольшой дождь`], [/heavyrain/, tt`сильный дождь`], [/rain/, tt`дождь`], [/fog/, tt`туман`], [/clearsky/, tt`ясно`], [/^fair/, tt`малооблачно`], [/partlycloudy/, tt`переменная облачность`], [/cloudy/, tt`пасмурно`]];
const word = s => NAMES.find(([r]) => r.test(s || ''))?.[1] || '', cache = {}, zone = { timeZone: 'Asia/Bishkek' };
export const deg = n => { const r = Math.round(n); return (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r) + '°'; };
export function weather([lon, lat], alt) {
  const k = `lat=${lat.toFixed(3)}&lon=${lon.toFixed(3)}` + (alt ? '&altitude=' + alt : '');
  return cache[k] ||= fetch('https://api.met.no/weatherapi/locationforecast/2.0/compact?' + k, { signal: AbortSignal.timeout(9000) }).then(r => { if (!r.ok) throw new Error('weather ' + r.status); return r.json(); }).then(j => {
    const T = j.properties.timeseries, D = new Map(), code = x => (x.data.next_6_hours || x.data.next_1_hours || x.data.next_12_hours)?.summary.symbol_code;
    for (const x of T) { const d = new Date(x.time), key = d.toLocaleDateString('en-CA', zone), h = +d.toLocaleString('en-GB', { ...zone, hour: '2-digit' }), v = x.data.instant.details.air_temperature, o = D.get(key) || { d, min: v, max: v, gap: 99 }; o.min = Math.min(o.min, v); o.max = Math.max(o.max, v); const g = Math.abs(h - 12); if (g < o.gap && code(x)) { o.gap = g; o.sky = word(code(x)); } D.set(key, o); }
    // Светлое время каждого дня: теплее всего, самый сильный ветер, сколько осадков
    const by = {}; for (const x of T) { const d = new Date(x.time), h = +d.toLocaleString('en-GB', { ...zone, hour: '2-digit' }); if (h < 9 || h > 20) continue; const i = x.data.instant.details, n = x.data.next_1_hours || x.data.next_6_hours, k = d.toLocaleDateString('en-CA', zone), o = by[k] ||= { max: -99, wind: 0, wet: 0, sky: D.get(k).sky }; o.max = Math.max(o.max, i.air_temperature); o.wind = Math.max(o.wind, i.wind_speed); o.wet += n?.details?.precipitation_amount || 0; }
    const now = T.find(x => new Date(x.time) > Date.now() - 36e5) || T[0];
    return { by, now: now.data.instant.details.air_temperature, sky: word(now.data.next_1_hours?.summary.symbol_code || code(now)), wind: now.data.instant.details.wind_speed, days: [...D.values()].slice(1, 5).map(o => ({ min: o.min, max: o.max, sky: o.sky, name: weekday(o.d) })) };
  }).catch(e => { delete cache[k]; throw e; });
}

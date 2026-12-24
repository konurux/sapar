// Рассвет, закат и мягкий свет считаются на устройстве, интернет не нужен
const R = Math.PI / 180, J0 = 2451545, toDate = j => new Date((j - 2440587.5) * 864e5), clock = { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bishkek' };
export function sunTimes([lon, lat], day = new Date()) {
  const key = day.toLocaleDateString('en-CA', { timeZone: 'Asia/Bishkek' }), noon = Date.parse(key + 'T12:00:00+06:00'), lw = -lon * R, f = lat * R, d = noon / 864e5 + 2440587.5 - J0, n = Math.round(d - .0009 - lw / (2 * Math.PI)), ds = .0009 + lw / (2 * Math.PI) + n;
  const M = R * (357.5291 + .98560028 * ds), L = M + R * (1.9148 * Math.sin(M) + .02 * Math.sin(2 * M) + .0003 * Math.sin(3 * M)) + R * 102.9372 + Math.PI, dec = Math.asin(Math.sin(L) * Math.sin(R * 23.4397)), eq = .0053 * Math.sin(M) - .0069 * Math.sin(2 * L), mid = J0 + ds + eq;
  const at = h => { const w = Math.acos((Math.sin(h * R) - Math.sin(f) * Math.sin(dec)) / (Math.cos(f) * Math.cos(dec))), s = J0 + .0009 + (w + lw) / (2 * Math.PI) + n + eq; return [toDate(2 * mid - s), toDate(s)]; };
  const [rise, set] = at(-.833), [soft1, soft2] = at(6); return { rise, set, soft1, soft2, noon: toDate(mid), len: (set - rise) / 6e4 };
}
export const hm = d => d.toLocaleTimeString('ru', clock);

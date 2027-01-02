// Зимние фото: с декабря по март вместо обычных, файлы с хвостом -w. Автора и ссылку показывает страница места
import { photos, photoUrl } from './fresh.js';
export const WINTER = {
  kashkasuu: { by: 'Klas Š., CC BY 2.0', url: 'https://www.flickr.com/photos/skrattaren/32157947082/' },
  karakolgorge: { by: 'Klas Š., CC BY 2.0', url: 'https://www.flickr.com/photos/skrattaren/31930730360/' },
  chunkurchak: { by: 'Mike Mirano, CC BY 2.0', url: 'https://www.flickr.com/photos/158704586@N06/38931925385/', more: ['197 Travel Stamps: Bishkek in winter', 'https://197travelstamps.com/2018/01/21/bishkek-kyrgyzstan-in-winter/'] } };
const month = d => +d.toLocaleDateString('en-US', { timeZone: 'Asia/Bishkek', month: 'numeric' });
const cold = d => [12, 1, 2, 3].includes(month(d));
export const winterPic = (id, d = new Date()) => cold(d) && pic(id, d) === 'w' ? WINTER[id] : undefined;
// Какое фото показывать: главное или зимнее. Хозяин может поменять оба в админке
export const pic = (id, d = new Date()) => { const p = photos(id); return cold(d) && (p ? p.winter : WINTER[id] && 'w') || p?.main || 'main'; };
export const src = (id, dir = '', d) => photoUrl(id, pic(id, d), dir);

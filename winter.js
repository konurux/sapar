// Зимние фото: с декабря по март вместо обычных, файлы с хвостом -w. Автора и ссылку показывает страница места
export const WINTER = {
  kashkasuu: { by: 'Klas Š., CC BY 2.0', url: 'https://www.flickr.com/photos/skrattaren/32157947082/' },
  karakolgorge: { by: 'Klas Š., CC BY 2.0', url: 'https://www.flickr.com/photos/skrattaren/31930730360/' },
  chunkurchak: { by: 'Mike Mirano, CC BY 2.0', url: 'https://www.flickr.com/photos/158704586@N06/38931925385/', more: ['197 Travel Stamps: Bishkek in winter', 'https://197travelstamps.com/2018/01/21/bishkek-kyrgyzstan-in-winter/'] } };
const month = d => +d.toLocaleDateString('en-US', { timeZone: 'Asia/Bishkek', month: 'numeric' });
export const winterPic = (id, d = new Date()) => [12, 1, 2, 3].includes(month(d)) ? WINTER[id] : undefined;
export const pic = (id, d) => winterPic(id, d) ? id + '-w' : id;

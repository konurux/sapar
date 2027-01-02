// Цены и часы на Иссык-Куле. Сверено 30.12.2026. Если источники расходятся или данные старые, так и сказано.
import { tt } from './i18n.js';
import { SWIM } from './swim.js';
import { freshPrice, checked, news } from './fresh.js';
const CIS = tt`Гости из стран бывшего СССР`, ALL = tt`Гости из других стран`, KG = tt`Граждане Кыргызстана`, CAR = tt`Легковая машина`, KIDS = tt`Дети`, HRS = tt`Часы`, IN = tt`Вход`, som = n => tt`${n} сомов`, FREE12 = tt`До 12 лет бесплатно`;
const GORGE = [[KG, som('20')], [CIS, som('100')], [ALL, som('220')], [CAR, som('80')], [KIDS, FREE12]], JUNE = tt`Тарифы лесхоза, июнь 2025 года. Платят картой или по QR-коду.`;
const PARK = [IN, tt`Около 250 сомов с человека и 100 за палатку, наличными`], PARKNOTE = tt`Официального тарифа парк не публикует, это суммы из путеводителей.`;
export const PRICE = { // rows: что и сколько, note: насколько этому верить
  ruhordo: { rows: [[HRS, tt`Июнь–август с 9 до 20, остальное время с 9 до 17, без выходных`], [KG, som('350')], [ALL, som('500')], [KIDS, tt`До 6 лет бесплатно, до 12 лет 300 сомов`], [tt`Студенты`, som('300')]], note: tt`По табличке у входа.` },
  kashkasuu: { rows: [[tt`Подъёмник`, tt`Каждый день с 10 до 16, по вечерам катание с 19 до 22`], [tt`Один подъём`, tt`500 сомов, детям 250`], [tt`Ски-пасс на день`, tt`1600 сомов, в выходные и праздники 1900`], [tt`Ски-пасс детский`, tt`1000 сомов, в выходные и праздники 1300`], [tt`Карта для подъёмника`, som('300')], [tt`Прокат на день`, tt`1000–1200 сомов, детям 600–1000`], [tt`Каток`, tt`250 сомов за 2 часа, коньки 500`]], note: tt`По прайсу курорта, сезон 2026–2027. Летом часы и цены могут быть другими.` },
  petro: { rows: [[HRS, tt`С 8 до 20`], [IN, tt`Около 80 сомов`], [tt`Экскурсия`, tt`Около 500 сомов за группу`]], note: tt`Источники расходятся: называют от 50 до 200 сомов.` },
  pristan: { rows: [[tt`Часы музея`, tt`С 9 до 17`], [tt`Граждане стран ЕАЭС`, som('100')], [ALL, som('200')], [tt`Школьники и студенты`, tt`40 и 50 сомов`], [tt`Экскурсия`, som('200')]], note: tt`По прейскуранту музея Пржевальского, 2024 год.` },
  semenov: { rows: GORGE, note: JUNE + ' ' + tt`В Григорьевском ущелье столько же.` },
  altynarashan: { rows: [...GORGE, [tt`Горячие купальни`, tt`200–300 сомов с человека`]], note: JUNE + ' ' + tt`Цена купален со слов путешественников.` },
  jetioguz: { rows: [[CAR, som('50')], [tt`Машина больше 7 мест`, som('100')], [tt`С людей`, tt`Отдельно не берут`]], note: JUNE },
  karakol: { rows: [[tt`Дунганская мечеть`, tt`С 8 до 18, вход 20 сомов, летом бывает дороже`], [tt`Исторический музей`, tt`В будни с 9 до 17, в выходные с 10 до 16. Гостям из других стран от 70 сомов`]], note: tt`По сайту Destination Karakol.` },
  trinity: { rows: [[HRS, tt`С 8 до 18, в воскресенье до 17`], [IN, tt`Свободный, это действующий храм`]] },
  karakolgorge: { rows: [PARK, [tt`Ски-пасс на день`, tt`1800 сомов со вторника по четверг, 2000 в остальные дни. С 26 декабря по 12 января 2300`], [tt`Ски-пасс до 12 лет`, som('1400')], [tt`Карта для подъёмника`, tt`300 сомов, не возвращают`], [tt`Прокат на день`, tt`900–1500 сомов, нужен паспорт`], [tt`Часы подъёмников`, tt`С 9 до 16, вечером с 18:30 до 22`]], note: tt`Лыжные цены с сайта базы, до 31 марта 2027 года.` + ' ' + PARKNOTE },
  alakul: { rows: [PARK], note: PARKNOTE },
  bokonbaevo: { rows: [[tt`Показ с беркутом`, tt`Обычно 20–40 долларов с человека`]], note: tt`Цену назовут при записи, она зависит от группы.` },
  skazka: { rows: [[IN, tt`50–100 сомов с человека, наличными`]], note: tt`Источники расходятся.` },
  barskoon: { rows: [[IN, tt`Бесплатный`], [tt`Пост на дороге`, tt`Один путешественник писал про 100 сомов с машины`]], note: tt`Возьмите немного наличных на всякий случай.` } };
const K = ['Kaktus.media: плата в ущельях', 'https://kaktus.media/doc/525335_za_vezd_v_piat_samyh_izvestnyh_ysheliy_kyrgyzstana_nyjno_platit._tam_ystanovili_shlagbaymy.html'], D = ['Destination Karakol: музеи и храмы', 'https://destinationkarakol.com/what-to-do/attractions-museums/'], T = ['This is Kyrgyzstan: Karakol', 'https://thisis-kyrgyzstan.com/guides/karakol-guide'];
// Платные места, где свежей цены в источниках нет
export const ASK_PRICE = ['museum', 'finearts', 'frunze', 'philharmonic', 'opera', 'circus', 'tashrabat', 'sulayman', 'uzgen', 'atabeyit', 'rotfront', 'suyab'];
for (const n of news) if (!n.price) ASK_PRICE.push(n.id);
freshPrice(PRICE, ASK_PRICE);
export const PRICE_SRC = { kashkasuu: [[tt`Прайс курорта`, 'https://kashka-suu.kg/prices']], ruhordo: [['2ГИС: Рух Ордо, цены', 'https://2gis.kg/cholpon-ata/firm/70000001027835536/tab/menu']], petro: [['Wikivoyage: Чолпон-Ата', 'https://ru.wikivoyage.org/wiki/%D0%A7%D0%BE%D0%BB%D0%BF%D0%BE%D0%BD-%D0%90%D1%82%D0%B0']], pristan: [['2ГИС: музей Пржевальского, цены', 'https://2gis.kg/bishkek/firm/70000001027784542/tab/menu'], D], semenov: [K], jetioguz: [K], altynarashan: [K, T, ['Passport Nomads: Altyn Arashan', 'https://passportnomads.com/altyn-arashan-kyrgyzstan/']], karakol: [D], trinity: [D], karakolgorge: [['Горнолыжная база «Каракол»: прайс', 'https://karakol-ski.kg/price'], T], alakul: [T], cholpon: [['2ГИС: исторический музей', 'https://2gis.kg/cholpon-ata/firm/70000001027865248']],
  bokonbaevo: [['Visit Kyrgyzstan: Bokonbaevo', 'https://visitkyrgyzstan.org/things-to-do-bokonbaevo/']], skazka: [['Guidese: Skazka Canyon', 'https://guidese.com/destinations/skazka-canyon']], barskoon: [['Asia Mix Travel: Barskoon', 'https://asiamixtravel.com/blog/barskoon-gorge'], ['Rubrikator: отзывы о Барскооне', 'https://rubrikator.org/items/ushelie-barskoon-kirgiziya_193503']] };
export const priceBox = id => { const p = PRICE[id]; return p ? `<section id="price"><h2>${tt`Цены и часы`}</h2><dl>${p.rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${p.note ? `<p class="mut small">${p.note}</p>` : ''}${checked(id) ? `<p class="mut small">${tt`Проверили ${checked(id)}.`}</p>` : ''}</section>` : ''; };
export const priceSay = id => PRICE[id] ? [PRICE[id].rows.map(([k, v]) => `${k}: ${v}`).join('. ') + '.', PRICE[id].note].filter(Boolean) : SWIM[id] ? [`${IN}: ${SWIM[id][2]}.`] : null;

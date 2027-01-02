// Дневник: штампы мест, задания, проверка по GPS
import { tt, tr, LANG } from './i18n.js';
import { get, set } from './store.js';
import { byId } from './trip.js';
import { news } from './fresh.js';
import { lakeStamp, lakeSvg } from './lake.js';
// рисунок 60×60, форма, краска, радиус в км, где засчитываем
export const STAMP = {
  issykkul: ['M6 30l12-14 8 9 10-15 18 20M6 40q6-5 12 0t12 0 12 0 12 0M12 49q6-5 12 0t12 0 12 0', 'oval', 'b', 12],
  alaarcha: ['M4 50l16-29 9 14 9-21 18 36zM15 30l5 4 5-4M33 25l5 4 5-4', 'tri', 'g', 4],
  burana: ['M22 52l4-40h8l4 40M23 42h14M24 32h12M25 22h10M12 52h36', 'arch', 'r', 1],
  sonkul: ['M10 50V34h40v16zM10 34q4-15 17-18h6q13 3 17 18M26 50V39h8v11M27 16q3-4 6 0', 'circle', 'b', 15],
  jetioguz: ['M4 50V35q3-8 7 0v-6q4-9 8 0v-5q4-10 8 0v3q4-9 8 0v5q4-8 8 0v4q4-6 7 0v14zM11 36v14M19 30v20M27 25v25M35 28v22M43 33v17', 'rect', 'r', 4],
  skazka: ['M5 50l7-22 5 8 6-21 5 14 6-19 7 23 5-7 9 24zM18 44l5-14M31 42l3-16M43 44l2-7', 'oval', 'r', 2],
  tashrabat: ['M6 50V29h11v-6h26v6h11v21zM21 23q9-13 18 0M25 50V39q5-7 10 0v11M10 36h3M47 36h3', 'rect', 'g', 2],
  sulayman: ['M4 50l12-20 7 6 9-19 8 13 6-4 10 24zM28 17v-5h8v8M22 50q5-9 10 0', 'tri', 'b', 1.5],
  museum: ['M5 50h50M10 50V20h40v30M6 20h48v-6H6zM18 27v17M26 27v17M34 27v17M42 27v17', 'rect', 'b', .5],
  bazaar: ['M8 22l4-10h36l4 10zM8 22q5.500 8 11 0 5.500 8 11 0 5.500 8 11 0 5.500 8 11 0M12 28v22h36V28M12 40h36', 'arch', 'g', .6],
  karakol: ['M8 50h44M12 50V32h36v18M4 32q12-3 18-14h16q6 11 18 14zM22 18q5-3 8-9 3 6 8 9M20 50V38M30 50V38M40 50V38', 'rect', 'b', 2],
  sarychelek: ['M4 34l10-18 9 12 9-18 12 16 6-8 6 16M6 40q24-9 48 0-24 12-48 0M18 47q12 4 24 0', 'oval', 'g', 7],
  arslanbob: ['M30 8q18 4 18 22T30 54Q12 48 12 30T30 8zM30 8v46M30 20q-8 0-11 7M30 20q8 0 11 7M30 34q-7 0-10 6M30 34q7 0 10 6', 'circle', 'g', 4],
  kolsuu: ['M6 42V14l7-5 6 9 3 24M54 42V12l-8-5-6 11-3 24M22 42q8-5 15 0M8 48q5-4 11 0t11 0 11 0 11 0', 'arch', 'b', 7],
  altynarashan: ['M8 38q22 14 44 0M8 38q22-10 44 0M20 26q-5-5 0-10t0-9M30 26q-5-5 0-10t0-9M40 26q-5-5 0-10t0-9M14 46q16 8 32 0', 'circle', 'r', 4],
  tulparkul: ['M4 34l14-14 7 6 10-17 11 15 10 10zM35 9l-4 11 5 3 4-6M10 40h40M14 46h32M20 52h20', 'tri', 'b', 4],
  toktogul: ['M4 30l12-16 8 8 10-14 9 13 5-5 8 14M5 38q6-5 12 0t12 0 12 0 12 0M10 46q6-5 12 0t12 0 12 0', 'oval', 'b', 9],
  uzgen: ['M20 52l4-32h12l4 32M23 20v-8h14v8M23 12q7-9 14 0M27 20v-5M33 20v-5M22 34h16M23 27h14M21 43h18M10 52h40', 'arch', 'r', 1],
  suusamyr: ['M16 44V32h28v12zM16 32q4-13 12-15h4q8 2 12 15M27 44v-8h6v8M27 17q3-3 6 0M4 50h52M4 26l8-9 5 5M43 22l5-6 8 10', 'rect', 'g', 10],
  semenov: ['M14 44l8-12h-5l7-10h-4l6-12 6 12h-4l7 10h-5l8 12zM26 44v8M42 30l5-8 5 8M40 40l7-10 8 10zM47 40v10M6 52q24-6 48 0', 'tri', 'g', 6],
  barskoon: ['M6 12h16l3 8v24M54 12H38l-3 8v24M28 14v28M32 14v28M12 50q6-5 12 0t12 0 12 0M20 44q10-6 20 0', 'arch', 'b', 4],
  chonkemin: ['M12 50V38q-4-3-3-9l3-9 5-5 2-6 5 6 9 5 3 5-3 4-7-2-2 5 5 6v12M36 50q3-14 12-18l8 3M20 22h1', 'circle', 'r', 9],
  petro: ['M6 48q-3-20 12-30 16-9 30 3 10 12 6 27zM18 40v-8h16v8M18 32l-4-4M34 32l4-5M38 27q-1-9-9-9M38 27q3-6-2-11', 'rect', 'r', 1],
  finearts: ['M8 12h44v32H8zM13 17h34v22H13zM15 37l9-12 6 7 5-5 10 10M38 23h1M24 44l-5 8M36 44l5 8', 'rect', 'r', 0.4],
  manas: ['M10 52h40M16 52V44h28v8M20 44l3-10-7-6 6-6 6 4 8-2 6-8 4 3-3 5-4 1-1 8 5 11M29 24l1-9M30 8a3 3 0 100 6 3 3 0 000-6M34 16l9-8', 'arch', 'b', 0.3],
  philharmonic: ['M4 50h52M8 50V24h44v26M4 24h52v-8H4zM16 24v26M24 24v26M36 24v26M44 24v26M30 50V8M26 12l4-5 5 3', 'rect', 'r', 0.4],
  oak: ['M30 54V30M30 42l-8-7M30 38l8-7M30 8c-6 0-8 4-8 7-6-1-10 3-9 8-5 2-6 9-1 12 3 3 8 2 10 0M30 8c6 0 8 4 8 7 6-1 10 3 9 8 5 2 6 9 1 12-3 3-8 2-10 0M18 54h24', 'circle', 'g', 0.4],
  victory: ['M8 52Q10 16 28 12M52 52Q50 16 32 12M30 14v12M24 12a6 4 0 1012 0 6 4 0 10-12 0M30 52q-7-5-3-11 1 3 3 3 0-6 4-9 5 9 1 15-2 2-5 2zM4 52h52', 'arch', 'r', 0.4],
  opera: ['M6 24L30 10l24 14zM8 24v4h44v-4M12 28v20M20 28v20M27 28v20M33 28v20M40 28v20M48 28v20M6 48h48M4 53h52', 'rect', 'g', 0.3],
  mosque: ['M18 52V34q0-12 12-16 12 4 12 16v18M30 18v-7M8 52V16l3-7 3 7v36M46 52V16l3-7 3 7v36M26 52V42q4-6 8 0v10M4 52h52', 'arch', 'b', 0.3],
  panfilov: ['M30 8a18 18 0 100 36 18 18 0 000-36zM30 26L14 54M30 26l16 28M30 8v36M12 26h36M17.300 13.300l25.400 25.400M42.700 13.300L17.300 38.700M10 54h40', 'circle', 'b', 0.4],
  erkindik: ['M22 54L28 24M38 54L32 24M30 54v-6M30 42v-5M30 32v-4M14 54V34M14 34q-9-3-6-13 3-9 6-9 3 0 6 9 3 10-6 13zM46 54V34M46 34q-9-3-6-13 3-9 6-9 3 0 6 9 3 10-6 13z', 'oval', 'g', 0.8],
  frunze: ['M6 52V12h48v40zM12 34l18-12 18 12zM16 34v14h28V34M26 48v-9h8v9M20 38h3v4h-3zM38 38h3v4h-3z', 'rect', 'b', 0.3],
  cathedral: ['M10 52V32h26v20M36 52V24h12v28M36 24l6-10 6 10M42 14V6M39 9h6M23 32q-8-4-4-10 3-4 4-6 1 2 4 6 4 6-4 10zM23 16v-7M20 12h6M20 52V42q3-5 6 0v10M4 52h52', 'tri', 'b', 0.3],
  circus: ['M4 32q26-22 52 0-26 10-52 0zM12 36v14h36V36M20 38v12M30 38v12M40 38v12M22 22v-8h16v8M8 50h44', 'oval', 'r', 0.3],
  alamedin: ['M10 30h40l-5 22H15zM16 30q0-9 7-9 4 0 5 4 2-6 8-5 7 1 7 10M23 21q-1-7 5-10M36 20q0-6 6-8M20 36l2 10M30 36v10M40 36l-2 10', 'oval', 'r', 0.5],
  dordoy: ['M6 52V38h24v14zM30 52V38h24v14zM10 38V24h24v14zM34 38V24h16v14zM18 24V12h24v12M12 42v6M18 42v6M24 42v6M36 42v6M42 42v6M48 42v6M16 28v6M22 28v6M28 28v6M24 15v6M30 15v6M36 15v6', 'rect', 'g', 0.9],
  atabeyit: ['M14 52V20q0-8 6-10v42M46 52V20q0-8-6-10v42M20 22h20M30 22v8M24 34a6 6 0 1012 0 6 6 0 10-12 0M30 28v12M24 34h12M4 52h52', 'arch', 'g', 0.6],
  boom: ['M4 12l10 6 4 12 6 8v16M56 10l-11 7-3 12-7 9v16M28 54q6-6 2-12t2-12M8 24l6 3M52 22l-6 3', 'arch', 'r', 5],
  balykchy: ['M8 26q16-16 32 0-16 16-32 0zM40 26l12-9q-4 9 0 18zM17 24h1M24 19q4 7 0 14M6 46q6-5 12 0t12 0 12 0 12 0', 'oval', 'b', 4],
  tamchy: ['M30 50V22M12 26q4-15 18-15t18 15q-4-4-9 0-4-4-9 0-5-4-9 0-5-4-9 0zM6 50q6-5 12 0t12 0 12 0 12 0', 'circle', 'g', 3],
  ruhordo: ['M4 46V34l6-7 6 7v12M16 46V32l6-8 6 8v14M28 46V30l6-9 6 9v16M40 46V34l7-8 7 8v12M4 46h52M8 53q6-4 11 0t11 0 11 0 11 0M34 21v-7', 'rect', 'g', 0.5],
  pristan: ['M14 54h32M18 54l3-26 9-5 9 5 3 26M30 23v-6M30 17q-9-10-19-7 4 9 19 7 15 2 19-7-10-3-19 7M27 36h6M25 44h10', 'arch', 'b', 2],
  trinity: ['M10 52V32h40v20M6 52h48M22 32V24h16v8M24 24q-3-7 6-12 9 5 6 12M30 12V5M27 8h6M12 32q-2-5 3-9 5 4 3 9M42 32q-2-5 3-9 5 4 3 9M26 52V42q4-5 8 0v10', 'arch', 'r', 0.4],
  karakolgorge: ['M4 44l14-24 7 10 9-20 22 34M30 17l4 5 4-4M10 52l5-9 5 9zM42 52l5-9 5 9zM24 54q8-3 4-8t4-8', 'tri', 'g', 4],
  alakul: ['M4 32l12-18 8 10 8-16 12 16 5-5 7 13M8 36q22-7 44 0-4 14-22 14T8 36zM18 42h10M32 40h10', 'oval', 'b', 2],
  santash: ['M4 48q10-20 26-20t26 20zM14 44l5-6 6 4M27 34l6 1 3 6M38 38l7 4M24 47l5-5 6 5M30 28V12M30 12l10 4-10 4', 'circle', 'r', 1.5],
  bokonbaevo: ['M30 20q-3-8 4-10 6 0 6 6l4 3-5 1M30 20Q12 12 4 22q9 1 12 6-4 1-6 5 9 0 14 5l2 12h8l2-12q5-5 14-5-2-4-6-5 3-5 12-6-7-9-20-3M27 50l-3 5M33 50l3 5', 'circle', 'g', 4],
  cholpon: ['M30 8v32M34 12q14 10 16 26H34zM26 18Q18 28 12 38h14zM8 44h44l-6 8H14z', 'circle', 'b', 4],
  saltlake: ['M30 5l14 12-14 20-14-20zM16 17h28M30 5l-6 12 6 20 6-20zM6 46q6-5 12 0t12 0 12 0 12 0M14 54q5-4 10 0t10 0 10 0', 'circle', 'b', 2],
  manasordo: ['M12 52V20h36v32M12 20v-8M48 20v-8M22 52V36q0-8 8-12 8 4 8 12v16M24 20q0-8 6-12 6 4 6 12M17 26v20M43 26v20M6 52h48', 'arch', 'r', 1.5],
  beshtash: ['M4 34l12-16 7 8 9-16 10 14 5-5 9 15M8 34h44M10 42q5-4 10 0t10 0 10 0 10 0M18 50q4-3 8 0t8 0 8 0', 'tri', 'b', 3],
  madygen: ['M4 22q10-10 20-4t18-4q8-2 14 4M4 31q10-9 20-3t18-4q8-2 14 4M4 40q10-8 20-2t18-4q8-2 14 4M4 50q10-8 20-2t18-4q8-2 14 4M46 6a4 4 0 100 .1', 'rect', 'r', 8],
  tamgatash: ['M10 49q-5-22 7-31 13-11 27-1 12 11 7 32zM19 27h22M24 27v9q4 5 8 0v-9M37 27v13M19 45q5-4 10 0t10 0', 'rect', 'r', 1.5],
  kajisay: ['M42 8a7 7 0 100 .1M4 34l12-13 8 8 9-14 11 13 4-4 8 10M6 42q6-5 12 0t12 0 12 0 12 0M12 50q5-4 9 0t9 0 9 0 9 0', 'circle', 'b', 3.5],
  bosteri: ['M38 8a13 13 0 100 26 13 13 0 000-26zM38 8v26M25 21h26M29 12l18 18M47 12L29 30M38 21l-7 19M38 21l7 19M6 46q6-5 12 0t12 0 12 0 12 0M12 53q5-4 9 0t9 0 9 0 9 0', 'circle', 'r', 3],
  malbazaar: ['M16 22q-9-1-9-11 5 5 13 6h20q8-1 13-6 0 10-9 11M18 18q-2 16 6 24h12q8-8 6-24M24 42q-2 9 6 9t6-9M24 28h1M35 28h1M27 46h1M32 46h1', 'oval', 'g', 1],
  juuku: ['M4 46V34q4-14 14-18t18 2q10 4 12 14l8 6v8zM10 32l28-10M9 39l38-12M22 46l28-10M8 53q6-4 11 0t11 0 11 0 11 0', 'rect', 'r', 4],
  issykata: ['M4 44l14-24 8 11 9-17 21 30M10 50q5-5 10 0t10 0 10 0 10 0M24 40q-4-5 0-9t0-8M36 40q-4-5 0-9t0-8', 'circle', 'b', 4],
  alamedingorge: ['M4 14l12 8 6 12 2 18M56 12l-12 9-5 12 2 19M27 52q8-8 3-16t3-16M34 52q7-8 2-16t3-14M10 30l6 4M50 28l-6 5', 'arch', 'g', 4],
  kegety: ['M4 8h20v44H8M56 8H36v44h16M27 8v34M33 8v34M30 12v28M18 52q6-8 12-6t12 6M10 20l6 4M50 18l-6 4M12 34l5 3', 'rect', 'b', 4],
  belogorka: ['M6 52V24l9-10 11 6 4 5 13-12 11 9v30M28 22q-3 12-1 26M33 22q2 12 1 26M16 52q6-6 14-4t14 4M12 32l5 4M48 26l-6 5M22 40l-3 4', 'circle', 'g', 4],
  tokmok: ['M6 28l34-10 12-10-2 14 4 3-14 4-28 5zM26 32l-3 16h14l-4-17M12 52h36M28 24l-8-6', 'rect', 'b', 4],
  koltor: ['M4 34l12-16 8 9 10-15 22 22M8 40q12-5 22-3t22 3q-6 12-22 12T8 40M20 44h8M34 46h7M44 16l4-4M50 22l5-1', 'circle', 'b', 4],
  chunkurchak: ['M4 26q26 18 52 0M4 20v32M56 20v32M4 34q26 18 52 0M14 32v8M23 34v9M32 35v9M41 33v9M49 30v8M22 18l8-8 9 9', 'arch', 'g', 4],
  les: ['M16 40V14M16 14q-9 6-7 14t7 6q9 0 7-8t-7-12M42 40V18M42 18q-8 5-6 12t6 5q8 0 6-7t-6-10M4 42q7-4 14 0t14 0 14 0 12 0M8 50q6-3 12 0t12 0 12 0 10 0', 'circle', 'b', 4],
  konorchek: ['M4 52h52M8 52V26l5-8 5 8v26M22 52V14l6-8 6 10v36M38 52V24l5-7 5 9v26M10 34h6M24 24h8M24 36h9M40 34h7', 'arch', 'r', 5],
  orlovka: ['M4 14l52-8M18 12v10M12 22h12v10H12zM44 8v10M38 18h12v10H38zM4 52l16-12 12 6 24-14M8 32h20', 'rect', 'b', 4],
  kashkasuu: ['M4 14l52 12M22 18v10M14 28h16v12H14zM14 34h16M12 44h20M44 23v6M39 29h10v8H39zM4 54l14-6 12 4 14-8 12 6', 'circle', 'g', 4],
  karashoro: ['M30 10q-13 16-13 25a13 13 0 0 0 26 0q0-9-13-25M25 34v.1M32 29v.1M34 38v.1M8 52h44', 'circle', 'b', 4],
  dangi: ['M6 8l12 8-4 12 8 10-4 14M54 8l-12 8 4 12-8 10 4 14M30 20q-4 8 0 14t0 18', 'arch', 'r', 4],
  alay: ['M4 36l12-16 7 8 10-20 12 20 5-5 8 13M28 18l5 4 5-4M6 44h48M12 50h36', 'tri', 'b', 4],
  rotfront: ['M10 52V30l14-12 14 12v22zM20 52V40h8v12M44 52V26q0-10 4-14 4 4 4 14v26M6 52h48M18 30h12', 'rect', 'r', 3],
  suyab: ['M4 50h52M8 50V36h12v6h8v-8h10v8h6v-6h8v14M14 24h32M18 24v-8M42 24v-8M12 16h36', 'rect', 'r', 2],
  shamshy: ['M14 50V40M6 40l8-12 8 12zM8 30l6-10 6 10M46 50V40M38 40l8-12 8 12zM40 30l6-10 6 10M30 14q-5 9 0 18t0 20', 'circle', 'g', 5],
  tuyuk: ['M6 34l12-16 7 8 9-16 20 24M10 42q5-4 10 0t10 0 10 0 10 0M16 50q4-3 8 0t8 0 8 0', 'circle', 'b', 4],
  balastan: ['M6 50h48M10 50V38a14 14 0 0 1 28 0v12M10 38h28M24 24v-8l8 3-8 3M48 30a8 8 0 1 0 .1 0M48 22v16M40 30h16M44 50l4-12 4 12', 'circle', 'r', 1] };
// Новому месту из админки рисунок даёт похожее место того же вида
const LIKE = { Горы: ['shamshy', 2], Озёра: ['koltor', 2], История: ['suyab', 1], Музеи: ['museum', .5], Парки: ['oak', .6], Базары: ['bazaar', .6], Сцена: ['opera', .4], Каньоны: ['dangi', 2], Пляжи: ['bosteri', 1.5], Города: ['karakol', 3] };
for (const n of news) { const [id, r] = LIKE[n.cat] || LIKE['Горы']; STAMP[n.id] = [...STAMP[id].slice(0, 3), r]; }
export const INK = { light: { b: '#1A4CB5', r: '#C2304C', g: '#1F6B4A' }, dark: { b: '#8FB4FF', r: '#FF9DB0', g: '#7FD0A8' } };
const SHORT = { beshtash: tt`Беш-Таш`, semenov: tt`Семёновка`, petro: tt`Петроглифы`, uzgen: tt`Узген`, manas: tt`Манас`, opera: tt`Опера и балет`, mosque: tt`Мечеть`, erkindik: tt`Эркиндик`, frunze: tt`Дом Фрунзе`, cathedral: tt`Собор`, alamedin: tt`Аламедин`, boom: tt`Боом`, pristan: tt`Пристань`, trinity: tt`Собор`, karakolgorge: tt`Каракольское`, belogorka: tt`Белогорка`, koltor: tt`Кёль-Тор`, les: tt`Лес в воде`, konorchek: tt`Конорчек` };
const FORM = { circle: k => `<circle cx="80" cy="80" r="${74 - k}"/>`, oval: k => `<ellipse cx="80" cy="80" rx="${78 - k}" ry="${62 - k}"/>`, rect: k => `<rect x="${4 + k}" y="${16 + k}" width="${152 - 2 * k}" height="${128 - 2 * k}" rx="${10 - k}"/>`, arch: k => `<path d="M${14 + k} ${152 - k}V74Q${14 + k} ${8 + k} 80 ${8 + k}T${146 - k} 74V${152 - k}z"/>`, tri: k => `<path d="M80 ${4 + k * 1.5}L${156 - k} 62L${132 - k} ${152 - k}H${28 + k}L${4 + k} 62z"/>` };
export const dateOf = t => new Date(t).toLocaleDateString(LANG === 'en' ? 'en-GB' : 'ru', { day: '2-digit', month: '2-digit', year: 'numeric' });
export function stampSvg(id, s, c, extra = '') {
  if (id === 'issykkul') return lakeSvg(extra);
  const [d, form] = STAMP[id], n = (tr(SHORT[id]) || byId(id).name).toUpperCase(), size = n.length > 20 ? 7 : n.length > 14 ? 9.5 : n.length > 10 ? 11.5 : 14, y = form === 'oval' ? 107 : 112;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" ${extra} fill="none" stroke="${c}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><g stroke-width="3.500" ${s ? '' : 'stroke-dasharray="1 8"'}>${FORM[form](0)}</g>${s ? `<g stroke-width="1.300">${FORM[form](6)}</g>` : ''}<g transform="translate(${form === 'tri' ? 48 : 46} ${form === 'oval' ? 27 : 30}) scale(1.120)" stroke-width="${s ? 2.2 : 1.6}"><path d="${d}"/></g><g fill="${c}" stroke="none" text-anchor="middle" font-family="Golos Text,Arial,sans-serif" font-weight="700"><text x="80" y="${y}" font-size="${size}">${n}</text>${s ? `<text x="80" y="${y + 15}" font-size="11">${dateOf(s.t)}</text>` : ''}</g></svg>`;
}
// Штамп ставится только на месте. Старые, отмеченные вручную, не считаются.
// Иссык-Куль собирают по частям, он появляется здесь только золотым, см. lake.js
export const stamps = () => { const a = Object.fromEntries(Object.entries(get('stamps', {})).filter(x => x[1].gps && x[0] !== 'issykkul')), l = lakeStamp(); if (l) a.issykkul = l; return a; };
// acc: точность геолокации в метрах
export const onSpot = (id, at) => id !== 'issykkul' && between(at, byId(id).at) <= STAMP[id][3];
export const blurry = (id, acc) => acc / 1000 > Math.min(1, Math.max(.3, STAMP[id][3]));
export function putStamp(id, at, acc) { const a = stamps(); if (a[id] || !(acc >= 0) || blurry(id, acc) || !onSpot(id, at)) return false; a[id] = { t: Date.now(), gps: true }; set('stamps', a); return true; }
export const between = ([a, b], [c, d]) => { const r = Math.PI / 180, x = Math.sin((d - b) * r / 2) ** 2 + Math.cos(b * r) * Math.cos(d * r) * Math.sin((c - a) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
export const where = opt => new Promise((ok, no) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => ok(p.coords), no, { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000, ...opt }) : no(new Error('нет геолокации')));
export const RANK = [[0, tt`Гость`], [1, tt`Путник`], [4, tt`Кочевник`], [12, tt`Проводник`], [24, tt`Знаток страны`], [38, tt`Легенда дорог`]];
export const rank = n => RANK.findLast(r => n >= r[0])[1], nextRank = n => RANK.find(r => n < r[0]);
export const TASKS = [
  ['hello', tt`Поздороваться по-кыргызски`, tt`Саламатсызбы! Остальные слова есть в разговорнике.`], ['tea', tt`Выпить чаю в гостях`, tt`Чай наливают понемногу, чтобы гость подольше оставался.`], ['ashlyan', tt`Попробовать ашлян-фу`, tt`Холодный острый суп с лапшой. За ним едут в Каракол.`], ['kymyz', tt`Попробовать кымыз`, tt`Напиток из кобыльего молока, кислый и слегка хмельной.`],
  ['besh', tt`Попробовать бешбармак`, tt`Мясо с лапшой. Название переводят как «пять пальцев».`], ['yurt', tt`Переночевать в юрте`, tt`Летом это проще всего сделать на Сон-Куле.`], ['horse', tt`Проехать верхом`, tt`Попросите спокойную лошадь и покажите, что вы новичок.`], ['swim', tt`Окунуться в Иссык-Куль`, tt`Вода солоноватая, купаются летом.`],
  ['dawn', tt`Встретить рассвет в горах`, tt`Время рассвета смотрите в разделе «Свет».`], ['bargain', tt`Поторговаться на базаре`, tt`Арзаныраак бериңизчи: сделайте подешевле.`], ['komuz', tt`Услышать комуз`, tt`Это трёхструнный щипковый инструмент.`], ['stone', tt`Найти рисунок на камне`, tt`Музей под открытым небом есть в Чолпон-Ате.`]];

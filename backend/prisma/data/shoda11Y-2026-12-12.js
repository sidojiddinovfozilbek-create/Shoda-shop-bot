/**
 * @shoda11Y kanalida 2026-12-12 kuni joylangan yangi mahsulotlar.
 * Narxlar postlardagi narx. Optom narxi va pachka o'lchami hozircha vaqtinchalik (Admin Paneldan o'zgartiriladi).
 * Rasmlar: uploads/tg/shoda11Y/<post>_pN.jpg (xitoycha matnli reklama rasmlari olib tashlangan).
 */
const fs = require('fs');
const path = require('path');

const UPLOADS = path.join(__dirname, '..', '..', 'uploads', 'tg', 'shoda11Y');
const PACK = 6;

const CATEGORIES = [
  { slug: 'yangi-yil-kostyumlari', nameUz: 'Yangi yil kostyumlari', nameRu: 'Новогодние костюмы', nameEn: 'Christmas costumes', sortOrder: 4 },
  { slug: 'aksessuarlar', nameUz: 'Aksessuarlar', nameRu: 'Аксессуары', nameEn: 'Accessories', sortOrder: 5 },
];

/** Postdagi rasmlar (skip: chiqarib tashlanadigan rasm raqamlari) */
function images(post, skip = []) {
  return fs
    .readdirSync(UPLOADS)
    .filter((f) => f.startsWith(`${post}_p`) && f.endsWith('.jpg'))
    .map((f) => ({ f, n: Number(f.match(/_p(\d+)/)[1]) }))
    .filter((x) => !skip.includes(x.n))
    .sort((a, b) => a.n - b.n)
    .map((x) => `/uploads/tg/shoda11Y/${x.f}`);
}
const thumb = (post) => (fs.existsSync(path.join(UPLOADS, `${post}_t0.jpg`)) ? [`/uploads/tg/shoda11Y/${post}_t0.jpg`] : []);

const NY = { uz: 'Yangi yil uchun', ru: 'Для Нового года', en: 'For the New Year' };

const COSTUMES = [
  { post: 56032, price: 110000,
    uz: 'Yangi yil kostyumi «Merry Christmas»', ru: 'Новогодний костюм «Merry Christmas»', en: 'Christmas costume “Merry Christmas”',
    duz: 'Qizil baxmal ko\'ylak, oq mo\'ynali yoqa va quyon quloqchalari.', dru: 'Красное бархатное платье с белым меховым воротником и ушками.', den: 'Red velvet dress with white fur collar and bunny ears.' },
  { post: 56040, price: 90000, skip: [4, 6],
    uz: 'Yangi yil kostyumi «Pushti pom-pom»', ru: 'Новогодний костюм «Розовый помпон»', en: 'Christmas costume “Pink Pom-pom”',
    duz: 'Pushti baxmal ko\'ylak, oq pom-pomlar, qo\'lqop va quloqchalar.', dru: 'Розовое бархатное платье с белыми помпонами, перчатками и ушками.', den: 'Pink velvet dress with white pom-poms, gloves and ears.' },
  { post: 56048, price: 100000, skip: [6],
    uz: 'Yangi yil kostyumi «Mushukcha»', ru: 'Новогодний костюм «Котёнок»', en: 'Christmas costume “Kitty”',
    duz: 'Korsetli top va yubka, mushuk quloqchalari.', dru: 'Топ с корсетом и юбка, кошачьи ушки.', den: 'Corset top and skirt with cat ears.' },
  { post: 56056, price: 120000,
    uz: 'Yangi yil kostyumi «Shoxcha» (plashli)', ru: 'Новогодний костюм «Рожки» (с накидкой)', en: 'Christmas costume “Horns” (with cape)',
    duz: 'Qizil ko\'ylak, plash, qora korset kamar, shoxchali bosh kiyim va qo\'lqop.', dru: 'Красное платье, накидка, чёрный корсетный пояс, ободок с рожками и перчатки.', den: 'Red dress, cape, black corset belt, horns headband and gloves.' },
  { post: 56065, price: 110000, skip: [6],
    uz: 'Yangi yil ko\'ylagi «Qorqiz»', ru: 'Новогоднее платье «Снегурочка»', en: 'Christmas dress “Snow Maiden”',
    duz: 'Yelkasi ochiq baxmal ko\'ylak, korset bog\'ichli, oq mo\'ynali bezak.', dru: 'Бархатное платье с открытыми плечами, корсетной шнуровкой и белым мехом.', den: 'Off-shoulder velvet dress with corset lacing and white fur.' },
  { post: 56074, extra: [56084], price: 100000, skip: [5, 6, 7],
    comp: [{ uz: 'To\'plam: bosh kiyim, bo\'yin bezagi, ko\'ylak, qo\'lqop (2 dona)', ru: 'Комплект: ободок, чокер, платье, перчатки (2 шт.)', en: 'Set: headband, choker, dress, gloves (2 pcs)' }],
    uz: 'Yangi yil kostyumi «Bug\'ucha»', ru: 'Новогодний костюм «Оленёнок»', en: 'Christmas costume “Reindeer”',
    duz: 'Qizil baxmal ko\'ylak, oq pom-pomlar, bug\'u shoxli bosh kiyim.', dru: 'Красное бархатное платье с помпонами и ободком с оленьими рожками.', den: 'Red velvet dress with pom-poms and reindeer antler headband.' },
  { post: 56085, price: 85000, skip: [5, 6],
    uz: 'Yangi yil ko\'ylagi «Yashil bant»', ru: 'Новогоднее платье «Зелёный бант»', en: 'Christmas dress “Green Bow”',
    duz: 'Qizil baxmal ko\'ylak, yashil bant, oq mo\'ynali bezak.', dru: 'Красное бархатное платье с зелёным бантом и белым мехом.', den: 'Red velvet dress with green bow and white fur.' },
  { post: 56093, price: 110000, skip: [5],
    uz: 'Yangi yil kostyumi «Pushti quyoncha»', ru: 'Новогодний костюм «Розовый зайчик»', en: 'Christmas costume “Pink Bunny”',
    duz: 'Pushti burmali ko\'ylak, oq fartuk va quyon quloqchalari.', dru: 'Розовое платье с оборками, белым фартуком и заячьими ушками.', den: 'Pink ruffled dress with white apron and bunny ears.' },
  { post: 56099, price: 100000,
    uz: 'Yangi yil ko\'ylagi «Oq bant»', ru: 'Новогоднее платье «Белый бант»', en: 'Christmas dress “White Bow”',
    duz: 'Qizil baxmal ko\'ylak, katta oq bant va kamar.', dru: 'Красное бархатное платье с большим белым бантом и поясом.', den: 'Red velvet dress with a big white bow and belt.' },
  { post: 56107, price: 90000, skip: [4, 6],
    uz: 'Yangi yil kostyumi «Qizil quyoncha»', ru: 'Новогодний костюм «Красный зайчик»', en: 'Christmas costume “Red Bunny”',
    duz: 'Qizil baxmal ko\'ylak, oq bant, qo\'lqop va quyon quloqchalari.', dru: 'Красное бархатное платье с белым бантом, перчатками и ушками.', den: 'Red velvet dress with white bow, gloves and bunny ears.' },
];

const ACCESSORIES = [
  { post: 56119, price: 5000, season: null, comp: [], imgs: () => thumb(56119),
    uz: 'Fosforli tatuirovkalar', ru: 'Светящиеся тату-наклейки', en: 'Glow-in-the-dark tattoos',
    duz: 'Qorong\'ida yonadigan vaqtinchalik tatuirovkalar.', dru: 'Временные тату, светящиеся в темноте.', den: 'Temporary tattoos that glow in the dark.' },
  { post: 56120, price: 50000, season: 'yangi-yil', comp: [NY], imgs: () => [...thumb(56120), ...thumb(56115)],
    uz: 'Yangi yil uzuklari', ru: 'Новогодние кольца', en: 'Christmas rings',
    duz: 'Yangi yil naqshli uzuklar, turli dizaynlar.', dru: 'Кольца с новогодним дизайном, разные модели.', den: 'Rings with Christmas designs, various styles.' },
];

/** Mahsulot yozuvlari (categoryIdBySlug: { slug: id }) */
function buildProducts(categoryIdBySlug, startSortOrder = 100) {
  let order = startSortOrder;
  const base = (p, categoryId, imgs, comp, season = 'yangi-yil') => ({
    nameUz: p.uz, nameRu: p.ru, nameEn: p.en,
    descUz: p.duz, descRu: p.dru, descEn: p.den,
    categoryId, priceRetail: p.price, priceWholesale: p.price, packSize: PACK,
    images: imgs, composition: comp, seasonTag: season, sortOrder: order++,
  });
  return [
    ...COSTUMES.map((p) => base(p, categoryIdBySlug['yangi-yil-kostyumlari'],
      [...images(p.post, p.skip), ...(p.extra || []).flatMap((x) => images(x))], [...(p.comp || []), NY])),
    ...ACCESSORIES.map((p) => base(p, categoryIdBySlug.aksessuarlar, p.imgs(), p.comp, p.season)),
  ];
}

module.exports = { CATEGORIES, buildProducts };

/**
 * Boshlang'ich ma'lumotlar: kategoriyalar, mahsulotlar, hikoyalar.
 * Rasmlar: uploads/tg/<kanal>/<post>_pN.jpg (Shoda Shop Telegram kanallaridan).
 * Hammasini keyin Admin Panel orqali o'zgartirish mumkin.
 *
 * Ishga tushirish: npm run seed
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const UPLOADS = path.join(__dirname, '..', 'uploads');

/** Post rasmlari ro'yxati: /uploads/tg/<kanal>/<id>_p*.jpg */
function postImages(channel, postId) {
  const dir = path.join(UPLOADS, 'tg', channel);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.startsWith(`${postId}_p`) && f.endsWith('.jpg'))
    .sort((a, b) => Number(a.match(/_p(\d+)/)[1]) - Number(b.match(/_p(\d+)/)[1]))
    .map((f) => `/uploads/tg/${channel}/${f}`);
}
function file(channel, name) {
  return fs.existsSync(path.join(UPLOADS, 'tg', channel, name)) ? `/uploads/tg/${channel}/${name}` : null;
}

const MOMIQ = { uz: 'Momiq — yumshoq va issiq mato', ru: 'Плюшевая — мягкая и тёплая ткань', en: 'Plush — soft and warm fabric' };
const DUBAI = { uz: 'Ishlab chiqarilgan: Dubay (BAA)', ru: 'Производство: Дубай (ОАЭ)', en: 'Made in Dubai (UAE)' };
const CHINA = { uz: 'Ishlab chiqarilgan: Xitoy', ru: 'Производство: Китай', en: 'Made in China' };
const SAMPLE_PRICE = {
  uz: 'Narx namuna sifatida ko\'rsatilgan, aniq narxni menejer aytadi.',
  ru: 'Цена указана как пример, точную цену сообщит менеджер.',
  en: 'Sample price shown — the manager will confirm the exact price.',
};

// Pachka o'lchami va optom narxi hozircha vaqtinchalik (Admin Paneldan o'zgartiriladi)
const PACK = 6;

const pijama = [
  { ch: 'shoda11Y', post: 56015, price: 180000, comp: [MOMIQ], season: 'qish',
    uz: 'Momiq pijama «Bantik»', ru: 'Плюшевая пижама «Бантик»', en: 'Plush pajama “Bow”',
    duz: 'Yumshoq momiq matodan, yoqasi bog\'ichli, yengi va shimi kruzheva bilan bezatilgan.',
    dru: 'Из мягкой плюшевой ткани, ворот на завязках, рукава и брюки украшены кружевом.',
    den: 'Soft plush fabric, tie neckline, lace trim on sleeves and trousers.' },
  { ch: 'shoda11Y', post: 56011, price: 160000, comp: [MOMIQ], season: 'qish',
    uz: 'Momiq pijama «Pushti»', ru: 'Плюшевая пижама «Розовая»', en: 'Plush pajama “Pink”',
    duz: 'Nozik pushti rangli momiq pijama, yoqasi kruzhevali.',
    dru: 'Нежно-розовая плюшевая пижама с кружевным воротом.',
    den: 'Soft pink plush pajama with a lace collar.' },
  { ch: 'shoda11Y', post: 56005, price: 180000, comp: [],
    uz: 'Kruzheva yoqali pijama', ru: 'Пижама с кружевным воротом', en: 'Lace collar pajama',
    duz: 'Kruzheva yoqa va yeng uchlari, erkin bichim.',
    dru: 'Кружевной ворот и манжеты, свободный крой.',
    den: 'Lace collar and cuffs, relaxed fit.' },
  { ch: 'shoda11Y', post: 55996, price: 190000, comp: [MOMIQ], season: 'yangi-yil',
    uz: 'Momiq pijama 3 talik «Qizil»', ru: 'Плюшевая пижама-тройка «Красная»', en: 'Plush 3-piece pajama “Red”',
    duz: 'Uch qismli to\'plam: mayka, ko\'ylak va shim. Kruzheva bezakli.',
    dru: 'Комплект из трёх частей: топ, рубашка и брюки. С кружевом.',
    den: 'Three-piece set: cami, shirt and trousers. Lace trim.' },
  { ch: 'shoda11Y', post: 55991, price: 180000, comp: [],
    uz: 'Kruzhevali pijama «Sut rang»', ru: 'Кружевная пижама «Молочная»', en: 'Lace pajama “Milk”',
    duz: 'Sut rangli, katta kruzheva yoqali pijama.',
    dru: 'Молочная пижама с большим кружевным воротником.',
    den: 'Milk-white pajama with a large lace collar.' },
  { ch: 'shoda11Y', post: 55982, price: 185000, comp: [],
    uz: 'Bantik naqshli pijama', ru: 'Пижама с принтом бантиков', en: 'Bow print pajama',
    duz: 'Oq fonda bantik naqshli, tugmali pijama.',
    dru: 'Пижама на пуговицах с принтом бантиков на белом фоне.',
    den: 'Button-up pajama with bow print on white.' },
  { ch: 'shoda11Y', post: 55973, price: 185000, comp: [],
    uz: 'Gulli pijama «Lavanda»', ru: 'Пижама с цветами «Лаванда»', en: 'Floral pajama “Lavender”',
    duz: 'Lavanda rang gulli naqsh, tugmali, kruzheva bezakli.',
    dru: 'Цветочный принт лавандового цвета, на пуговицах, с кружевом.',
    den: 'Lavender floral print, button-up, lace trim.' },
  { ch: 'shoda11Y', post: 55967, price: 190000, comp: [],
    uz: 'No\'xat naqshli pijama 3 talik', ru: 'Пижама-тройка в горошек', en: 'Polka dot 3-piece pajama',
    duz: 'Uch qismli: mayka, xalat va shim. Qora kruzheva bilan.',
    dru: 'Тройка: топ, халат и брюки. С чёрным кружевом.',
    den: 'Three-piece: cami, robe and trousers. Black lace trim.' },
  { ch: 'shoda11Y', post: 55959, price: null, comp: [],
    uz: 'Bantli pijama «Shaftoli»', ru: 'Пижама с бантом «Персик»', en: 'Bow pajama “Peach”',
    duz: 'Shaftoli rangli, katta bantli pijama.',
    dru: 'Персиковая пижама с большим бантом.',
    den: 'Peach pajama with a large bow.' },
];

const summerColors = [
  { post: 1428, hex: '#E53950', uz: 'Oq, qizil yuraklar', ru: 'Белая, красные сердца', en: 'White, red hearts' },
  { post: 1424, hex: '#2B2B2B', uz: 'Oq, qora yuraklar', ru: 'Белая, чёрные сердца', en: 'White, black hearts' },
  { post: 1420, hex: '#F06292', uz: 'Pushti yuraklar', ru: 'Розовые сердца', en: 'Pink hearts' },
  { post: 1417, hex: '#F3E5D0', uz: 'Sut rang «Love»', ru: 'Молочная «Love»', en: 'Cream “Love”' },
  { post: 1414, hex: '#F8BBD0', uz: 'Pushti, qora yuraklar', ru: 'Розовая, чёрные сердца', en: 'Pink, black hearts' },
  { post: 1410, hex: '#EFD9C6', uz: 'Qulupnay naqshli', ru: 'С клубничками', en: 'Strawberry print' },
];

const bodyColors = [
  { post: 1468, hex: '#C62828', uz: 'Qizil', ru: 'Красный', en: 'Red' },
  { post: 1464, hex: '#F4A6B8', uz: 'Pushti', ru: 'Розовый', en: 'Pink' },
  { post: 1460, hex: '#111111', uz: 'Qora', ru: 'Чёрный', en: 'Black' },
  { post: 1456, hex: '#6D1B2B', uz: 'Bordo', ru: 'Бордовый', en: 'Burgundy' },
  { post: 1452, hex: '#FFFFFF', uz: 'Oq', ru: 'Белый', en: 'White' },
];
const babydollColors = [
  { post: 1441, hex: '#F4A6B8', uz: 'Pushti', ru: 'Розовый', en: 'Pink' },
  { post: 1433, hex: '#A7D3F0', uz: 'Havorang', ru: 'Голубой', en: 'Sky blue' },
  { post: 1437, hex: '#E53935', uz: 'Qizil', ru: 'Красный', en: 'Red' },
  { post: 1439, hex: '#111111', uz: 'Qora', ru: 'Чёрный', en: 'Black' },
];

const parfyum = [
  { post: 545, price: 80000, comp: [DUBAI],
    uz: 'Boutique atirlari «Very Sexy Day»', ru: 'Ароматы Boutique «Very Sexy Day»', en: 'Boutique fragrances “Very Sexy Day”',
    duz: 'Dubayda ishlab chiqarilgan Boutique atirlari.', dru: 'Ароматы Boutique, производство Дубай.', den: 'Boutique fragrances made in Dubai.' },
  { post: 535, price: 120000, comp: [{ uz: 'Eau de parfum, 100 ml', ru: 'Eau de parfum, 100 мл', en: 'Eau de parfum, 100 ml' }],
    uz: 'VIP Collection atirlari', ru: 'Ароматы VIP Collection', en: 'VIP Collection fragrances',
    duz: 'Turli xil hidlar: Red Kiss va boshqalar. Narx 120 000 so\'mdan.', dru: 'Разные ароматы: Red Kiss и другие. Цена от 120 000 сум.', den: 'Various scents incl. Red Kiss. From 120,000 UZS.' },
  { post: 532, price: 120000, comp: [DUBAI],
    uz: 'VIP atiri «Sexy Lady»', ru: 'Аромат VIP «Sexy Lady»', en: 'VIP fragrance “Sexy Lady”',
    duz: 'VIP kolleksiyasidan ayollar atiri.', dru: 'Женский аромат из коллекции VIP.', den: 'Women\'s fragrance from the VIP collection.' },
  { post: 528, price: 140000, comp: [DUBAI],
    uz: 'Boutique atiri «My Story»', ru: 'Аромат Boutique «My Story»', en: 'Boutique fragrance “My Story”',
    duz: 'Sugar, Marshmallow va boshqa hidlar.', dru: 'Ароматы Sugar, Marshmallow и другие.', den: 'Sugar, Marshmallow and other scents.' },
  { post: 523, price: 100000, comp: [DUBAI],
    uz: 'Dubay xushbo\'ylagichi (osvejitel)', ru: 'Освежитель воздуха из Дубая', en: 'Dubai air freshener',
    duz: 'Dubaydan original xushbo\'ylagich.', dru: 'Оригинальный освежитель из Дубая.', den: 'Original air freshener from Dubai.' },
  { post: 503, price: 30000, comp: [],
    uz: 'Boutique misk (intim zona uchun)', ru: 'Мускус Boutique (для интимных зон)', en: 'Boutique musk (intimate care)',
    duz: 'Qo\'llash juda oson.', dru: 'Очень прост в применении.', den: 'Very easy to apply.' },
  { post: 500, extra: [499], price: 120000,
    comp: [{ uz: 'Shampun-balzam, dush geli, loson', ru: 'Шампунь-бальзам, гель для душа, лосьон', en: 'Shampoo-conditioner, shower gel, lotion' }, DUBAI],
    uz: 'Hamidi Luxury «Oud Rose» to\'plami', ru: 'Набор Hamidi Luxury «Oud Rose»', en: 'Hamidi Luxury “Oud Rose” set',
    duz: 'Sovg\'a qutisidagi to\'plam.', dru: 'Набор в подарочной коробке.', den: 'Set in a gift box.' },
  { post: 498, price: 100000, comp: [],
    uz: 'Hamidi shampun va balzam', ru: 'Шампунь и бальзам Hamidi', en: 'Hamidi shampoo & conditioner',
    duz: 'Hamidi brendidan shampun va balzam.', dru: 'Шампунь и бальзам бренда Hamidi.', den: 'Shampoo and conditioner by Hamidi.' },
  { post: 487, price: 40000, comp: [],
    uz: 'Kir uchun xushbo\'y qo\'shimcha', ru: 'Ароматизатор для белья', en: 'Laundry scent booster',
    duz: 'Kir yuvish mashinasiga kukun yoki gel bilan birga solinadi. Kiyimga yoqimli hid beradi.',
    dru: 'Добавляется в стиральную машину вместе с порошком или гелем. Придаёт белью приятный аромат.',
    den: 'Add to the washing machine with powder or gel for fresh-smelling laundry.' },
  { post: 518, price: 60000, comp: [], video: '518_v0.mp4', images: ['518_t0.jpg'],
    uz: 'Talk', ru: 'Тальк', en: 'Talc',
    duz: 'Xushbo\'y talk.', dru: 'Ароматный тальк.', den: 'Scented talc.' },
];

function money(price) {
  // Noma'lum narx: namuna (dona 30 000, optom 25 000)
  if (price == null) return { priceRetail: 30000, priceWholesale: 25000, sample: true };
  return { priceRetail: price, priceWholesale: price, sample: false };
}

function desc(p, sample) {
  const add = (a, b) => (sample ? `${a}\n${b}` : a);
  return {
    descUz: add(p.duz || '', SAMPLE_PRICE.uz).trim(),
    descRu: add(p.dru || '', SAMPLE_PRICE.ru).trim(),
    descEn: add(p.den || '', SAMPLE_PRICE.en).trim(),
  };
}

async function main() {
  // Himoya: katalog bor bo'lsa, faqat --force bilan qayta yoziladi (Admin Paneldagi o'zgarishlar o'chib ketmasin)
  const existing = await prisma.product.count();
  if (existing > 0 && !process.argv.includes('--force')) {
    console.log(`Bazada ${existing} ta mahsulot bor. Katalogni qayta yozish uchun: npm run seed -- --force`);
    return;
  }
  // Diqqat: katalog (kategoriya, mahsulot, hikoya) qaytadan yoziladi. Buyurtmalar va mijozlarga tegilmaydi.
  console.log('Katalog qaytadan yozilmoqda...');
  await prisma.story.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();

  const [cPij, cPin, cPar] = await Promise.all([
    prisma.category.create({ data: { slug: 'pijama', nameUz: 'Pijama', nameRu: 'Пижамы', nameEn: 'Pajamas', sortOrder: 1 } }),
    prisma.category.create({ data: { slug: 'pinuar', nameUz: 'Pinuar', nameRu: 'Пеньюары', nameEn: 'Lingerie', sortOrder: 2 } }),
    prisma.category.create({ data: { slug: 'parfyum', nameUz: 'Parfyum', nameRu: 'Парфюм', nameEn: 'Perfume', sortOrder: 3 } }),
  ]);

  let order = 0;
  const products = [];

  for (const p of pijama) {
    const m = money(p.price);
    products.push({
      nameUz: p.uz, nameRu: p.ru, nameEn: p.en, ...desc(p, m.sample),
      categoryId: cPij.id, priceRetail: m.priceRetail, priceWholesale: m.priceWholesale, packSize: PACK,
      images: postImages(p.ch, p.post), composition: p.comp, seasonTag: p.season || null, sortOrder: order++,
    });
  }

  // Yozgi to'plam: har bir naqsh alohida rang
  const summer = summerColors.map((c) => ({
    nameUz: c.uz, nameRu: c.ru, nameEn: c.en, hex: c.hex, images: postImages('shoda_shop_uz', c.post),
  }));
  products.push({
    nameUz: 'Yozgi shortikli pijama', nameRu: 'Летняя пижама с шортами', nameEn: 'Summer shorts pajama',
    descUz: 'Yengil mayka va shortik. Bir nechta naqsh.', descRu: 'Лёгкий топ и шорты. Несколько принтов.', descEn: 'Light cami and shorts. Several prints.',
    categoryId: cPij.id, priceRetail: 40000, priceWholesale: 40000, packSize: PACK,
    colors: summer, sizes: ['M', 'L', 'XL', 'XXL'], images: summer[0].images,
    composition: [CHINA], seasonTag: 'yoz', sortOrder: order++,
  });

  const mk = (list) => list.map((c) => ({ nameUz: c.uz, nameRu: c.ru, nameEn: c.en, hex: c.hex, images: postImages('shoda_shop_uz', c.post) }));
  const body = mk(bodyColors);
  const baby = mk(babydollColors);
  const sp = money(null);
  products.push({
    nameUz: 'To\'rli bodi «Volan»', nameRu: 'Боди из сетки «Волан»', nameEn: 'Mesh bodysuit “Ruffle”',
    ...desc({ duz: 'Yengil to\'r matodan, yoqasi volanli. 5 xil rang.', dru: 'Из лёгкой сетки, ворот с воланами. 5 цветов.', den: 'Light mesh with ruffled neckline. 5 colours.' }, true),
    categoryId: cPin.id, priceRetail: sp.priceRetail, priceWholesale: sp.priceWholesale, packSize: PACK,
    colors: body, images: body[0].images, sortOrder: order++,
  });
  products.push({
    nameUz: 'Gulli babydoll', nameRu: 'Бэбидолл с цветами', nameEn: 'Floral babydoll',
    ...desc({ duz: 'Gul aplikatsiyali, yelkasi ochiq to\'r babydoll. 4 xil rang.', dru: 'Бэбидолл из сетки с цветочной аппликацией и открытыми плечами. 4 цвета.', den: 'Mesh babydoll with floral appliqué and off-shoulder sleeves. 4 colours.' }, true),
    categoryId: cPin.id, priceRetail: sp.priceRetail, priceWholesale: sp.priceWholesale, packSize: PACK,
    colors: baby, images: baby[0].images, sortOrder: order++,
  });

  for (const p of parfyum) {
    const ch = 'shoda_shop_uz_parfume';
    const images = p.images
      ? p.images.map((f) => file(ch, f)).filter(Boolean)
      : [p.post, ...(p.extra || [])].flatMap((id) => postImages(ch, id));
    const m = money(p.price);
    products.push({
      nameUz: p.uz, nameRu: p.ru, nameEn: p.en, ...desc(p, m.sample),
      categoryId: cPar.id, priceRetail: m.priceRetail, priceWholesale: m.priceWholesale, packSize: PACK,
      images, video: p.video ? file(ch, p.video) : null, composition: p.comp, sortOrder: order++,
    });
  }

  // @shoda11Y, 2026-12-12: yangi yil kostyumlari va aksessuarlar (alohida kategoriyalar)
  const dec12 = require('./data/shoda11Y-2026-12-12');
  const newCats = {};
  for (const c of dec12.CATEGORIES) newCats[c.slug] = (await prisma.category.create({ data: c })).id;
  products.push(...dec12.buildProducts(newCats));

  for (const data of products) await prisma.product.create({ data });
  console.log(`Mahsulotlar: ${products.length}`);

  const up = (name) => (fs.existsSync(path.join(UPLOADS, 'stories', name)) ? `/uploads/stories/${name}` : null);
  const stories = [
    { titleUz: "Do'konimiz", titleRu: 'Наш магазин', titleEn: 'Our shop', video: file('shoda_shop_uz', '1432_v0.mp4'), cover: up('logo.jpg') },
    { titleUz: 'Mahsulotlarimiz', titleRu: 'Наши товары', titleEn: 'Our products', video: up('mahsulotlarimiz.mp4'), cover: file('shoda11Y', '55982_p0.jpg') },
    { titleUz: 'Mijozlar fikri', titleRu: 'Отзывы клиентов', titleEn: 'Customer reviews', video: null, cover: up('logo.jpg') },
    { titleUz: 'Pijamalar', titleRu: 'Пижамы', titleEn: 'Pajamas', video: file('shoda11Y', '56031_v0.mp4'), cover: file('shoda11Y', '56015_p0.jpg') },
    { titleUz: 'Parfyumlar', titleRu: 'Парфюмерия', titleEn: 'Perfumes', video: file('shoda_shop_uz_parfume', '518_v0.mp4'), cover: file('shoda_shop_uz_parfume', '528_p0.jpg') },
  ];
  for (const [i, s] of stories.entries()) await prisma.story.create({ data: { ...s, media: s.video ? [s.video] : [], sortOrder: i } });
  console.log(`Hikoyalar: ${stories.length}`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());

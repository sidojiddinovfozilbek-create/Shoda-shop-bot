const prisma = require('../database/connection');

const ORDER = [{ sortOrder: 'asc' }, { id: 'desc' }];

/** Mini App katalogi: faqat mavjud mahsulotlar (tugaganlari ko'rinmaydi) */
function listPublic({ categoryId } = {}) {
  return prisma.product.findMany({
    where: { inStock: true, ...(categoryId ? { categoryId } : {}) },
    orderBy: ORDER,
  });
}
const listAll = () => prisma.product.findMany({ orderBy: ORDER, include: { category: true } });
const findById = (id) => prisma.product.findUnique({ where: { id } });
const findMany = (ids) => prisma.product.findMany({ where: { id: { in: ids } } });
// Asosiy rasm faqat bitta mahsulotda: yangisi belgilansa, boshqalardan olinadi
const create = (data) =>
  prisma.$transaction(async (tx) => {
    if (data.isHero) await tx.product.updateMany({ where: { isHero: true }, data: { isHero: false } });
    if (data.stock === 0) data.inStock = false;
    return tx.product.create({ data });
  });
const update = (id, data) =>
  prisma.$transaction(async (tx) => {
    if (data.isHero) await tx.product.updateMany({ where: { isHero: true, NOT: { id } }, data: { isHero: false } });
    // Ombor: soni 0 bo'lsa — «Tugagan»; Admin sonini ko'paytirsa — o'zi «Mavjud»ga qaytadi
    if (data.stock != null) {
      const old = await tx.product.findUnique({ where: { id }, select: { stock: true } });
      if (data.stock === 0) data.inStock = false;
      else if (old && (old.stock == null || data.stock > old.stock)) data.inStock = true;
    }
    return tx.product.update({ where: { id }, data });
  });
const remove = (id) => prisma.product.delete({ where: { id } });

const int = (v) => (v === '' || v == null ? null : Math.max(0, Math.round(Number(v))) || 0);
const str = (v) => (v == null ? '' : String(v).trim());
const strList = (v) => (Array.isArray(v) ? v.map(str).filter(Boolean) : []);

/** Chegirmali narx (100 so'mgacha yaxlitlanadi). Mini App'da ham xuddi shu formula */
const discounted = (price, pct) => (pct > 0 ? Math.round((price * (100 - pct)) / 100 / 100) * 100 : price);

/** Sotuv narxi (1 dona): chegirma narxi asosiy narxdan kam bo'lsa — o'sha */
function effectivePrice(p, mode) {
  const base = mode === 'optom' ? p.priceWholesale : p.priceRetail;
  const sale = mode === 'optom' ? p.salePriceWholesale : p.salePriceRetail;
  return sale && sale > 0 && sale < base ? sale : base;
}

/** Admin formasidan kelgan ma'lumotni tekshirib, bazaga mos qiladi */
function pick(b) {
  const d = {};
  for (const k of ['nameUz', 'nameRu', 'nameEn', 'descUz', 'descRu', 'descEn', 'countryUz', 'countryRu', 'countryEn', 'qualityUz', 'qualityRu', 'qualityEn']) {
    if (b[k] != null) d[k] = str(b[k]);
  }
  if (b.code != null) d.code = str(b.code).slice(0, 40);
  if (b.categoryId != null) d.categoryId = Number(b.categoryId);
  for (const k of ['priceRetail', 'priceWholesale']) if (b[k] != null) d[k] = int(b[k]) ?? 0;
  if (b.packSize != null) d.packSize = Math.max(1, int(b.packSize) || 1);
  for (const k of ['oldPriceRetail', 'oldPriceWholesale']) if (k in b) d[k] = int(b[k]) || null;
  if (b.colors != null) {
    d.colors = (Array.isArray(b.colors) ? b.colors : []).map((c) => ({
      nameUz: str(c.nameUz), nameRu: str(c.nameRu), nameEn: str(c.nameEn),
      hex: /^#[0-9a-f]{6}$/i.test(c.hex) ? c.hex : '#cccccc',
      images: strList(c.images),
    })).filter((c) => c.nameUz || c.nameRu || c.nameEn);
  }
  if (b.sizes != null) d.sizes = strList(b.sizes);
  if (b.images != null) d.images = strList(b.images);
  if ('video' in b) d.video = str(b.video) || null;
  if (b.composition != null) {
    d.composition = (Array.isArray(b.composition) ? b.composition : [])
      .map((c) => ({ uz: str(c.uz), ru: str(c.ru), en: str(c.en) }))
      .filter((c) => c.uz || c.ru || c.en);
  }
  if (b.inStock != null) d.inStock = Boolean(b.inStock);
  if (b.isRecommended != null) d.isRecommended = Boolean(b.isRecommended);
  if (b.isHero != null) d.isHero = Boolean(b.isHero);
  for (const k of ['salePriceRetail', 'salePriceWholesale']) if (k in b) d[k] = int(b[k]) || null;
  if (b.discountPercent != null) d.discountPercent = Math.min(90, Math.max(0, Math.round(Number(b.discountPercent) || 0)));
  if ('stock' in b) d.stock = b.stock === '' || b.stock == null ? null : Math.max(0, Math.round(Number(b.stock) || 0));
  if ('seasonTag' in b) d.seasonTag = str(b.seasonTag) || null;
  if (b.sortOrder != null) d.sortOrder = Number(b.sortOrder) || 0;
  return d;
}

/** Kodni solishtirish uchun: "A-105", "a 105" va "#A105" — bitta kod */
const codeKey = (s) => str(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

/** Shu kod boshqa mahsulotda bormi */
async function codeTaken(code, exceptId) {
  const key = codeKey(code);
  if (!key) return false;
  const rows = await prisma.product.findMany({ where: { NOT: { code: '' } }, select: { id: true, code: true } });
  return rows.some((r) => r.id !== exceptId && codeKey(r.code) === key);
}

/** Ruscha/inglizcha bo'sh maydonlarni o'zbekchadan avtomatik tarjima qiladi */
async function autoTranslate(d) {
  const { fillFields, fillTriple } = require('../utils/translate');
  await fillFields(d, ['name', 'desc', 'country', 'quality']);
  if (Array.isArray(d.colors)) {
    await Promise.all(d.colors.map((c) => fillFields(c, ['name'])));
  }
  if (Array.isArray(d.composition)) {
    await Promise.all(
      d.composition.map(async (c) => {
        if (!c.uz || (c.ru && c.en)) return;
        const t = await fillTriple(c.uz, c.ru, c.en);
        c.ru = c.ru || t.ru;
        c.en = c.en || t.en;
      }),
    );
  }
  return d;
}

module.exports = { effectivePrice, discounted, listPublic, listAll, findById, findMany, create, update, remove, pick, codeTaken, autoTranslate };

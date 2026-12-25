const prisma = require('../database/connection');
const Product = require('./Product');
const config = require('../config/default');
const bts = require('../config/bts');
const posts = require('../config/posts');
const Setting = require('./Setting');

const STATUSES = ['ACCEPTED', 'SHIPPING', 'CANCELLED'];
/** Xarid turiga qarab ruxsat etilgan yetkazish usullari */
const DELIVERY = {
  dona: ['BTS', 'EMU', 'UNEX', 'YANDEX'],
  optom: ['BTS', 'EMU', 'UNEX', 'PICKUP', 'DRIVER'],
};
/** Naqd to'lash mumkin bo'lgan usullar (qolganlarida faqat karta) */
const CASH_DELIVERY = ['PICKUP', 'DRIVER'];

class OrderError extends Error {
  constructor(code, status = 400) { super(code); this.code = code; this.status = status; }
}

/**
 * Savatchadagi narsalarni bazadagi narx bo'yicha hisoblaydi.
 * Mijozdan kelgan narxga ishonilmaydi.
 * items: [{ productId, colorIndex, size, qty }]
 * dona: qty = dona soni, narx = priceRetail
 * optom: raw.unit = 'piece' — donalab (qty = dona), aks holda pachka (qty = pachka soni); narx ikkalasida ham priceWholesale
 */
async function priceItems(rawItems, mode) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) throw new OrderError('EMPTY_CART');
  if (rawItems.length > 100) throw new OrderError('TOO_MANY_ITEMS');
  const ids = [...new Set(rawItems.map((i) => Number(i.productId)).filter(Boolean))];
  const products = await Product.findMany(ids);
  const byId = new Map(products.map((p) => [p.id, p]));

  const items = rawItems.map((raw) => {
    const p = byId.get(Number(raw.productId));
    if (!p) throw new OrderError('PRODUCT_NOT_FOUND');
    if (!p.inStock) throw new OrderError('OUT_OF_STOCK');
    const qty = Math.floor(Number(raw.qty));
    if (!(qty >= 1 && qty <= 999)) throw new OrderError('BAD_QTY');

    const colors = Array.isArray(p.colors) ? p.colors : [];
    let color = null;
    if (colors.length) {
      const idx = Number(raw.colorIndex);
      color = colors[Number.isInteger(idx) && idx >= 0 && idx < colors.length ? idx : 0];
    }
    let size = null;
    if (p.sizes.length) {
      size = p.sizes.includes(raw.size) ? raw.size : null;
      if (!size) throw new OrderError('SIZE_REQUIRED');
    }

    const byPack = mode === 'optom' && raw.unit !== 'piece';
    const packSize = byPack ? Math.max(1, p.packSize) : 1;
    const unitPrice = Product.effectivePrice(p, mode);
    const lineTotal = unitPrice * packSize * qty;
    const image = (color && color.images && color.images[0]) || p.images[0] || null;
    return {
      productId: p.id,
      name: { uz: p.nameUz, ru: p.nameRu, en: p.nameEn },
      image,
      color: color ? { uz: color.nameUz, ru: color.nameRu, en: color.nameEn, hex: color.hex } : null,
      colorIndex: color ? colors.indexOf(color) : null,
      size,
      qty,
      unit: byPack ? 'pack' : 'piece',
      packSize,
      unitPrice,
      lineTotal,
    };
  });
  const total = items.reduce((s, i) => s + i.lineTotal, 0);
  return { items, total };
}

const str = (v, max = 300) => String(v ?? '').trim().slice(0, max);

/**
 * Buyurtma shakli.
 * Pochta (BTS, EMU, UNEX): btsMode = BRANCH (viloyat + filial) yoki HOME (viloyat + shahar/tuman + manzil).
 * BTS narxi serverda tarif bo'yicha taxminan hisoblanadi; EMU va UNEX narxini pochta hisoblaydi (0).
 */
function validateForm(b, mode) {
  const f = {
    customerName: str(b.customerName, 100),
    phone: str(b.phone, 30),
    region: str(b.region, 60),
    city: str(b.city, 80),
    address: str(b.address, 300),
    delivery: DELIVERY[mode].includes(b.delivery) ? b.delivery : null,
    btsMode: null,
    btsBranch: null,
    deliveryFee: 0,
    driver: undefined,
    shopName: str(b.shopName, 100) || null,
    comment: str(b.comment, 1000) || null,
  };
  if (!f.customerName) throw new OrderError('NAME_REQUIRED');
  if (f.phone.replace(/\D/g, '').length < 9) throw new OrderError('PHONE_REQUIRED');
  if (!f.delivery) throw new OrderError('DELIVERY_REQUIRED');
  if (f.delivery === 'PICKUP') {
    f.region = '';
    f.city = '';
    f.address = '';
    return f;
  }
  if (f.delivery === 'YANDEX') {
    if (!f.address) throw new OrderError('YANDEX_ADDRESS_REQUIRED');
    f.region = 'Toshkent shahri';
    f.city = '';
    return f;
  }
  if (f.delivery === 'DRIVER') {
    const d = b.driver || {};
    f.driver = { name: str(d.name, 100), phone: str(d.phone, 30), car: str(d.car, 30), place: str(d.place, 300) };
    if (!f.driver.name || !f.driver.car || !f.driver.place || f.driver.phone.replace(/\D/g, '').length < 9) throw new OrderError('DRIVER_REQUIRED');
    f.region = '';
    f.city = '';
    f.address = '';
    return f;
  }
  const regionKey = str(b.regionKey, 40);
  if (!regionKey || !(regionKey in bts.ZONES) || !f.region) throw new OrderError('ADDRESS_REQUIRED');
  f.btsMode = b.btsMode === 'HOME' ? 'HOME' : 'BRANCH';
  if (f.btsMode === 'BRANCH') {
    const br = posts.findBranch(f.delivery, regionKey, str(b.btsBranchCode, 10));
    if (!br) throw new OrderError('BRANCH_REQUIRED');
    // UNEX rasmiy filial raqamlarini e'lon qilmaydi (bizdagi kod faqat ichki)
    f.btsBranch = `${f.delivery === 'UNEX' ? '' : `#${br.code} `}${br.name} — ${br.address}`;
    f.city = bts.normDistrict(br.district);
    f.address = br.address;
  } else if (!f.city || !f.address) {
    throw new OrderError('ADDRESS_REQUIRED');
  }
  f.deliveryFee = f.delivery === 'BTS' ? bts.deliveryFee(regionKey, f.btsMode) : 0;
  f.regionKey = regionKey;
  f.btsBranchCode = f.btsMode === 'BRANCH' ? str(b.btsBranchCode, 10) : null;
  return f;
}

async function createForUser(user, body) {
  const mode = user.mode === 'optom' ? 'optom' : 'dona';
  const form = validateForm(body, mode);
  const paymentStatus = body.payment === 'CASH' && CASH_DELIVERY.includes(form.delivery) ? 'CASH' : 'WAITING';
  const cartFee = form.delivery === 'DRIVER' ? (await Setting.cartFee()) || 0 : 0;
  const raw = Array.isArray(body.items) ? [...body.items] : [];
  let orderBump = false;
  if (body.orderBump && config.shop.orderBumpEnabled && config.shop.orderBumpProductId) {
    raw.push({ productId: config.shop.orderBumpProductId, qty: 1 });
    orderBump = true;
  }
  const { items, total } = await priceItems(raw, mode);
  const { regionKey, btsBranchCode, ...orderFields } = form;
  const savedForm = {
    customerName: form.customerName, phone: form.phone, region: form.region, regionKey, city: form.city,
    address: form.btsMode === 'HOME' || form.delivery === 'YANDEX' ? form.address : '', delivery: form.delivery, btsMode: form.btsMode, btsBranchCode, shopName: form.shopName,
    driver: form.driver || user.savedForm?.driver || null,
  };

  return prisma.$transaction(async (tx) => {
    // Ombor: buyurtma berilishi bilan mahsulot soni kamayadi (yetmasa — buyurtma qabul qilinmaydi)
    await reserveStock(tx, items);
    const order = await tx.order.create({
      data: { userId: user.id, items, total, mode, ...orderFields, status: 'ACCEPTED', paymentStatus, cartFee, orderBump, stockApplied: true },
    });
    await tx.user.update({
      where: { id: user.id },
      data: { savedForm, ...(user.phone ? {} : { phone: form.phone }) },
    });
    return order;
  });
}

const listForUser = (userId) => prisma.order.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 50 });

/** Admin ro'yxati: eng yangilari birinchi, take — nechta (50 dan 1000 gacha) */
function listAdmin({ status, mode, q, take } = {}) {
  take = Math.min(Math.max(Number(take) || 50, 1), 1000);
  const where = {};
  if (STATUSES.includes(status)) where.status = status;
  if (['dona', 'optom'].includes(mode)) where.mode = mode;
  if (q) {
    const n = Number(String(q).replace('#', ''));
    where.OR = [
      { customerName: { contains: q, mode: 'insensitive' } },
      { phone: { contains: q } },
      ...(Number.isInteger(n) && n > 0 ? [{ id: n }] : []),
    ];
  }
  return prisma.order.findMany({
    where, orderBy: { createdAt: 'desc' }, take,
    include: { user: { select: { telegramId: true, username: true, language: true, firstName: true } } },
  });
}

/** Karta to'lovi: chek rasmi. Faqat egasi va faqat to'lov kutilayotganda */
async function saveReceipt(id, userId, file) {
  return prisma.$transaction(async (tx) => {
    const { count } = await tx.order.updateMany({
      where: { id, userId, paymentStatus: 'WAITING', status: { not: 'CANCELLED' } },
      data: { paymentStatus: 'REVIEW', receiptAt: new Date() },
    });
    if (!count) throw new OrderError('RECEIPT_NOT_ALLOWED', 409);
    const data = { mime: file.mimetype, data: file.buffer };
    await tx.receipt.upsert({ where: { orderId: id }, create: { orderId: id, ...data }, update: data });
    return tx.order.findUnique({ where: { id } });
  });
}

const receipt = (orderId) => prisma.receipt.findUnique({ where: { orderId } });

/** Admin: PAID — to'lov tasdiqlandi, WAITING — rad etildi (chek o'chadi, mijoz qayta yuklaydi) */
async function setPayment(id, next) {
  if (!['PAID', 'WAITING'].includes(next)) throw new OrderError('BAD_STATUS');
  return prisma.$transaction(async (tx) => {
    const { count } = await tx.order.updateMany({
      where: { id, status: { not: 'CANCELLED' }, paymentStatus: { in: next === 'PAID' ? ['WAITING', 'REVIEW'] : ['REVIEW', 'PAID'] } },
      data: next === 'PAID' ? { paymentStatus: 'PAID', countedAt: new Date() } : { paymentStatus: 'WAITING', countedAt: null, receiptAt: null },
    });
    if (!count) throw new OrderError('PAYMENT_CHANGED', 409);
    if (next === 'WAITING') await tx.receipt.deleteMany({ where: { orderId: id } });
    return tx.order.findUnique({ where: { id }, include: { user: { select: { telegramId: true, language: true } } } });
  });
}

/** Statistikaga qachon kiradi: karta — to'lov tasdiqlanganda, naqd (va eski buyurtmalar) — jo'natilganda */
function countedAt(order, status) {
  if (status === 'CANCELLED') return null;
  const counts = order.paymentStatus === 'PAID' || ((order.paymentStatus === 'CASH' || !order.paymentStatus) && status === 'SHIPPING');
  return counts ? order.countedAt || new Date() : null;
}

async function setStatus(id, status) {
  if (!STATUSES.includes(status)) throw new OrderError('BAD_STATUS');
  return prisma.$transaction(async (tx) => {
    const current = await tx.order.findUnique({ where: { id } });
    if (!current) throw new OrderError('NOT_FOUND', 404);
    // Ombor: buyurtma berilganda kamaygan bo'ladi; bekor qilinsa — qaytadi, bekordan qayta tiklansa — yana kamayadi.
    // Ikki marta hisoblanmaydi (stockApplied).
    const deduct = status !== 'CANCELLED' && !current.stockApplied;
    const restore = status === 'CANCELLED' && current.stockApplied;
    if (deduct || restore) await applyStock(tx, current.items, deduct ? -1 : 1);
    return tx.order.update({
      where: { id },
      data: { status, countedAt: countedAt(current, status), ...(deduct ? { stockApplied: true } : {}), ...(restore ? { stockApplied: false } : {}) },
      include: { user: { select: { telegramId: true, language: true } } },
    });
  });
}

/** Har mahsulot bo'yicha jami dona soni (optomda pachka × pachkadagi dona) */
function piecesByProduct(items) {
  const pieces = new Map();
  for (const it of Array.isArray(items) ? items : []) {
    const n = Number(it.qty || 0) * Math.max(1, Number(it.packSize || 1));
    pieces.set(it.productId, (pieces.get(it.productId) || 0) + n);
  }
  return pieces;
}

/**
 * Yangi buyurtma uchun mahsulot sonini kamaytiradi. Soni kiritilmagan (null) mahsulotlarga tegmaydi.
 * Yetarli bo'lmasa — OUT_OF_STOCK (bir vaqtda ikki buyurtma bo'lsa ham manfiyga tushmaydi). 0 da — «Tugagan».
 */
async function reserveStock(tx, items) {
  for (const [productId, n] of piecesByProduct(items)) {
    const p = await tx.product.findUnique({ where: { id: productId }, select: { stock: true } });
    if (!p || p.stock == null) continue;
    const { count } = await tx.product.updateMany({
      where: { id: productId, stock: { gte: n } },
      data: { stock: { decrement: n } },
    });
    if (!count) throw new OrderError('OUT_OF_STOCK');
    await tx.product.updateMany({ where: { id: productId, stock: { lte: 0 } }, data: { inStock: false } });
  }
}

/**
 * Mahsulot sonini o'zgartiradi (sign: -1 kamaytirish, +1 qaytarish).
 * Soni kiritilmagan (null) mahsulotlarga tegmaydi. 0 bo'lsa — «Tugagan», qaytib ko'paysa — «Mavjud».
 */
async function applyStock(tx, items, sign) {
  for (const [productId, n] of piecesByProduct(items)) {
    const p = await tx.product.findUnique({ where: { id: productId }, select: { stock: true } });
    if (!p || p.stock == null) continue;
    const stock = Math.max(0, p.stock + sign * n);
    await tx.product.update({
      where: { id: productId },
      data: { stock, ...(stock === 0 ? { inStock: false } : sign > 0 ? { inStock: true } : {}) },
    });
  }
}

async function counts() {
  const rows = await prisma.order.groupBy({ by: ['status'], _count: { _all: true } });
  return Object.fromEntries(rows.map((r) => [r.status, r._count._all]));
}

module.exports = { priceItems, createForUser, listForUser, listAdmin, setStatus, setPayment, saveReceipt, receipt, counts, STATUSES, OrderError };

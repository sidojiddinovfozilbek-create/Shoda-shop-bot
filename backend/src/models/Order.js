const prisma = require('../database/connection');
const Product = require('./Product');
const config = require('../config/default');
const bts = require('../config/bts');

const STATUSES = ['NEW', 'ACCEPTED', 'SHIPPING', 'DELIVERED', 'CANCELLED'];
const DELIVERY = ['BTS', 'PICKUP'];

class OrderError extends Error {
  constructor(code, status = 400) { super(code); this.code = code; this.status = status; }
}

/**
 * Savatchadagi narsalarni bazadagi narx bo'yicha hisoblaydi.
 * Mijozdan kelgan narxga ishonilmaydi.
 * items: [{ productId, colorIndex, size, qty }]
 * dona: qty = dona soni, narx = priceRetail
 * optom: qty = pachka soni, narx = priceWholesale (1 dona) * packSize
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

    const packSize = mode === 'optom' ? Math.max(1, p.packSize) : 1;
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
      unit: mode === 'optom' ? 'pack' : 'piece',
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
 * BTS: btsMode = BRANCH (viloyat + filial) yoki HOME (viloyat + shahar/tuman + manzil).
 * Yetkazish narxi serverda BTS tarifi bo'yicha hisoblanadi.
 */
function validateForm(b) {
  const f = {
    customerName: str(b.customerName, 100),
    phone: str(b.phone, 30),
    region: str(b.region, 60),
    city: str(b.city, 80),
    address: str(b.address, 300),
    delivery: DELIVERY.includes(b.delivery) ? b.delivery : null,
    btsMode: null,
    btsBranch: null,
    deliveryFee: 0,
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
  const regionKey = str(b.regionKey, 40);
  if (!regionKey || !(regionKey in bts.ZONES) || !f.region) throw new OrderError('ADDRESS_REQUIRED');
  f.btsMode = b.btsMode === 'HOME' ? 'HOME' : 'BRANCH';
  if (f.btsMode === 'BRANCH') {
    const br = bts.findBranch(regionKey, str(b.btsBranchCode, 10));
    if (!br) throw new OrderError('BRANCH_REQUIRED');
    f.btsBranch = `#${br.code} ${br.name} — ${br.address}`;
    f.city = bts.normDistrict(br.district);
    f.address = br.address;
  } else if (!f.city || !f.address) {
    throw new OrderError('ADDRESS_REQUIRED');
  }
  f.deliveryFee = bts.deliveryFee(regionKey, f.btsMode);
  f.regionKey = regionKey;
  f.btsBranchCode = f.btsMode === 'BRANCH' ? str(b.btsBranchCode, 10) : null;
  return f;
}

async function createForUser(user, body) {
  const mode = user.mode === 'optom' ? 'optom' : 'dona';
  const form = validateForm(body);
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
    address: form.btsMode === 'HOME' ? form.address : '', delivery: form.delivery, btsMode: form.btsMode, btsBranchCode, shopName: form.shopName,
  };

  return prisma.$transaction(async (tx) => {
    // Ombor: buyurtma berilishi bilan mahsulot soni kamayadi (yetmasa — buyurtma qabul qilinmaydi)
    await reserveStock(tx, items);
    const order = await tx.order.create({
      data: { userId: user.id, items, total, mode, ...orderFields, orderBump, stockApplied: true },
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
      data: { status, ...(deduct ? { stockApplied: true } : {}), ...(restore ? { stockApplied: false } : {}) },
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

module.exports = { priceItems, createForUser, listForUser, listAdmin, setStatus, counts, STATUSES, OrderError };

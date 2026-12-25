/**
 * Statistika (Admin Panel): oylik va yillik sarhisob.
 * Faqat countedAt bor buyurtmalar kiradi (qarang: Order.countedAt) — Toshkent vaqti bo'yicha.
 */
const prisma = require('../database/connection');

const TZ = 5 * 3600 * 1000; // Toshkent: UTC+5
const local = (d) => new Date(d.getTime() + TZ);
const monthKey = (y, m) => `${y}-${String(m + 1).padStart(2, '0')}`;

/** Davr boshi va oxiri (UTC). shift: -1 — oldingi davr */
function range(type, y, m, shift = 0) {
  const at = (yy, mm) => new Date(Date.UTC(yy, mm, 1) - TZ);
  return type === 'year' ? [at(y + shift, 0), at(y + shift + 1, 0)] : [at(y, m + shift), at(y, m + shift + 1)];
}

const load = ([gte, lt]) => prisma.order.findMany({
  where: { countedAt: { gte, lt }, status: { not: 'CANCELLED' } },
  select: { total: true, mode: true, items: true },
});
const sum = (orders) => orders.reduce((s, o) => s + o.total, 0);

async function get(query) {
  const type = query.type === 'year' ? 'year' : 'month';
  const now = local(new Date());
  const first = await prisma.order.findFirst({ where: { countedAt: { not: null }, status: { not: 'CANCELLED' } }, orderBy: { countedAt: 'asc' }, select: { countedAt: true } });
  const start = first ? local(first.countedAt) : now;

  // Davrlar ro'yxati: eng yangisi birinchi, joriy davr doim bor
  const periods = [];
  if (type === 'year') {
    for (let y = now.getUTCFullYear(); y >= start.getUTCFullYear(); y--) periods.push(String(y));
  } else {
    const end = start.getUTCFullYear() * 12 + start.getUTCMonth();
    for (let i = now.getUTCFullYear() * 12 + now.getUTCMonth(); i >= end; i--) periods.push(monthKey(Math.floor(i / 12), i % 12));
  }
  const period = periods.includes(query.period) ? query.period : periods[0];
  const [y, m] = period.split('-').map(Number);

  const [orders, prev, products, categories] = await Promise.all([
    load(range(type, y, (m || 1) - 1)),
    load(range(type, y, (m || 1) - 1, -1)),
    prisma.product.findMany({ select: { id: true, nameUz: true, images: true, colors: true, categoryId: true } }),
    prisma.category.findMany({ orderBy: { sortOrder: 'asc' }, select: { id: true, nameUz: true } }),
  ]);

  const byProduct = new Map(products.map((p) => [p.id, {
    id: p.id, name: p.nameUz, image: p.images[0] || p.colors?.[0]?.images?.[0] || null, categoryId: p.categoryId, sold: 0,
  }]));
  let pieces = 0;
  let optom = 0;
  for (const o of orders) {
    for (const it of Array.isArray(o.items) ? o.items : []) {
      const n = Number(it.qty || 0) * Math.max(1, Number(it.packSize || 1));
      // Keyin o'chirilgan mahsulot ham hisobda qoladi (nomi va rasmi buyurtmadan olinadi)
      if (!byProduct.has(it.productId)) byProduct.set(it.productId, { id: it.productId, name: it.name?.uz || '—', image: it.image || null, categoryId: null, sold: 0 });
      byProduct.get(it.productId).sold += n;
      pieces += n;
      if (o.mode === 'optom') optom += n;
    }
  }
  const list = [...byProduct.values()].sort((a, b) => b.sold - a.sold || a.id - b.id);
  const cats = categories.map((c) => ({ id: c.id, name: c.nameUz, sold: 0 }));
  const removed = { id: 0, name: "O'chirilgan mahsulotlar", sold: 0 };
  for (const p of list) (cats.find((c) => c.id === p.categoryId) || removed).sold += p.sold;
  if (removed.sold) cats.push(removed);

  const revenue = sum(orders);
  const before = sum(prev);
  return {
    type, periods, period, revenue, orders: orders.length, pieces,
    optomPercent: pieces ? Math.round((optom / pieces) * 100) : null,
    growth: before ? Math.round((revenue / before - 1) * 100) : null,
    products: list.map(({ categoryId, ...p }) => p),
    categories: cats,
  };
}

module.exports = { get };

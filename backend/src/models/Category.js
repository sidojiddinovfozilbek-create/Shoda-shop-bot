const prisma = require('../database/connection');
const { fillFields } = require('../utils/translate');

const ORDER = [{ sortOrder: 'asc' }, { id: 'asc' }];
const list = () => prisma.category.findMany({ orderBy: ORDER });
const listWithCount = () => prisma.category.findMany({
  orderBy: ORDER,
  include: { _count: { select: { products: true } } },
});

/**
 * Tartib raqamlari doim 1, 2, 3, ... bo'ladi va takrorlanmaydi.
 * ids — kategoriyalarning yangi ketma-ketligi.
 */
async function reorder(ids) {
  await prisma.$transaction(ids.map((id, i) => prisma.category.update({ where: { id }, data: { sortOrder: i + 1 } })));
  return listWithCount();
}

/** Kategoriyani berilgan o'ringa (1 dan boshlab) qo'yadi, qolganlari suriladi */
async function moveTo(id, position) {
  const ids = (await list()).map((c) => c.id).filter((x) => x !== id);
  const pos = Math.min(Math.max(1, Math.round(Number(position) || 1)), ids.length + 1);
  ids.splice(pos - 1, 0, id);
  return reorder(ids);
}

async function create(data) {
  const { sortOrder, ...rest } = data;
  await fillFields(rest, ['name']);
  const cat = await prisma.category.create({ data: { ...rest, sortOrder: 9999 } });
  await moveTo(cat.id, sortOrder || 9999);
  return cat;
}

async function update(id, data) {
  const { sortOrder, ...rest } = data;
  await fillFields(rest, ['name']);
  const cat = await prisma.category.update({ where: { id }, data: rest });
  if (sortOrder != null) await moveTo(id, sortOrder);
  return cat;
}

async function remove(id) {
  await prisma.category.delete({ where: { id } });
  await reorder((await list()).map((c) => c.id));
}

function pick(body) {
  const d = {};
  for (const k of ['slug', 'nameUz', 'nameRu', 'nameEn']) if (body[k] != null) d[k] = String(body[k]).trim();
  if (body.sortOrder != null && body.sortOrder !== '') d.sortOrder = Number(body.sortOrder) || 1;
  if (d.slug) d.slug = d.slug.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
  return d;
}

module.exports = { list, listWithCount, create, update, remove, reorder, moveTo, pick };

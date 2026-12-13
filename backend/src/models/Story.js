const prisma = require('../database/connection');

const list = () => prisma.story.findMany({ orderBy: [{ isNew: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'desc' }] });
const create = (data) => prisma.story.create({ data });
const update = (id, data) => prisma.story.update({ where: { id }, data });
const remove = (id) => prisma.story.delete({ where: { id } });

function pick(b) {
  const d = {};
  for (const k of ['titleUz', 'titleRu', 'titleEn']) if (b[k] != null) d[k] = String(b[k]).trim();
  for (const k of ['video', 'cover']) if (k in b) d[k] = b[k] ? String(b[k]).trim() : null;
  if (b.isNew != null) d.isNew = Boolean(b.isNew);
  if ('productId' in b) d.productId = Number(b.productId) || null;
  if (b.sortOrder != null) d.sortOrder = Number(b.sortOrder) || 0;
  return d;
}

module.exports = { list, create, update, remove, pick };

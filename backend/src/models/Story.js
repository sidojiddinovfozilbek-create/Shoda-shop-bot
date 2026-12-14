const prisma = require('../database/connection');

const list = () => prisma.story.findMany({ orderBy: [{ isNew: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'desc' }] });
const create = (data) => prisma.story.create({ data });
const update = (id, data) => prisma.story.update({ where: { id }, data });
const remove = (id) => prisma.story.delete({ where: { id } });

function pick(b) {
  const d = {};
  for (const k of ['titleUz', 'titleRu', 'titleEn']) if (b[k] != null) d[k] = String(b[k]).trim();
  if ('cover' in b) d.cover = b.cover ? String(b.cover).trim() : null;
  // Hikoya ichidagi videolar/rasmlar ro'yxati; eski "video" maydoni — birinchi element
  if (Array.isArray(b.media)) {
    d.media = b.media.map((x) => String(x || '').trim()).filter(Boolean).slice(0, 20);
    d.video = d.media[0] || null;
  } else if ('video' in b) {
    d.video = b.video ? String(b.video).trim() : null;
    d.media = d.video ? [d.video] : [];
  }
  if (b.isNew != null) d.isNew = Boolean(b.isNew);
  if ('productId' in b) d.productId = Number(b.productId) || null;
  if (b.sortOrder != null) d.sortOrder = Number(b.sortOrder) || 0;
  return d;
}

module.exports = { list, create, update, remove, pick };

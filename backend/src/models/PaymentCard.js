/** To'lov kartalari: mijoz shulardan xohlaganiga o'tkazadi */
const prisma = require('../database/connection');

function pick(b) {
  const number = String(b?.number || '').replace(/\D/g, '');
  const holder = String(b?.holder || '').trim().slice(0, 100);
  return number.length === 16 && holder ? { number, holder } : null;
}

const list = () => prisma.paymentCard.findMany({ orderBy: { id: 'asc' }, select: { id: true, number: true, holder: true } });
const create = (data) => prisma.paymentCard.create({ data });
const update = (id, data) => prisma.paymentCard.update({ where: { id }, data });
const remove = (id) => prisma.paymentCard.delete({ where: { id } });

module.exports = { pick, list, create, update, remove };

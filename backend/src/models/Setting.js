/** Admin Panel → Sozlamalar */
const prisma = require('../database/connection');

/** Arava puli (so'm). null — hali kiritilmagan */
async function cartFee() {
  const s = await prisma.setting.findUnique({ where: { key: 'cartFee' } });
  return Number.isInteger(s?.value) ? s.value : null;
}

async function setCartFee(v) {
  const digits = String(v ?? '').replace(/\D/g, '');
  if (!digits) {
    await prisma.setting.deleteMany({ where: { key: 'cartFee' } });
    return null;
  }
  const value = Math.min(Number(digits), 100_000_000);
  await prisma.setting.upsert({ where: { key: 'cartFee' }, create: { key: 'cartFee', value }, update: { value } });
  return value;
}

module.exports = { cartFee, setCartFee };

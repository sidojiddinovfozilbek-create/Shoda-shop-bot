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

/** Yorliqdagi jo'natuvchi (do'kon nomi va telefoni) */
async function sender() {
  const s = await prisma.setting.findUnique({ where: { key: 'sender' } });
  return { name: s?.value?.name || 'Shoda Shop', phone: s?.value?.phone || '' };
}

async function setSender(v) {
  const text = (x, max) => String(x ?? '').trim().slice(0, max);
  const value = { name: text(v?.name, 60), phone: text(v?.phone, 60) };
  await prisma.setting.upsert({ where: { key: 'sender' }, create: { key: 'sender', value }, update: { value } });
  return sender();
}

module.exports = { cartFee, setCartFee, sender, setSender };

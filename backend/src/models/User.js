const prisma = require('../database/connection');

const PUBLIC_FIELDS = {
  id: true, telegramId: true, firstName: true, lastName: true, username: true, phone: true,
  photoUrl: true, language: true, mode: true, theme: true, onboardingDone: true, savedForm: true,
};

/** Telegram foydalanuvchisini topadi yoki yaratadi, ism va rasmni yangilaydi */
async function upsertFromTelegram(tg) {
  const data = {
    firstName: tg.first_name || null,
    lastName: tg.last_name || null,
    username: tg.username || null,
  };
  if (tg.photo_url) data.photoUrl = tg.photo_url;
  return prisma.user.upsert({
    where: { telegramId: BigInt(tg.id) },
    update: data,
    create: { telegramId: BigInt(tg.id), ...data },
    select: PUBLIC_FIELDS,
  });
}

const findByTelegramId = (id) => prisma.user.findUnique({ where: { telegramId: BigInt(id) }, select: PUBLIC_FIELDS });

const update = (id, data) => prisma.user.update({ where: { id }, data, select: PUBLIC_FIELDS });

const updateByTelegramId = (telegramId, data) =>
  prisma.user.update({ where: { telegramId: BigInt(telegramId) }, data, select: PUBLIC_FIELDS });

module.exports = { upsertFromTelegram, findByTelegramId, update, updateByTelegramId, PUBLIC_FIELDS };

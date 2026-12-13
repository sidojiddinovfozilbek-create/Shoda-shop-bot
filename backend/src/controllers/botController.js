const bot = require('../core/bot');
const config = require('../config/default');
const logger = require('../utils/logger');
const User = require('../models/User');
const prisma = require('../database/connection');
const { t, money, lang: normLang } = require('../utils/i18n');
const kb = require('../utils/keyboards');

const esc = (s) => String(s ?? '');

async function sendInfo(ctx, lang) {
  if (!kb.hasWebApp()) {
    return ctx.reply(`${t(lang, 'info')}\n\n${t(lang, 'shop_not_ready', { manager: config.shop.managerUsername })}`, kb.shopKeyboard(lang));
  }
  return ctx.reply(t(lang, 'info'), kb.shopKeyboard(lang));
}

/** /start: til tanlanmagan bo'lsa so'raydi, aks holda do'kon tugmalarini ko'rsatadi */
async function start(ctx) {
  const user = await User.upsertFromTelegram(ctx.from);
  const name = ctx.from.first_name || '';
  if (!user.language) {
    return ctx.reply(`${t('uz', 'welcome', { name })}\n\n${t('uz', 'choose_language')}`, kb.languageKeyboard());
  }
  await ctx.reply(t(user.language, 'welcome', { name }));
  return sendInfo(ctx, user.language);
}

async function langMenu(ctx) {
  await ctx.answerCbQuery().catch(() => {});
  return ctx.reply(t('uz', 'choose_language'), kb.languageKeyboard());
}

async function chooseLanguage(ctx) {
  const lang = normLang(ctx.match[1]);
  await User.upsertFromTelegram(ctx.from);
  await User.updateByTelegramId(ctx.from.id, { language: lang });
  await ctx.answerCbQuery(t(lang, 'language_saved')).catch(() => {});
  await ctx.editMessageReplyMarkup(undefined).catch(() => {});
  await ctx.telegram.setChatMenuButton({ chatId: ctx.chat.id, menuButton: kb.menuButton(lang) }).catch(() => {});
  return sendInfo(ctx, lang);
}

/**
 * /reset — faqat ADMIN_CHAT_IDS dagi adminlar uchun (sinash uchun).
 * O'z onboarding va tilini qayta tiklaydi, so'ng til tanlashni ko'rsatadi.
 */
async function reset(ctx) {
  if (!config.adminChatIds.includes(String(ctx.from.id))) return undefined; // boshqalar uchun jim
  await User.upsertFromTelegram(ctx.from);
  await User.updateByTelegramId(ctx.from.id, { onboardingDone: false, language: null });
  await ctx.telegram.setChatMenuButton({ chatId: ctx.chat.id, menuButton: kb.menuButton('uz') }).catch(() => {});
  await ctx.reply('♻️ Reset: onboarding va til qayta tiklandi.');
  const name = ctx.from.first_name || '';
  return ctx.reply(`${t('uz', 'welcome', { name })}\n\n${t('uz', 'choose_language')}`, kb.languageKeyboard());
}

/** Mini App'dagi requestContact orqali kelgan telefon raqam */
async function contact(ctx) {
  const c = ctx.message.contact;
  if (!c || (c.user_id && c.user_id !== ctx.from.id)) return;
  const phone = c.phone_number.startsWith('+') ? c.phone_number : `+${c.phone_number}`;
  await User.upsertFromTelegram(ctx.from);
  const user = await User.updateByTelegramId(ctx.from.id, { phone });
  return ctx.reply(t(user.language, 'phone_saved'));
}

// ---- Xabarnomalar (API dan chaqiriladi) ----

async function send(chatId, text) {
  if (!bot) return;
  try {
    await bot.telegram.sendMessage(String(chatId), text);
  } catch (e) {
    logger.warn('Xabar yuborilmadi', String(chatId), e.message);
  }
}

async function notifyOrderCreated(order, user) {
  const lang = normLang(user.language);
  const deliveryLine = (l) => (order.delivery === 'PICKUP'
    ? t(l, 'delivery_line_pickup')
    : t(l, 'delivery_line_bts', { fee: money(order.deliveryFee, l), grand: money(order.total + order.deliveryFee, l) }));
  await send(user.telegramId, t(lang, 'order_received', { id: order.id, total: money(order.total, lang), delivery: deliveryLine(lang) }));
  for (const adminId of config.adminChatIds) {
    await send(adminId, t('uz', 'admin_new_order', {
      id: order.id,
      name: esc(order.customerName),
      phone: esc(order.phone),
      total: money(order.total, 'uz'),
      mode: t('uz', `mode_${order.mode}`),
      region: esc(order.region) || '—',
      city: esc(order.city) || '—',
      delivery: order.delivery === 'PICKUP'
        ? t('uz', 'delivery_PICKUP')
        : `${t('uz', `bts_${order.btsMode || 'BRANCH'}`)}${order.btsBranch ? ` (${order.btsBranch})` : ''}, ~${money(order.deliveryFee, 'uz')}`,
    }));
  }
}

async function notifyStatus(order) {
  if (!order.user) return;
  const lang = normLang(order.user.language);
  await send(order.user.telegramId, t(lang, `status_${order.status}`, { id: order.id, manager: config.shop.managerUsername }));
}

/** Bot sozlamalari: buyruqlar va menyu tugmasi */
async function configure() {
  if (!bot) return;
  const tg = bot.telegram;
  await Promise.all([
    tg.setMyCommands([{ command: 'start', description: t('uz', 'cmd_start') }, { command: 'lang', description: t('uz', 'cmd_lang') }]),
    tg.setMyCommands([{ command: 'start', description: t('ru', 'cmd_start') }, { command: 'lang', description: t('ru', 'cmd_lang') }], { language_code: 'ru' }),
    tg.setMyCommands([{ command: 'start', description: t('en', 'cmd_start') }, { command: 'lang', description: t('en', 'cmd_lang') }], { language_code: 'en' }),
    tg.setChatMenuButton({ menuButton: kb.menuButton('uz') }),
  ]).catch((e) => logger.warn('Bot sozlanmadi:', e.message));

  // Tunnel manzili har ishga tushganda o'zgaradi: har bir chatdagi menyu tugmasini yangi manzilga yangilaymiz
  const users = await prisma.user.findMany({ where: { language: { not: null } }, select: { telegramId: true, language: true } }).catch(() => []);
  for (const u of users) {
    await tg.setChatMenuButton({ chatId: Number(u.telegramId), menuButton: kb.menuButton(u.language) }).catch(() => {});
  }
}

module.exports = { start, langMenu, chooseLanguage, reset, contact, notifyOrderCreated, notifyStatus, configure };

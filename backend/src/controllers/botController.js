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

async function send(chatId, text, keyboard) {
  if (!bot) return;
  try {
    await bot.telegram.sendMessage(String(chatId), text, keyboard);
  } catch (e) {
    logger.warn('Xabar yuborilmadi', String(chatId), e.message);
  }
}

/** Yetkazish haqida bir qator: "BTS, Andijon viloyati, #0101 ..." */
function deliveryText(o, l) {
  if (o.delivery === 'PICKUP') return t(l, 'delivery_PICKUP');
  if (o.delivery === 'YANDEX') return `Yandex, ${o.address}`;
  if (o.delivery === 'DRIVER') {
    const d = o.driver || {};
    return `${t(l, 'delivery_DRIVER')}: ${[d.name, d.phone, d.car, d.place].filter(Boolean).join(', ')}`;
  }
  const place = o.btsMode === 'HOME' ? [o.region, o.city, o.address] : [o.region, o.btsBranch];
  return [o.delivery, t(l, `post_${o.btsMode || 'BRANCH'}`), ...place].filter(Boolean).join(', ');
}

/** Buyurtma tarkibi: har mahsulot alohida qatorda */
const itemLines = (o, l) => (Array.isArray(o.items) ? o.items : []).map((it) => {
  const details = [it.color && (it.color[l] || it.color.uz), it.size].filter(Boolean).join(', ');
  const qty = it.unit === 'pack' ? t(l, 'qty_pack', { n: it.qty, pieces: it.qty * it.packSize }) : t(l, 'qty_piece', { n: it.qty });
  return `🛍 ${it.name[l] || it.name.uz}${details ? ` (${details})` : ''}, ${qty}: ${money(it.lineTotal, l)}`;
});

/** Telegram xabari 4096 belgidan oshmasin */
function itemsText(o, l) {
  const lines = itemLines(o, l);
  let text = '';
  for (let i = 0; i < lines.length; i++) {
    if (text.length + lines[i].length > 2500) return `${text}\n+ ${lines.length - i}`;
    text += (i ? '\n' : '') + lines[i];
  }
  return text;
}

/** Adminga bot xabari faqat tez tayyorlash kerak bo'lganlarda; pochta buyurtmalari Admin Panelda ko'rinadi */
const URGENT_DELIVERY = ['YANDEX', 'DRIVER', 'PICKUP'];

async function notifyOrderCreated(order, user) {
  const lang = normLang(user.language);
  const grand = order.total + order.cartFee;
  const card = order.paymentStatus !== 'CASH';
  const text = [
    t(lang, 'order_title', { id: order.id }),
    '',
    itemsText(order, lang),
    ...(order.cartFee ? [t(lang, 'order_cart_fee', { sum: money(order.cartFee, lang) })] : []),
    '',
    t(lang, 'order_delivery', { delivery: deliveryText(order, lang) }),
    t(lang, card ? 'order_pay_card' : 'order_pay_cash'),
    t(lang, 'order_total', { sum: money(grand, lang) }),
    ...(card ? ['', t(lang, 'order_pay_hint')] : []),
  ].join('\n');
  await send(user.telegramId, text, card ? kb.payKeyboard(lang, order.id, 'btn_pay') : undefined);
  if (!URGENT_DELIVERY.includes(order.delivery)) return;
  for (const adminId of config.adminChatIds) {
    await send(adminId, t('uz', 'admin_new_order', {
      id: order.id,
      name: esc(order.customerName),
      phone: esc(order.phone),
      total: money(grand, 'uz'),
      icon: order.mode === 'optom' ? '📦' : '🛍',
      mode: t('uz', `mode_${order.mode}`),
      delivery: deliveryText(order, 'uz'),
      payment: t('uz', card ? 'order_pay_card' : 'order_pay_cash'),
    }));
  }
}

/** To'lov holati o'zgarganda: chek keldi / tasdiqlandi / rad etildi */
async function notifyPayment(order) {
  if (!order.user) return;
  const lang = normLang(order.user.language);
  const key = order.paymentStatus === 'PAID' && order.delivery === 'PICKUP' ? 'payment_PAID_PICKUP' : `payment_${order.paymentStatus}`;
  const text = t(lang, key, { id: order.id, manager: config.shop.managerUsername });
  await send(order.user.telegramId, text, order.paymentStatus === 'WAITING' ? kb.payKeyboard(lang, order.id, 'btn_receipt_again') : undefined);
}

async function notifyStatus(order) {
  if (!order.user) return;
  const lang = normLang(order.user.language);
  // «Yo'lda»: qayerdan xabar kelishi yetkazish turiga bog'liq
  const post = ['BTS', 'EMU', 'UNEX'].includes(order.delivery);
  const key = order.status === 'SHIPPING' ? `shipping_${post ? 'POST' : order.delivery}` : `status_${order.status}`;
  await send(order.user.telegramId, t(lang, key, { id: order.id, post: order.delivery, manager: config.shop.managerUsername }));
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

module.exports = { start, langMenu, chooseLanguage, reset, contact, notifyOrderCreated, notifyPayment, notifyStatus, configure };

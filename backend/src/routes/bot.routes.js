const crypto = require('crypto');
const bot = require('../core/bot');
const c = require('../controllers/botController');
const config = require('../config/default');
const logger = require('../utils/logger');

const WEBHOOK_PATH = '/telegram/webhook';
// Telegram'dan kelgan so'rov ekanini tekshirish uchun maxfiy belgi (tokendan hosil qilinadi)
const webhookSecret = () => crypto.createHmac('sha256', config.botToken).update('shoda-webhook').digest('hex').slice(0, 64);

/** Bot buyruqlarini ulaydi. Serverda (PUBLIC_URL bor) webhook yo'lini Express'ga qo'shadi. */
function setupBot(app) {
  if (!bot || !config.botEnabled) return;
  bot.start(c.start);
  bot.command('lang', c.langMenu);
  bot.command('reset', c.reset);
  bot.action('lang:menu', c.langMenu);
  bot.action(/^lang:(uz|ru|en)$/, c.chooseLanguage);
  bot.on('contact', c.contact);
  if (config.publicUrl) app.post(WEBHOOK_PATH, bot.webhookCallback(WEBHOOK_PATH, { secretToken: webhookSecret() }));
}

/**
 * Botni ishga tushiradi:
 *  - serverda (Render): webhook — Telegram yangiliklarni o'zi yuboradi va uxlab qolgan serverni uyg'otadi;
 *  - kompyuterda: polling.
 */
async function launchBot() {
  if (!bot) return;
  if (!config.botEnabled) {
    logger.warn('BOT_ENABLED=false: bot bu yerda ishga tushirilmadi');
    return;
  }
  await c.configure();
  const me = await bot.telegram.getMe();
  if (config.publicUrl) {
    await bot.telegram.setWebhook(`${config.publicUrl}${WEBHOOK_PATH}`, { secret_token: webhookSecret(), drop_pending_updates: false });
    logger.info(`Bot (webhook) tayyor: @${me.username}`);
    return;
  }
  bot.launch({ dropPendingUpdates: false }).catch((e) => logger.error('Bot to\'xtadi:', e.message));
  logger.info(`Bot (polling) ishga tushdi: @${me.username}`);
  process.once('SIGINT', () => bot.stop('SIGINT'));
  process.once('SIGTERM', () => bot.stop('SIGTERM'));
}

module.exports = { setupBot, launchBot };

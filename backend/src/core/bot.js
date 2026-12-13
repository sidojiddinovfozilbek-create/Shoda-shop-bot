const { Telegraf } = require('telegraf');
const config = require('../config/default');
const logger = require('../utils/logger');

/** Bot instansiyasi. Token bo'lmasa null (server baribir ishlaydi). */
let bot = null;
if (config.botToken) {
  bot = new Telegraf(config.botToken, { handlerTimeout: 30_000 });
  bot.catch((err, ctx) => logger.error('Bot xatosi', ctx?.updateType, err.message));
} else {
  logger.warn('BOT_TOKEN yo\'q: bot ishga tushmaydi');
}

module.exports = bot;

const { Markup } = require('telegraf');
const config = require('../config/default');
const { t } = require('./i18n');

const hasWebApp = () => /^https:\/\//.test(config.webAppUrl);
const webAppLink = (mode) => `${config.webAppUrl}/?mode=${mode}`;

const languageKeyboard = () => Markup.inlineKeyboard([
  [
    Markup.button.callback('🇺🇿 O\'zbekcha', 'lang:uz'),
    Markup.button.callback('🇷🇺 Русский', 'lang:ru'),
    Markup.button.callback('🇬🇧 English', 'lang:en'),
  ],
]);

function shopKeyboard(lang) {
  if (!hasWebApp()) return Markup.inlineKeyboard([[Markup.button.callback(t(lang, 'btn_language'), 'lang:menu')]]);
  return Markup.inlineKeyboard([
    [Markup.button.webApp(t(lang, 'btn_retail'), webAppLink('dona'))],
    [Markup.button.webApp(t(lang, 'btn_wholesale'), webAppLink('optom'))],
    [Markup.button.callback(t(lang, 'btn_language'), 'lang:menu')],
  ]);
}

function menuButton(lang) {
  if (!hasWebApp()) return { type: 'default' };
  return { type: 'web_app', text: t(lang, 'menu_button'), web_app: { url: `${config.webAppUrl}/` } };
}

/** Mini App'dagi shu buyurtmaning to'lov sahifasi */
function payKeyboard(lang, orderId, key) {
  if (!hasWebApp()) return undefined;
  return Markup.inlineKeyboard([[Markup.button.webApp(t(lang, key), `${config.webAppUrl}/buyurtmalar?pay=${orderId}`)]]);
}

module.exports = { payKeyboard, languageKeyboard, shopKeyboard, menuButton, hasWebApp };

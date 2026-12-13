/** Bot matnlari: src/locales/{uz,ru,en}.json */
const config = require('../config/default');
const dict = { uz: require('../locales/uz.json'), ru: require('../locales/ru.json'), en: require('../locales/en.json') };

function lang(l) { return config.languages.includes(l) ? l : config.defaultLanguage; }

function t(l, key, vars = {}) {
  const s = dict[lang(l)][key] ?? dict.uz[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
}

function money(n, l) {
  const num = String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${num} ${t(l, 'currency')}`;
}

module.exports = { t, money, lang };

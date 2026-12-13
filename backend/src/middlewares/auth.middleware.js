const crypto = require('crypto');
const config = require('../config/default');
const User = require('../models/User');

/**
 * Telegram initData imzosini tekshiradi.
 * https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 */
function verifyInitData(initData) {
  if (!initData || !config.botToken) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) return null;
  params.delete('hash');
  const dataCheck = [...params.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join('\n');
  const secret = crypto.createHmac('sha256', 'WebAppData').update(config.botToken).digest();
  const calc = crypto.createHmac('sha256', secret).update(dataCheck).digest('hex');
  if (calc.length !== hash.length || !crypto.timingSafeEqual(Buffer.from(calc), Buffer.from(hash))) return null;
  const authDate = Number(params.get('auth_date'));
  if (!authDate || Date.now() / 1000 - authDate > config.initDataMaxAge) return null;
  try {
    return JSON.parse(params.get('user'));
  } catch {
    return null;
  }
}

/**
 * 1-bosqich: Telegram imzosini tekshiradi (bazaga murojaat yo'q). req.tgUser ni o'rnatadi.
 * Katalog so'rovlari shu bilan kifoyalanadi — har so'rovda bazaga yozilmaydi.
 */
function telegramAuth(req, res, next) {
  const initData = req.get('X-Telegram-Init-Data') || '';
  let tgUser = verifyInitData(initData);
  if (!tgUser && config.devBypassAuth) {
    // Faqat brauzerda sinash uchun (DEV_BYPASS_AUTH=true)
    tgUser = { id: Number(req.get('X-Dev-User-Id')) || 1, first_name: 'Test', username: 'test_user' };
  }
  if (!tgUser) return res.status(401).json({ error: 'UNAUTHORIZED' });
  req.tgUser = tgUser;
  return next();
}

/** 2-bosqich: foydalanuvchini bazadan o'qiydi (yangi bo'lsa yaratadi). req.user ni o'rnatadi. */
async function loadUser(req, res, next) {
  try {
    req.user = (await User.findByTelegramId(req.tgUser.id)) || (await User.upsertFromTelegram(req.tgUser));
    return next();
  } catch (e) {
    return next(e);
  }
}

// ---- Admin ----
const adminToken = () => crypto.createHmac('sha256', config.adminPassword || crypto.randomBytes(16)).update('shoda-admin-v1').digest('hex');

function checkPassword(password) {
  if (!config.adminPassword) return false;
  const a = Buffer.from(String(password || ''));
  const b = Buffer.from(config.adminPassword);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function adminAuth(req, res, next) {
  const token = (req.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const expected = adminToken();
  if (!config.adminPassword || token.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(token), Buffer.from(expected))) {
    return res.status(401).json({ error: 'UNAUTHORIZED' });
  }
  return next();
}

module.exports = { telegramAuth, loadUser, adminAuth, verifyInitData, checkPassword, adminToken };

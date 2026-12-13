/** Barcha sozlamalar .env dan o'qiladi. Maxfiy qiymatlar kodga yozilmaydi. */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env'), quiet: true });

const bool = (v, def = false) => (v == null || v === '' ? def : ['1', 'true', 'yes'].includes(String(v).toLowerCase()));
const list = (v) => String(v || '').split(',').map((s) => s.trim()).filter(Boolean);

module.exports = {
  port: Number(process.env.PORT || 4000),
  botToken: process.env.BOT_TOKEN || '',
  webAppUrl: (process.env.WEBAPP_URL || '').replace(/\/+$/, ''),
  // Serverning tashqi manzili (Render o'zi beradi). Bo'lsa — bot webhook rejimida ishlaydi
  publicUrl: (process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || '').replace(/\/+$/, ''),
  // false bo'lsa, bot bu nusxada ishga tushmaydi (masalan, kompyuterda — server bilan to'qnashmasligi uchun)
  botEnabled: bool(process.env.BOT_ENABLED, true),
  // Admin Panelda yuklanadigan bitta faylning eng katta hajmi (MB)
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB || 60),
  adminChatIds: list(process.env.ADMIN_CHAT_IDS),
  adminPassword: process.env.ADMIN_PASSWORD || '',
  devBypassAuth: bool(process.env.DEV_BYPASS_AUTH),
  uploadsDir: path.join(__dirname, '..', '..', 'uploads'),
  languages: ['uz', 'ru', 'en'],
  defaultLanguage: 'uz',
  shop: {
    channelUrl: process.env.CHANNEL_URL || '',
    instagramUrl: process.env.INSTAGRAM_URL || '',
    channelMembers: Number(process.env.CHANNEL_MEMBERS || 0),
    managerUsername: (process.env.MANAGER_USERNAME || '').replace(/^@/, ''),
    mapsUrl: process.env.MAPS_URL || '',
    orderBumpEnabled: bool(process.env.ORDER_BUMP_ENABLED),
    orderBumpProductId: Number(process.env.ORDER_BUMP_PRODUCT_ID || 0) || null,
  },
  // initData amal qilish muddati (soniya)
  initDataMaxAge: 7 * 24 * 3600,
};

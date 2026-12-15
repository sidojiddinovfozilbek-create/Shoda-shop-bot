/** Mini App (mijoz) API */
const config = require('../config/default');
const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Story = require('../models/Story');
const Order = require('../models/Order');
const bot = require('./botController');
const logger = require('../utils/logger');
const catalogVersion = require('../utils/catalogVersion');
const bts = require('../config/bts');

const btsCache = bts.publicData();
/** BTS filiallari va taxminiy narxlar (viloyat bo'yicha) */
exports.bts = (req, res) => res.json(btsCache);

exports.config = (req, res) => {
  const s = config.shop;
  res.json({
    channelUrl: s.channelUrl,
    instagramUrl: s.instagramUrl,
    channelMembers: s.channelMembers,
    managerUsername: s.managerUsername,
    mapsUrl: s.mapsUrl,
    orderBump: { enabled: s.orderBumpEnabled && !!s.orderBumpProductId, productId: s.orderBumpProductId },
  });
};

exports.me = async (req, res) => res.json(await User.upsertFromTelegram(req.tgUser));

exports.updateMe = async (req, res) => {
  const b = req.body || {};
  const d = {};
  if (config.languages.includes(b.language)) d.language = b.language;
  if (['dona', 'optom'].includes(b.mode)) d.mode = b.mode;
  if (['mono', 'blush'].includes(b.theme)) d.theme = b.theme;
  if (typeof b.onboardingDone === 'boolean') d.onboardingDone = b.onboardingDone;
  if (typeof b.photoUrl === 'string' && /^https:\/\//.test(b.photoUrl)) d.photoUrl = b.photoUrl.slice(0, 500);
  const user = Object.keys(d).length ? await User.update(req.user.id, d) : req.user;
  res.json(user);
};

exports.categories = async (req, res) => res.json(await Category.list());

exports.products = async (req, res) => {
  const categoryId = Number(req.query.categoryId) || undefined;
  res.json(await Product.listPublic({ categoryId }));
};

exports.product = async (req, res) => {
  const p = await Product.findById(Number(req.params.id));
  if (!p) return res.status(404).json({ error: 'NOT_FOUND' });
  return res.json(p);
};

exports.stories = async (req, res) => res.json(await Story.list());

/** Savatchani bazadagi narx bo'yicha qayta hisoblash (ko'rsatish uchun) */
exports.quote = async (req, res) => {
  const { items, total } = await Order.priceItems(req.body.items, req.user.mode);
  res.json({ items, total, mode: req.user.mode });
};

exports.createOrder = async (req, res) => {
  const order = await Order.createForUser(req.user, req.body || {});
  catalogVersion.bump(); // mahsulot soni o'zgardi — ochiq ilovalar katalogni yangilasin
  logger.info(`Yangi buyurtma #${order.id} — ${order.total} so'm (${order.mode})`);
  bot.notifyOrderCreated(order, req.user).catch(() => {});
  res.status(201).json(order);
};

exports.myOrders = async (req, res) => res.json(await Order.listForUser(req.user.id));

/** Admin Panel API */
const multer = require('multer');
const config = require('../config/default');
const { checkPassword, adminToken } = require('../middlewares/auth.middleware');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Story = require('../models/Story');
const Order = require('../models/Order');
const Upload = require('../models/Upload');
const Setting = require('../models/Setting');
const PaymentCard = require('../models/PaymentCard');
const Stats = require('../models/Stats');
const bot = require('./botController');
const { translate, fillFields } = require('../utils/translate');

// Parolni taxmin qilishdan himoya: bitta IP'dan 15 daqiqada 10 ta noto'g'ri urinish
const attempts = new Map();
const WINDOW_MS = 15 * 60 * 1000;
exports.login = (req, res) => {
  const ip = req.ip || 'unknown';
  const now = Date.now();
  const rec = attempts.get(ip);
  if (rec && now - rec.first < WINDOW_MS && rec.count >= 10) return res.status(429).json({ error: 'TOO_MANY_ATTEMPTS' });
  if (!checkPassword(req.body?.password)) {
    if (!rec || now - rec.first > WINDOW_MS) attempts.set(ip, { first: now, count: 1 });
    else rec.count++;
    return res.status(401).json({ error: 'WRONG_PASSWORD' });
  }
  attempts.delete(ip);
  return res.json({ token: adminToken() });
};

// ---- Buyurtmalar ----
exports.orders = async (req, res) => {
  const [orders, counts] = await Promise.all([Order.listAdmin(req.query), Order.counts()]);
  res.json({ orders, counts });
};

exports.setOrderStatus = async (req, res) => {
  const order = await Order.setStatus(Number(req.params.id), req.body?.status);
  bot.notifyStatus(order).catch(() => {});
  res.json(order);
};

exports.setOrderPayment = async (req, res) => {
  const order = await Order.setPayment(Number(req.params.id), req.body?.payment);
  bot.notifyPayment(order).catch(() => {});
  res.json(order);
};

/** Chek rasmi — faqat admin uchun (ochiq havola yo'q) */
exports.orderReceipt = async (req, res) => {
  const r = await Order.receipt(Number(req.params.id));
  if (!r) return res.status(404).json({ error: 'NOT_FOUND' });
  return res.set({ 'Content-Type': r.mime, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' }).end(Buffer.from(r.data));
};

// ---- Statistika: ?period=2026-12 (oy) yoki 2026 (yil) ----
exports.stats = async (req, res) => res.json(await Stats.get(req.query));

// ---- Sozlamalar: to'lov kartalari va arava puli ----
exports.settings = async (req, res) => {
  const [cards, cartFee, sender] = await Promise.all([PaymentCard.list(), Setting.cartFee(), Setting.sender()]);
  res.json({ cards, cartFee, sender });
};
/** Faqat yuborilgan qism o'zgaradi: { cartFee } yoki { sender } */
exports.updateSettings = async (req, res) => {
  const b = req.body || {};
  const out = {};
  if ('cartFee' in b) out.cartFee = await Setting.setCartFee(b.cartFee);
  if ('sender' in b) out.sender = await Setting.setSender(b.sender);
  res.json(out);
};
const cardData = (req, res) => {
  const d = PaymentCard.pick(req.body);
  if (!d) res.status(400).json({ error: 'BAD_CARD' });
  return d;
};
exports.createCard = async (req, res) => { const d = cardData(req, res); if (d) res.status(201).json(await PaymentCard.create(d)); };
exports.updateCard = async (req, res) => { const d = cardData(req, res); if (d) res.json(await PaymentCard.update(Number(req.params.id), d)); };
exports.deleteCard = async (req, res) => { await PaymentCard.remove(Number(req.params.id)); res.json({ ok: true }); };

// ---- Kategoriyalar ----
exports.categories = async (req, res) => res.json(await Category.listWithCount());
exports.createCategory = async (req, res) => res.status(201).json(await Category.create(Category.pick(req.body)));
exports.updateCategory = async (req, res) => res.json(await Category.update(Number(req.params.id), Category.pick(req.body)));
exports.deleteCategory = async (req, res) => { await Category.remove(Number(req.params.id)); res.json({ ok: true }); };
/** Sudrab ko'chirilgandan keyingi yangi tartib: { ids: [3, 1, 2, ...] } */
exports.reorderCategories = async (req, res) => {
  const ids = (Array.isArray(req.body?.ids) ? req.body.ids : []).map(Number).filter(Boolean);
  res.json(await Category.reorder(ids));
};

// ---- Mahsulotlar ----
exports.products = async (req, res) => res.json(await Product.listAll());
exports.createProduct = async (req, res) => {
  const d = Product.pick(req.body);
  if (await Product.codeTaken(d.code)) return res.status(409).json({ error: 'CODE_TAKEN' });
  return res.status(201).json(await Product.create(await Product.autoTranslate(d)));
};
exports.updateProduct = async (req, res) => {
  const id = Number(req.params.id);
  const d = Product.pick(req.body);
  if (await Product.codeTaken(d.code, id)) return res.status(409).json({ error: 'CODE_TAKEN' });
  return res.json(await Product.update(id, await Product.autoTranslate(d)));
};
exports.deleteProduct = async (req, res) => { await Product.remove(Number(req.params.id)); res.json({ ok: true }); };

// ---- Hikoyalar ----
exports.stories = async (req, res) => res.json(await Story.list());
exports.createStory = async (req, res) => res.status(201).json(await Story.create(await fillFields(Story.pick(req.body), ['title'])));
exports.updateStory = async (req, res) => res.json(await Story.update(Number(req.params.id), await fillFields(Story.pick(req.body), ['title'])));

// ---- Avtomatik tarjima: { texts: ['...'] } -> { ru: [...], en: [...] } ----
exports.translate = async (req, res) => {
  const texts = (Array.isArray(req.body?.texts) ? req.body.texts : []).slice(0, 50).map((t) => String(t || '').slice(0, 2000));
  const [ru, en] = await Promise.all([Promise.all(texts.map((t) => translate(t, 'ru'))), Promise.all(texts.map((t) => translate(t, 'en')))]);
  res.json({ ru, en });
};
exports.deleteStory = async (req, res) => { await Story.remove(Number(req.params.id)); res.json({ ok: true }); };

// ---- Fayl yuklash (/uploads/admin) — bazaga saqlanadi ----
const ALLOWED = /^(image\/(jpeg|png|webp|gif)|video\/(mp4|quicktime|webm))$/;
exports.uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxUploadMb * 1024 * 1024, files: 20 },
  fileFilter: (req, file, cb) => cb(null, ALLOWED.test(file.mimetype)),
}).array('files', 20);

exports.upload = async (req, res) => {
  const list = req.files || [];
  if (!list.length) return res.status(400).json({ error: 'NO_FILES' });
  const files = [];
  for (const file of list) files.push(await Upload.save(file));
  return res.json({ files });
};

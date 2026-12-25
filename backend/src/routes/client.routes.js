const { Router } = require('express');
const { telegramAuth, loadUser } = require('../middlewares/auth.middleware');
const c = require('../controllers/cartController');
const catalogVersion = require('../utils/catalogVersion');

const r = Router();
r.get('/config', c.config);
// Katalog o'zgardimi? Bazaga murojaatsiz, juda yengil — Mini App har necha soniyada so'raydi
r.get('/catalog/version', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ v: catalogVersion.get() });
});

// Katalog: faqat Telegram imzosi tekshiriladi (bazaga yozish yo'q)
r.use(telegramAuth);
r.get('/categories', c.categories);
r.get('/products', c.products);
r.get('/products/:id', c.product);
r.get('/stories', c.stories);
r.get('/bts', c.bts); // eski (yangilanmagan) ilova uchun
r.get('/posts', c.posts);
r.get('/payment', c.payment);

// Shaxsiy: foydalanuvchi kerak
r.use(loadUser);
r.get('/me', c.me);
r.patch('/me', c.updateMe);
r.post('/cart/quote', c.quote);
r.post('/orders', c.createOrder);
r.get('/orders', c.myOrders);
r.post('/orders/:id/receipt', c.receiptUpload, c.sendReceipt);

module.exports = r;

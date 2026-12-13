const { Router } = require('express');
const { telegramAuth, loadUser } = require('../middlewares/auth.middleware');
const c = require('../controllers/cartController');

const r = Router();
r.get('/config', c.config);

// Katalog: faqat Telegram imzosi tekshiriladi (bazaga yozish yo'q)
r.use(telegramAuth);
r.get('/categories', c.categories);
r.get('/products', c.products);
r.get('/products/:id', c.product);
r.get('/stories', c.stories);
r.get('/bts', c.bts);

// Shaxsiy: foydalanuvchi kerak
r.use(loadUser);
r.get('/me', c.me);
r.patch('/me', c.updateMe);
r.post('/cart/quote', c.quote);
r.post('/orders', c.createOrder);
r.get('/orders', c.myOrders);

module.exports = r;

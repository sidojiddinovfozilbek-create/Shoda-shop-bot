const { Router } = require('express');
const { adminAuth } = require('../middlewares/auth.middleware');
const c = require('../controllers/adminController');
const { bumpOnWrite } = require('../utils/catalogVersion');

const r = Router();
r.post('/login', c.login);
r.use(adminAuth);
r.use(bumpOnWrite);
r.get('/orders', c.orders);
r.patch('/orders/:id/status', c.setOrderStatus);
r.patch('/orders/:id/payment', c.setOrderPayment);
r.get('/orders/:id/receipt', c.orderReceipt);

r.get('/stats', c.stats);

r.get('/settings', c.settings);
r.put('/settings', c.updateSettings);
r.post('/cards', c.createCard);
r.put('/cards/:id', c.updateCard);
r.delete('/cards/:id', c.deleteCard);

r.post('/translate', c.translate);

r.get('/categories', c.categories);
r.put('/categories/order', c.reorderCategories);
r.post('/categories', c.createCategory);
r.put('/categories/:id', c.updateCategory);
r.delete('/categories/:id', c.deleteCategory);

r.get('/products', c.products);
r.post('/products', c.createProduct);
r.put('/products/:id', c.updateProduct);
r.delete('/products/:id', c.deleteProduct);

r.get('/stories', c.stories);
r.post('/stories', c.createStory);
r.put('/stories/:id', c.updateStory);
r.delete('/stories/:id', c.deleteStory);

r.post('/upload', c.uploadMiddleware, c.upload);

module.exports = r;

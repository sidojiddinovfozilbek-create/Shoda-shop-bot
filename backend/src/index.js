const express = require('express');
const cors = require('cors');
const config = require('./config/default');
const logger = require('./utils/logger');
const prisma = require('./database/connection');
const { OrderError } = require('./models/Order');
const clientRoutes = require('./routes/client.routes');
const adminRoutes = require('./routes/admin.routes');
const { setupBot, launchBot } = require('./routes/bot.routes');
const Upload = require('./models/Upload');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1); // Render/Vercel proksi ortida haqiqiy IP
app.use(cors({ origin: [/^http:\/\/localhost:\d+$/, /^http:\/\/127\.0\.0\.1:\d+$/] }));
app.use(express.json({ limit: '1mb' }));
// Video va bo'lakli (Range) javoblarni Vercel o'zida saqlamasin: aks holda boshqa so'rovga
// noto'g'ri bo'lakni qaytaradi va video qotib qoladi. Brauzer keshi (Cache-Control) qoladi.
app.use('/uploads', (req, res, next) => {
  if (req.headers.range || /\.(mp4|mov|webm)$/i.test(req.path)) {
    res.set('Vercel-CDN-Cache-Control', 'no-store');
    res.set('CDN-Cache-Control', 'no-store');
  }
  next();
});
// Rasmlar: avval diskdan (katalog rasmlari), keyin bazadan (Admin Panelda yuklanganlar)
app.use('/uploads', express.static(config.uploadsDir, { maxAge: '7d' }));
app.get('/uploads/admin/:name', Upload.serve);
app.use('/uploads', (req, res) => res.status(404).end());

setupBot(app); // serverda: Telegram webhook yo'li

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/admin', adminRoutes);
app.use('/api', clientRoutes);
app.use('/api', (req, res) => res.status(404).json({ error: 'NOT_FOUND' }));

// Xatolar
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof OrderError) return res.status(err.status).json({ error: err.code });
  if (err.code === 'P2025') return res.status(404).json({ error: 'NOT_FOUND' });
  if (err.code === 'P2002') return res.status(409).json({ error: 'DUPLICATE' });
  if (err.code === 'P2003') return res.status(409).json({ error: 'IN_USE' });
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'FILE_TOO_BIG' });
  if (err.status === 404 || err.statusCode === 404) return res.status(404).end();
  logger.error(req.method, req.path, err);
  return res.status(500).json({ error: 'SERVER_ERROR' });
});

/**
 * Baza (Neon) uyquda yoki vaqtincha yetib bo'lmas bo'lsa, server o'chib qolmasin:
 * qayta urinaveradi, so'rovlar esa baza uyg'onishi bilan o'zi ishlab ketadi.
 */
async function connectDb() {
  for (let attempt = 1; ; attempt++) {
    try {
      await prisma.$connect();
      if (attempt > 1) logger.info(`Bazaga ulandi (${attempt}-urinish)`);
      return;
    } catch (e) {
      logger.error(`Bazaga ulanib bo'lmadi (${attempt}-urinish):`, e.message);
      await new Promise((resolve) => setTimeout(resolve, Math.min(attempt * 2000, 30_000)));
    }
  }
}

async function main() {
  app.listen(config.port, (err) => {
    if (err) {
      logger.error('Server ishga tushmadi:', err.message);
      process.exit(1);
    }
    logger.info(`Backend: http://localhost:${config.port}`);
  });
  if (!config.webAppUrl) logger.warn('WEBAPP_URL bo\'sh: bot tugmalari mini appni ochmaydi');
  await connectDb();
  await launchBot().catch((e) => logger.error('Bot ishga tushmadi:', e.message));
}

main().catch((e) => {
  logger.error(e);
  process.exit(1);
});

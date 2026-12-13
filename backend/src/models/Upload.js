/**
 * Admin Panelda yuklangan fayllar bazada saqlanadi (bulutdagi server diski doimiy emas).
 * Manzil o'zgarmaydi: /uploads/admin/<name>
 */
const crypto = require('crypto');
const path = require('path');
const prisma = require('../database/connection');

const CHUNK = 2 * 1024 * 1024; // video bo'laklab beriladi (2 MB)

function makeName(originalName, mime) {
  const ext = (path.extname(originalName || '') || '').toLowerCase().replace(/[^.a-z0-9]/g, '').slice(0, 6)
    || (mime.startsWith('video') ? '.mp4' : '.jpg');
  return `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
}

async function save(file) {
  const name = makeName(file.originalname, file.mimetype);
  await prisma.upload.create({ data: { name, mime: file.mimetype, size: file.size, data: file.buffer } });
  return `/uploads/admin/${name}`;
}

/** GET /uploads/admin/:name — Range (video uchun) qo'llab-quvvatlanadi */
async function serve(req, res, next) {
  const name = req.params.name;
  const meta = await prisma.upload.findUnique({ where: { name }, select: { mime: true, size: true } });
  if (!meta) return next();

  let start = 0;
  let end = meta.size - 1;
  const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
  res.set({ 'Content-Type': meta.mime, 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=31536000, immutable' });
  if (range) {
    if (range[1] === '' && range[2] !== '') {
      start = Math.max(0, meta.size - Number(range[2]));
    } else {
      start = Number(range[1] || 0);
      end = range[2] ? Math.min(Number(range[2]), meta.size - 1) : Math.min(start + CHUNK - 1, meta.size - 1);
    }
    if (start > end || start >= meta.size) {
      return res.status(416).set('Content-Range', `bytes */${meta.size}`).end();
    }
    res.status(206).set('Content-Range', `bytes ${start}-${end}/${meta.size}`);
  }
  const rows = await prisma.$queryRaw`SELECT substring(data from ${start + 1}::int for ${end - start + 1}::int) AS chunk FROM "Upload" WHERE name = ${name}`;
  const buf = Buffer.from(rows[0].chunk);
  return res.set('Content-Length', String(buf.length)).end(buf);
}

module.exports = { save, serve };

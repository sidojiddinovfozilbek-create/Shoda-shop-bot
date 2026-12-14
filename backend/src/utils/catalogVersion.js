/**
 * Katalog versiyasi: Admin Panelda biror narsa o'zgarganda (mahsulot, kategoriya, hikoya,
 * buyurtma holati -> ombor) oshadi. Mini App uni bir necha soniyada so'rab turadi va
 * o'zgargan bo'lsa katalogni darhol qayta yuklaydi.
 */
let version = Date.now();

const get = () => version;
const bump = () => { version = Math.max(version + 1, Date.now()); };

/** Admin'dagi har bir muvaffaqiyatli yozish (POST/PUT/PATCH/DELETE) versiyani oshiradi */
function bumpOnWrite(req, res, next) {
  if (req.method !== 'GET') res.on('finish', () => { if (res.statusCode < 400) bump(); });
  next();
}

module.exports = { get, bump, bumpOnWrite };

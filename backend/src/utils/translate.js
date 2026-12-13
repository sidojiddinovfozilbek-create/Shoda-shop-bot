/**
 * O'zbekchadan ruscha va inglizchaga avtomatik tarjima (Google Translate, kalitsiz).
 * Xizmat ishlamasa, bo'sh matn qaytadi: Mini App o'zbekcha matnni ko'rsatadi.
 */
const logger = require('./logger');

const cache = new Map();
const MAX_CACHE = 2000;

async function translate(text, to, from = 'uz') {
  const src = String(text || '').trim();
  if (!src) return '';
  const key = `${from}>${to}:${src}`;
  if (cache.has(key)) return cache.get(key);
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${from}&tl=${to}&dt=t&q=${encodeURIComponent(src)}`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    let out = (data[0] || []).map((seg) => seg[0]).join('').trim();
    // Asl matnda nuqta bo'lmasa, tarjimadagi ortiqcha nuqtani olib tashlaymiz
    if (!/[.!?…]$/.test(src)) out = out.replace(/\.$/, '');
    if (cache.size > MAX_CACHE) cache.clear();
    cache.set(key, out);
    return out;
  } catch (e) {
    logger.warn('Tarjima bo\'lmadi:', e.message);
    return '';
  }
}

/** { uz } -> { uz, ru, en } (ru/en bo'sh bo'lsa to'ldiriladi) */
async function fillTriple(uz, ru, en) {
  const [r, e] = await Promise.all([ru ? ru : translate(uz, 'ru'), en ? en : translate(uz, 'en')]);
  return { ru: r || '', en: e || '' };
}

/**
 * Obyekt maydonlarini to'ldiradi: fillFields(data, ['name', 'desc']) -> nameRu/nameEn, descRu/descEn
 * Faqat Uz bor va Ru/En bo'sh bo'lganda tarjima qiladi (qo'lda yozilganiga tegmaydi).
 */
async function fillFields(data, bases) {
  await Promise.all(
    bases.map(async (b) => {
      const uz = data[`${b}Uz`];
      if (!uz) return;
      const needRu = `${b}Ru` in data ? !data[`${b}Ru`] : true;
      const needEn = `${b}En` in data ? !data[`${b}En`] : true;
      if (!needRu && !needEn) return;
      const t = await fillTriple(uz, needRu ? '' : data[`${b}Ru`], needEn ? '' : data[`${b}En`]);
      if (needRu && t.ru) data[`${b}Ru`] = t.ru;
      if (needEn && t.en) data[`${b}En`] = t.en;
    }),
  );
  return data;
}

module.exports = { translate, fillTriple, fillFields };

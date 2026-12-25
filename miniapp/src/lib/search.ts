import type { Category, Product } from './types';

/**
 * Katalog qidiruvi: nom, tavsif, rang, tarkib, kategoriya va mavsum bo'yicha, uch tilda.
 * Har bir so'z alohida tekshiriladi; ko'proq so'z mos kelgani yuqorida.
 */

// Bir xil ma'noli so'zlar (o'zbekcha og'zaki variantlar)
const SYNONYMS: Record<string, string[]> = {
  paxmoq: ['momiq', 'yumshoq'],
  momiq: ['paxmoq'],
  yumshoq: ['momiq'],
  pijama: ['pizhama', 'pijamalar'],
  pizhama: ['pijama'],
  atir: ['parfyum', 'atirlar'],
  parfyum: ['atir'],
  oq: ['sut'],
  pushti: ['rozoviy'],
  qizil: ['krasniy'],
  qora: ['cherniy'],
  bodi: ['bodik'],
  kostyum: ['kostum'],
  yangiyil: ['yangi'],
};

export function normalize(s: string) {
  return String(s || '')
    .toLowerCase()
    .replace(/[ʻʼ'`‘’"«»“”]/g, '')
    .replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}%]+/gu, ' ')
    .trim();
}

const tokensOf = (s: string) => normalize(s).split(' ').filter(Boolean);

function haystack(p: Product, categories: Category[], seasonText: (tag: string) => string) {
  const cat = categories.find((c) => c.id === p.categoryId);
  const parts = [
    p.nameUz, p.nameRu, p.nameEn,
    p.descUz, p.descRu, p.descEn,
    ...p.colors.flatMap((c) => [c.nameUz, c.nameRu, c.nameEn]),
    ...p.composition.flatMap((c) => [c.uz, c.ru, c.en]),
    p.countryUz, p.countryRu, p.countryEn,
    p.qualityUz, p.qualityRu, p.qualityEn,
    cat ? `${cat.nameUz} ${cat.nameRu} ${cat.nameEn}` : '',
    p.seasonTag ? seasonText(p.seasonTag) : '',
  ];
  return {
    all: tokensOf(parts.join(' ')),
    name: tokensOf(`${p.nameUz} ${p.nameRu} ${p.nameEn}`),
  };
}

const matches = (tokens: string[], word: string) =>
  tokens.some((t) => t.startsWith(word) || (word.length >= 4 && t.includes(word)));

/** "A-105", "a 105" va "#A105" — bitta kod */
const codeKey = (s?: string) => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

/** Kod bo'yicha qidiruv: aniq mos kelsa — faqat o'sha, aks holda kodi shunday boshlanadiganlar */
export function searchByCode(products: Product[], query: string) {
  const full = codeKey(query);
  // Mijoz «kod 105» deb ham yozishi mumkin
  const bare = codeKey(query.trim().replace(/^(kodi|kod|код|code)(?=[\s:#№-])/i, ''));
  if (!bare) return { exact: [], partial: [] };
  return {
    exact: products.filter((p) => p.code && (codeKey(p.code) === bare || codeKey(p.code) === full)),
    partial: products.filter((p) => p.code && codeKey(p.code).startsWith(bare)),
  };
}

/** Qidiruv natijasi: mos mahsulotlar, eng mosi birinchi */
export function searchProducts(products: Product[], query: string, categories: Category[], seasonText: (tag: string) => string) {
  const words = tokensOf(query);
  if (!words.length) return products;
  const need = words.length <= 2 ? words.length : Math.ceil(words.length * 0.6);
  const scored = products.map((p, index) => {
    const h = haystack(p, categories, seasonText);
    let hits = 0;
    let score = 0;
    for (const w of words) {
      const variants = [w, ...(SYNONYMS[w] || [])];
      const inName = variants.some((v) => matches(h.name, v));
      const inAll = inName || variants.some((v) => matches(h.all, v));
      if (inAll) {
        hits++;
        score += inName ? 2 : 1;
      }
    }
    return { p, hits, score, index };
  });
  return scored
    .filter((x) => x.hits >= need)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((x) => x.p);
}

import type { Lang, Mode, Product, Theme } from './types';

export const LANGS: { code: Lang; label: string }[] = [
  { code: 'uz', label: "O'zbekcha" },
  { code: 'ru', label: 'Русский' },
  { code: 'en', label: 'English' },
];

/** Mavzular ro'yxati. Yangi mavzu: themes.css ga blok + shu yerga qator */
export const THEMES: { code: Theme; preview: string }[] = [
  { code: 'mono', preview: 'linear-gradient(135deg,#F7F4F2 50%,#111111 50%)' },
  { code: 'blush', preview: 'linear-gradient(135deg,#FFF7F9 50%,#D98BA0 50%)' },
];

export const REGIONS = [
  'toshkent_sh', 'toshkent_v', 'andijon', 'buxoro', 'fargona', 'jizzax', 'xorazm',
  'namangan', 'navoiy', 'qashqadaryo', 'qoraqalpogiston', 'samarqand', 'sirdaryo', 'surxondaryo',
];

export const isLang = (v: unknown): v is Lang => v === 'uz' || v === 'ru' || v === 'en';
export const isMode = (v: unknown): v is Mode => v === 'dona' || v === 'optom';

export function langFromTelegram(code?: string): Lang {
  if (!code) return 'uz';
  if (code.startsWith('ru') || code.startsWith('kk') || code.startsWith('ky')) return 'ru';
  if (code.startsWith('uz')) return 'uz';
  if (code.startsWith('en')) return 'en';
  return 'uz';
}

const cap = (l: Lang) => (l === 'uz' ? 'Uz' : l === 'ru' ? 'Ru' : 'En');

/** Obyektdan tilga mos maydon: loc(product, 'name', 'ru') -> product.nameRu */
export function loc(obj: object | null | undefined, field: string, lang: Lang): string {
  if (!obj) return '';
  const o = obj as Record<string, unknown>;
  return String(o[`${field}${cap(lang)}`] || o[`${field}Uz`] || '');
}

export function formatNumber(n: number): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0');
}

/** Rejimga mos narx: dona -> 1 dona narxi; optom -> 1 dona narxi va pachka narxi */
/** Chegirmali narx (100 so'mgacha yaxlitlanadi) — serverdagi formula bilan bir xil */
export function discounted(price: number, pct: number) {
  return pct > 0 ? Math.round((price * (100 - pct)) / 100 / 100) * 100 : price;
}

/** Rejimga mos narx (chegirma bilan): dona -> 1 dona narxi; optom -> 1 dona narxi va pachka narxi */
export function priceFor(p: Product, mode: Mode) {
  const pct = p.discountPercent || 0;
  const base = mode === 'optom' ? p.priceWholesale : p.priceRetail;
  const unit = discounted(base, pct);
  const pack = mode === 'optom' ? Math.max(1, p.packSize || 1) : 1;
  return {
    unit,
    old: pct > 0 ? base : null,
    pack,
    packPrice: unit * pack,
    lineUnit: unit * pack, // savatdagi 1 birlik (dona yoki pachka)
  };
}

export function imagesFor(p: Product, colorIndex: number | null): string[] {
  const c = colorIndex != null ? p.colors[colorIndex] : null;
  if (c && c.images.length) return c.images;
  return p.images;
}

export function variantCount(p: Product) {
  return Math.max(1, p.colors.length) * Math.max(1, p.sizes.length);
}

export function isNewProduct(p: Product) {
  return Date.now() - new Date(p.createdAt).getTime() < 14 * 24 * 3600 * 1000;
}

export function initials(first?: string | null, last?: string | null) {
  return `${(first || '').charAt(0)}${(last || '').charAt(0)}`.toUpperCase();
}

export function cartKey(productId: number, colorIndex: number | null, size: string | null) {
  return `${productId}:${colorIndex ?? ''}:${size ?? ''}`;
}

export function formatDate(iso: string, lang: Lang) {
  const d = new Date(iso);
  const locale = lang === 'ru' ? 'ru-RU' : lang === 'en' ? 'en-GB' : 'uz-UZ';
  try {
    return d.toLocaleString(locale, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch {
    return d.toISOString().slice(0, 16).replace('T', ' ');
  }
}

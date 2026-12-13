import type { LocalizedText } from './types';

/**
 * Do'kon manzillari (Manzilimiz sahifasi va xaritadagi belgilar).
 * lat/lng bo'lmasa, manzil ro'yxatda chiqadi, lekin xaritada belgi qo'yilmaydi.
 */
export interface ShopLocation {
  id: string;
  name: LocalizedText;
  area: LocalizedText;
  address: LocalizedText;
  lat: number | null;
  lng: number | null;
  /** «Xaritada ochish» tugmasi ochadigan havola */
  mapsUrl: string;
}

export const LOCATIONS: ShopLocation[] = [
  {
    id: 'abu-sahiy',
    name: { uz: 'Abu Sahiy savdo markazi', ru: 'ТЦ «Абу Сахий»', en: 'Abu Sahiy Shopping Center' },
    area: { uz: 'Toshkent sh., Chilonzor tumani', ru: 'г. Ташкент, Чиланзарский район', en: 'Tashkent, Chilanzar district' },
    address: {
      uz: "E-11 (Alfa Center 1-qator 11-do'kon)",
      ru: 'E-11 (Alfa Center, 1-й ряд, магазин 11)',
      en: 'E-11 (Alfa Center, row 1, shop 11)',
    },
    lat: 41.2468165,
    lng: 69.1666432,
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=41.2468165,69.1666432',
  },
  {
    id: 'alfa-trade',
    name: { uz: 'Alfa Trade Center', ru: 'Alfa Trade Center', en: 'Alfa Trade Center' },
    area: { uz: 'Toshkent sh.', ru: 'г. Ташкент', en: 'Tashkent' },
    address: { uz: '', ru: '', en: '' },
    // TODO: aniq joy (Google Maps havolasi) kelganda koordinatalarni yozing
    lat: null,
    lng: null,
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Alfa+Trade+Center+Tashkent',
  },
];

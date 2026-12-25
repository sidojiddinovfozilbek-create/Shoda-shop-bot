export type Lang = 'uz' | 'ru' | 'en';
export type Mode = 'dona' | 'optom';
export type Theme = 'mono' | 'blush';
export type OrderStatus = 'NEW' | 'ACCEPTED' | 'SHIPPING' | 'DELIVERED' | 'CANCELLED';

export type Post = 'BTS' | 'EMU' | 'UNEX';
export type Delivery = Post | 'PICKUP' | 'YANDEX' | 'DRIVER';
export type PaymentStatus = 'CASH' | 'WAITING' | 'REVIEW' | 'PAID';

export interface Driver {
  name: string;
  phone: string;
  car: string;
  place: string;
}

export interface PaymentInfo {
  cards: { id: number; number: string; holder: string }[];
  /** Arava puli (null — hali kiritilmagan) */
  cartFee: number | null;
}

export interface SavedForm {
  customerName?: string;
  phone?: string;
  region?: string;
  city?: string;
  address?: string;
  delivery?: Delivery;
  driver?: Driver | null;
  regionKey?: string;
  btsMode?: 'BRANCH' | 'HOME' | null;
  btsBranchCode?: string | null;
  shopName?: string | null;
}

export interface User {
  id: number;
  telegramId: string;
  firstName: string | null;
  lastName: string | null;
  username: string | null;
  phone: string | null;
  photoUrl: string | null;
  language: Lang | null;
  mode: Mode;
  theme: Theme;
  onboardingDone: boolean;
  savedForm: SavedForm | null;
}

export interface Category {
  id: number;
  slug: string;
  nameUz: string;
  nameRu: string;
  nameEn: string;
  sortOrder: number;
}

export interface ProductColor {
  nameUz: string;
  nameRu: string;
  nameEn: string;
  hex: string;
  images: string[];
}

export interface LocalizedText {
  uz: string;
  ru: string;
  en: string;
}

export interface Product {
  id: number;
  nameUz: string;
  nameRu: string;
  nameEn: string;
  /** Mahsulot kodi (postlarda yoziladi) */
  code: string;
  descUz: string;
  descRu: string;
  descEn: string;
  categoryId: number;
  priceRetail: number;
  priceWholesale: number;
  packSize: number;
  oldPriceRetail: number | null;
  oldPriceWholesale: number | null;
  colors: ProductColor[];
  sizes: string[];
  images: string[];
  video: string | null;
  composition: LocalizedText[];
  countryUz: string;
  countryRu: string;
  countryEn: string;
  qualityUz: string;
  qualityRu: string;
  qualityEn: string;
  inStock: boolean;
  /** Chegirma foizi (0 — yo'q) */
  discountPercent: number;
  /** Chegirma narxi (1 dona), asosiy narxdan kam bo'lsa amal qiladi */
  salePriceRetail: number | null;
  salePriceWholesale: number | null;
  /** Ombordagi soni (null — kuzatilmaydi) */
  stock: number | null;
  isRecommended: boolean;
  isHero: boolean;
  seasonTag: string | null;
  createdAt: string;
}

export interface Story {
  id: number;
  titleUz: string;
  titleRu: string;
  titleEn: string;
  video: string | null;
  /** Hikoya ichidagi videolar/rasmlar (har biriga bitta chiziq) */
  media: string[];
  cover: string | null;
  isNew: boolean;
  productId: number | null;
}

export interface OrderItem {
  productId: number;
  name: LocalizedText;
  image: string | null;
  color: (LocalizedText & { hex: string }) | null;
  colorIndex: number | null;
  size: string | null;
  qty: number;
  unit: 'piece' | 'pack';
  packSize: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Order {
  id: number;
  items: OrderItem[];
  total: number;
  mode: Mode;
  status: OrderStatus;
  customerName: string;
  phone: string;
  region: string;
  city: string;
  address: string;
  delivery: Delivery;
  driver: Driver | null;
  cartFee: number;
  paymentStatus: PaymentStatus | null;
  btsMode: 'BRANCH' | 'HOME' | null;
  btsBranch: string | null;
  deliveryFee: number;
  shopName: string | null;
  comment: string | null;
  createdAt: string;
}

export interface ShopConfig {
  channelUrl: string;
  instagramUrl: string;
  channelMembers: number;
  managerUsername: string;
  mapsUrl: string;
  orderBump: { enabled: boolean; productId: number | null };
}

export interface CartItem {
  key: string;
  productId: number;
  colorIndex: number | null;
  size: string | null;
  qty: number;
  /** Faqat optomda: 'piece' — donalab, bo'sh yoki 'pack' — pachkalab */
  unit?: 'piece' | 'pack';
  /** Mahsulot katalogdan yo'qolsa ham nomi va rasmi ko'rinib turishi uchun */
  name?: LocalizedText;
  image?: string | null;
}

export interface PostBranch {
  code: string;
  name: string;
  district: string;
  address: string;
}

export interface PostRegion {
  /** Taxminiy narx (faqat BTS, boshqalarda 0) */
  branchFee: number;
  homeFee: number;
  branches: PostBranch[];
}

export interface PostsData {
  posts: Record<Post, Record<string, PostRegion>>;
  districts: Record<string, string[]>;
}

'use client';

import { create } from 'zustand';
import { api } from '@/lib/api';
import type { Category, Lang, Product, ShopConfig, Story, User } from '@/lib/types';

interface AppState {
  ready: boolean;
  error: string | null;
  user: User | null;
  lang: Lang;
  config: ShopConfig | null;
  categories: Category[];
  products: Product[];
  stories: Story[];
  showOnboarding: boolean;
  sheetProductId: number | null;
  toast: string | null;
  set: (p: Partial<AppState>) => void;
  setUser: (u: User) => void;
  openProduct: (id: number) => void;
  closeProduct: () => void;
  showToast: (msg: string) => void;
  /** Katalogni serverdan qayta yuklaydi (tugagan mahsulotlar darhol yo'qoladi) */
  refreshCatalog: () => Promise<void>;
}

let toastTimer: ReturnType<typeof setTimeout> | undefined;

export const useAppStore = create<AppState>((set) => ({
  ready: false,
  error: null,
  user: null,
  lang: 'uz',
  config: null,
  categories: [],
  products: [],
  stories: [],
  showOnboarding: false,
  sheetProductId: null,
  toast: null,
  set: (p) => set(p),
  setUser: (u) => set((s) => ({ user: u, lang: u.language || s.lang })),
  openProduct: (id) => set({ sheetProductId: id }),
  closeProduct: () => set({ sheetProductId: null }),
  showToast: (msg) => {
    clearTimeout(toastTimer);
    set({ toast: msg });
    toastTimer = setTimeout(() => set({ toast: null }), 2200);
  },
  refreshCatalog: async () => {
    try {
      const [categories, products, stories] = await Promise.all([
        api.get<Category[]>('/categories'),
        api.get<Product[]>('/products'),
        api.get<Story[]>('/stories'),
      ]);
      set({ categories, products, stories });
    } catch {
      /* tarmoq bo'lmasa, eski ro'yxat qoladi */
    }
  },
}));

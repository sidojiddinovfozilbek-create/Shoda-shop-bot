'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartItem, Mode } from '@/lib/types';
import { cartKey } from '@/lib/utils';

interface CartState {
  mode: Mode;
  items: CartItem[];
  add: (i: Omit<CartItem, 'key'>) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  /** Eski savatcha qatoriga nom/rasm nusxasini yozadi */
  snapshot: (key: string, data: Pick<CartItem, 'name' | 'image'>) => void;
  /** Rejim o'zgarsa savatcha tozalanadi (dona va optom narxlari aralashmasligi uchun) */
  syncMode: (mode: Mode) => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      mode: 'dona',
      items: [],
      add: (i) =>
        set((s) => {
          const key = cartKey(i.productId, i.colorIndex, i.size, i.unit);
          const found = s.items.find((x) => x.key === key);
          if (found) {
            return { items: s.items.map((x) => (x.key === key ? { ...x, qty: Math.min(999, x.qty + i.qty) } : x)) };
          }
          return { items: [...s.items, { ...i, key }] };
        }),
      setQty: (key, qty) =>
        set((s) => ({
          items: qty <= 0 ? s.items.filter((x) => x.key !== key) : s.items.map((x) => (x.key === key ? { ...x, qty: Math.min(999, qty) } : x)),
        })),
      remove: (key) => set((s) => ({ items: s.items.filter((x) => x.key !== key) })),
      clear: () => set({ items: [] }),
      snapshot: (key, data) => set((s) => ({ items: s.items.map((x) => (x.key === key ? { ...x, ...data } : x)) })),
      syncMode: (mode) => set((s) => (s.mode === mode ? s : { mode, items: [] })),
    }),
    { name: 'shoda-cart', version: 1 },
  ),
);

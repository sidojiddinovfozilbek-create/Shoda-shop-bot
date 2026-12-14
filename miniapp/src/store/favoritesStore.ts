'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** Sevimli mahsulotlar (shu telefonda saqlanadi) */
interface FavoritesState {
  ids: number[];
  toggle: (id: number) => void;
}

export const useFavorites = create<FavoritesState>()(
  persist(
    (set) => ({
      ids: [],
      toggle: (id) => set((s) => ({ ids: s.ids.includes(id) ? s.ids.filter((x) => x !== id) : [...s.ids, id] })),
    }),
    { name: 'shoda-favorites', version: 1 },
  ),
);

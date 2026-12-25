'use client';

import { useMemo } from 'react';
import { useCartStore } from '@/store/cartStore';
import { useAppStore } from '@/store/appStore';
import { imagesFor, priceFor } from '@/lib/utils';
import type { CartItem, LocalizedText, Product } from '@/lib/types';

export interface CartLine extends Omit<CartItem, 'name' | 'image'> {
  product: Product | null;
  name: LocalizedText | null;
  image: string | null;
  unitPrice: number; // 1 dona narxi
  lineUnit: number; // savatdagi 1 birlik narxi (dona yoki pachka)
  pack: number;
  lineTotal: number;
  available: boolean;
}

export function useCart() {
  const items = useCartStore((s) => s.items);
  const mode = useCartStore((s) => s.mode);
  const products = useAppStore((s) => s.products);

  const lines: CartLine[] = useMemo(() => {
    const byId = new Map(products.map((p) => [p.id, p]));
    return items.map((i) => {
      const p = byId.get(i.productId) || null;
      if (!p) return { ...i, product: null, name: i.name || null, image: i.image || null, unitPrice: 0, lineUnit: 0, pack: 1, lineTotal: 0, available: false };
      const pr = priceFor(p, mode, i.unit);
      const colorIndex = i.colorIndex != null && p.colors[i.colorIndex] ? i.colorIndex : null;
      return {
        ...i,
        product: p,
        name: { uz: p.nameUz, ru: p.nameRu || p.nameUz, en: p.nameEn || p.nameUz },
        image: imagesFor(p, colorIndex)[0] || null,
        unitPrice: pr.unit,
        lineUnit: pr.lineUnit,
        pack: pr.pack,
        lineTotal: pr.lineUnit * i.qty,
        available: p.inStock && (!p.sizes.length || (!!i.size && p.sizes.includes(i.size))),
      };
    });
  }, [items, products, mode]);

  const total = lines.reduce((s, l) => s + (l.available ? l.lineTotal : 0), 0);
  const count = items.reduce((s, i) => s + i.qty, 0);
  return { lines, total, count, mode };
}

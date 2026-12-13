'use client';

import { useEffect, useMemo, useState } from 'react';
import { useI18n } from '@/hooks/useI18n';
import { useAppStore } from '@/store/appStore';
import PageHeader from '@/components/layout/PageHeader';
import CategoryChips from '@/components/features/CategoryChips';
import ProductCard from '@/components/features/ProductCard';

export default function CatalogPage() {
  const { t } = useI18n();
  const products = useAppStore((s) => s.products);
  const categories = useAppStore((s) => s.categories);
  const [cat, setCat] = useState<number | null>(null);

  // Katalog ochilganda eng so'nggi ro'yxat (tugaganlar ko'rinmaydi)
  useEffect(() => {
    useAppStore.getState().refreshCatalog();
  }, []);

  // ?c=slug orqali kategoriya ochish
  useEffect(() => {
    const slug = new URLSearchParams(window.location.search).get('c');
    const found = categories.find((c) => c.slug === slug);
    if (found) setCat(found.id);
  }, [categories]);

  const list = useMemo(() => {
    if (cat) return products.filter((p) => p.categoryId === cat);
    // «Hammasi»: kategoriyalar navbatma-navbat (pijama, pinuar, parfyum, pijama, ...), har birining o'z tartibida
    const groups = categories.map((c) => products.filter((p) => p.categoryId === c.id));
    const known = new Set(categories.map((c) => c.id));
    const rest = products.filter((p) => !known.has(p.categoryId));
    const mixed: typeof products = [];
    for (let i = 0; groups.some((g) => i < g.length); i++) {
      for (const g of groups) if (i < g.length) mixed.push(g[i]);
    }
    return [...mixed, ...rest];
  }, [products, categories, cat]);

  return (
    <div className="page">
      <PageHeader title={t('catalog.title')} />
      <CategoryChips value={cat} onChange={setCat} />
      {list.length ? (
        <div className="grid">
          {list.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <div className="big">🦋</div>
          <p className="muted">{t('catalog.empty')}</p>
        </div>
      )}
    </div>
  );
}

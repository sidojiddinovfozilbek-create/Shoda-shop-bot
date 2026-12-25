'use client';

import { useEffect, useMemo, useState } from 'react';
import { useI18n } from '@/hooks/useI18n';
import { useAppStore } from '@/store/appStore';
import PageHeader from '@/components/layout/PageHeader';
import CategoryChips from '@/components/features/CategoryChips';
import ProductCard from '@/components/features/ProductCard';
import { searchByCode, searchProducts } from '@/lib/search';

export default function CatalogPage() {
  const { t } = useI18n();
  const products = useAppStore((s) => s.products);
  const categories = useAppStore((s) => s.categories);
  const [cat, setCat] = useState<number | null>(null);
  const [query, setQuery] = useState('');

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

  // Qidiruv (tanlangan kategoriya ichida)
  const seasonText = (tag: string) => (t(`season.${tag}`) === `season.${tag}` ? tag : t(`season.${tag}`));
  const shown = useMemo(() => {
    if (!query.trim()) return list;
    // Kod qaysi kategoriya tanlanganidan qat'i nazar topiladi
    const code = searchByCode(products, query);
    if (code.exact.length) return code.exact;
    const found = searchProducts(list, query, categories, seasonText);
    return [...code.partial, ...found.filter((p) => !code.partial.includes(p))];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products, list, query, categories]);

  return (
    <div className="page">
      <PageHeader title={t('catalog.title')} />
      <div className="search-box">
        <svg className="search-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          type="search"
          inputMode="search"
          enterKeyHint="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('catalog.search')}
          aria-label={t('catalog.search')}
        />
        {query && (
          <button className="search-clear" onClick={() => setQuery('')} aria-label={t('common.close')}>
            ✕
          </button>
        )}
      </div>
      <CategoryChips value={cat} onChange={setCat} />
      {shown.length ? (
        <div className="grid">
          {shown.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <p className="muted">{query.trim() ? t('catalog.notFound') : t('catalog.empty')}</p>
        </div>
      )}
    </div>
  );
}

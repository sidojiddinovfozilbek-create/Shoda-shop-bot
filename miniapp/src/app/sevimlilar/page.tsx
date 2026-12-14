'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/hooks/useI18n';
import { tg } from '@/hooks/useTelegram';
import { useAppStore } from '@/store/appStore';
import { useFavorites } from '@/store/favoritesStore';
import ProductCard from '@/components/features/ProductCard';

/** Sevimlilarim: yurakcha bosilgan mahsulotlar (katalogdagi kartalar bilan bir xil) */
export default function FavoritesPage() {
  const { t } = useI18n();
  const router = useRouter();
  const ids = useFavorites((s) => s.ids);
  const products = useAppStore((s) => s.products);
  const list = products.filter((p) => ids.includes(p.id));

  useEffect(() => tg.backButton(() => router.push('/profil')), [router]);

  return (
    <div className="page">
      <h1 className="page-title">{t('profile.favorites')}</h1>
      {list.length ? (
        <div className="grid">
          {list.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <p className="muted">{t('favorites.empty')}</p>
          <Link href="/katalog" className="btn btn-primary" style={{ marginTop: 12 }}>
            {t('home.toCatalog')}
          </Link>
        </div>
      )}
    </div>
  );
}

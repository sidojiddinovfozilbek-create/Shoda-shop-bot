'use client';

import Link from 'next/link';
import { useI18n } from '@/hooks/useI18n';
import { useTheme } from '@/hooks/useTheme';
import { THEMES } from '@/lib/utils';
import { useAppStore } from '@/store/appStore';
import Stories from '@/components/features/Stories';
import Hero from '@/components/features/Hero';
import ModeBadge from '@/components/features/ModeBadge';
import ProductCard from '@/components/features/ProductCard';

export default function HomePage() {
  const { t } = useI18n();
  const { theme, toggle } = useTheme();
  const themePreview = (THEMES.find((x) => x.code === theme) || THEMES[0]).preview;
  const user = useAppStore((s) => s.user);
  const products = useAppStore((s) => s.products);
    // «Sizga tavsiya» — Admin Panelda «Tavsiyaga qo'shish» bosilgan mahsulotlar
  const latest = products.filter((p) => p.inStock && p.isRecommended);

  return (
    <>
      <header className="topbar">
        <div className="row" style={{ gap: 12, minWidth: 0 }}>
          <img src="/images/logo.jpg" alt="Shoda Shop" className="topbar-logo" />
          <h1 className="greeting">
            {t('home.hello', { name: user?.firstName || '' })}
            <small>{t('home.welcome')}</small>
          </h1>
        </div>
        <button className="icon-btn" onClick={toggle} aria-label={t('home.themeToggle')} title={t('home.themeToggle')}>
          <span className="theme-preview theme-toggle" style={{ background: themePreview }} />
        </button>
      </header>
      <div style={{ padding: '8px 16px 0' }}>
        <ModeBadge />
      </div>

      <Stories />
      <Hero />

      {latest.length > 0 && (
        <div className="page" style={{ paddingTop: 0 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h2 className="section-title">{t('home.newProducts')}</h2>
            <Link href="/katalog" className="link-btn">
              {t('home.seeAll')} →
            </Link>
          </div>
          <div className="grid">
            {latest.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      )}
    </>
  );
}

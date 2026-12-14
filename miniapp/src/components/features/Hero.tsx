'use client';

import Link from 'next/link';
import { useI18n } from '@/hooks/useI18n';
import Icon from '@/components/ui/Icon';
import { useAppStore } from '@/store/appStore';

export default function Hero() {
  const { t } = useI18n();
  // Asosiy rasm — Admin Panelda «Asosiy rasm qilib belgilash» bosilgan mahsulot; bosilsa o'sha mahsulot ochiladi
  const hero = useAppStore((s) => s.products.find((p) => p.isHero && p.inStock));
  const openProduct = useAppStore((s) => s.openProduct);
  const heroImg = hero ? hero.images[0] || hero.colors[0]?.images[0] : null;
  return (
    <>
      <div className="hero" onClick={() => hero && openProduct(hero.id)} role={hero ? 'button' : undefined}>
        <img src={heroImg || '/images/hero.jpg'} alt="Shoda Shop" />
        <div className="hero-text">
          <h2>{t('home.heroTitle')}</h2>
          <p>{t('home.heroText')}</p>
        </div>
      </div>
      <div className="hero-actions">
        <Link href="/katalog" className="btn btn-primary btn-block">
          {t('home.toCatalog')}
        </Link>
        <Link href="/manzil" className="btn btn-outline btn-block">
          <Icon name="location" size={20} />
          {t('home.address')}
        </Link>
      </div>
    </>
  );
}

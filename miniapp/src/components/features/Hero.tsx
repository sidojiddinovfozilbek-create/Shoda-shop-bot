'use client';

import Link from 'next/link';
import { useI18n } from '@/hooks/useI18n';
import Icon from '@/components/ui/Icon';

export default function Hero() {
  const { t } = useI18n();
  return (
    <>
      <div className="hero">
        <img src="/images/hero.jpg" alt="Shoda Shop" />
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

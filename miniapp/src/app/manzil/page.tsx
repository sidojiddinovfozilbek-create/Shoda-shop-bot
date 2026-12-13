'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/hooks/useI18n';
import { tg } from '@/hooks/useTelegram';
import { useAppStore } from '@/store/appStore';
import { LOCATIONS } from '@/lib/locations';
import Icon from '@/components/ui/Icon';

const ShopMap = dynamic(() => import('@/components/features/ShopMap'), {
  ssr: false,
  loading: () => <div className="shop-map skeleton" />,
});

/** Manzilimiz: ilova ichidagi xarita va manzillar ro'yxati */
export default function AddressPage() {
  const { t, lang } = useI18n();
  const router = useRouter();
  const config = useAppStore((s) => s.config);
  const [focus, setFocus] = useState<string | null>(null);

  useEffect(() => tg.backButton(() => router.back()), [router]);

  return (
    <div className="page">
      <h1 className="page-title">{t('address.title')}</h1>

      <ShopMap locations={LOCATIONS} lang={lang} focusId={focus} />

      <div className="locations">
        {LOCATIONS.map((l, i) => (
          <div className="location-card" key={l.id}>
            <div className="location-area">
              {i + 1}-{t('address.branch')} · {l.area[lang]}
            </div>
            <button
              className="location-name"
              onClick={() => {
                if (l.lat != null) {
                  tg.haptic('select');
                  setFocus(l.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
            >
              {l.name[lang]}
            </button>
            {l.address[lang] && (
              <div className="location-row">
                <Icon name="location" size={18} />
                <span>{l.address[lang]}</span>
              </div>
            )}
            <button className="btn btn-primary btn-block" onClick={() => tg.openLink(l.mapsUrl)}>
              <Icon name="location" size={18} className="icon-on-primary" />
              {t('address.openMap')}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

'use client';

import { useI18n } from '@/hooks/useI18n';
import { tg } from '@/hooks/useTelegram';
import { useAppStore } from '@/store/appStore';
import { loc } from '@/lib/utils';

export default function CategoryChips({ value, onChange }: { value: number | null; onChange: (id: number | null) => void }) {
  const categories = useAppStore((s) => s.categories);
  const { t, lang } = useI18n();
  const pick = (id: number | null) => {
    tg.haptic('select');
    onChange(id);
  };
  return (
    <div className="chips">
      <button className={`chip ${value == null ? 'active' : ''}`} onClick={() => pick(null)}>
        {t('catalog.all')}
      </button>
      {categories.map((c) => (
        <button key={c.id} className={`chip ${value === c.id ? 'active' : ''}`} onClick={() => pick(c.id)}>
          {loc(c, 'name', lang)}
        </button>
      ))}
    </div>
  );
}

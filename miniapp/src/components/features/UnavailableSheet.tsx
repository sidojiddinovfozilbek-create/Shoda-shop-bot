'use client';

import BottomSheet from '@/components/ui/BottomSheet';
import { useI18n } from '@/hooks/useI18n';
import { tg } from '@/hooks/useTelegram';
import { useAppStore } from '@/store/appStore';
import { useCartStore } from '@/store/cartStore';
import type { CartLine } from '@/hooks/useCart';

/** «Bu mahsulot hozircha mavjud emas — Admin bilan bog'laning» oynasi */
export default function UnavailableSheet({ open, lines, onClose }: { open: boolean; lines: CartLine[]; onClose: () => void }) {
  const { t, lang } = useI18n();
  const config = useAppStore((s) => s.config);
  const remove = useCartStore((s) => s.remove);
  const bad = lines.filter((l) => !l.available);

  const contact = () => {
    if (config?.managerUsername) tg.openTelegramLink(`https://t.me/${config.managerUsername}`);
  };
  const removeAll = () => {
    tg.haptic('light');
    bad.forEach((l) => remove(l.key));
    onClose();
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      footer={
        <div style={{ display: 'grid', gap: 8 }}>
          {config?.managerUsername && (
            <button className="btn btn-primary btn-block" onClick={contact}>
              {t('unavailable.contact')}
            </button>
          )}
          <button className="btn btn-outline btn-block" onClick={removeAll}>
            {t('unavailable.remove')}
          </button>
        </div>
      }
    >
      <div className="unavailable">
        <div className="unavailable-ico">!</div>
        <h2 className="p-title" style={{ textAlign: 'center' }}>{t('unavailable.title')}</h2>
        <p className="muted" style={{ textAlign: 'center', marginTop: 0 }}>{t('unavailable.text')}</p>
        {bad.map((l) => (
          <div className="unavailable-item" key={l.key}>
            {l.image ? <img src={l.image} alt="" /> : <div className="unavailable-noimg" />}
            <span>{l.name ? l.name[lang] || l.name.uz : '—'}</span>
          </div>
        ))}
      </div>
    </BottomSheet>
  );
}

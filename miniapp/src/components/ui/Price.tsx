'use client';

import { useI18n } from '@/hooks/useI18n';

export default function Price({ value, old, suffix }: { value: number; old?: number | null; suffix?: string }) {
  const { money } = useI18n();
  return (
    <div className="price">
      <span className={`price-now ${old ? 'sale' : ''}`}>{money(value)}</span>
      {suffix && <span className="price-unit">{suffix}</span>}
      {old ? <span className="price-old">{money(old)}</span> : null}
    </div>
  );
}

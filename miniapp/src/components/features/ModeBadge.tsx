'use client';

import Link from 'next/link';
import { useI18n } from '@/hooks/useI18n';
import { useCartStore } from '@/store/cartStore';

/** Joriy xarid turi (Dona / Optom). Bosilsa Profilga o'tadi (u yerda almashtiriladi). */
export default function ModeBadge() {
  const mode = useCartStore((s) => s.mode);
  const { t } = useI18n();
  return (
    <Link href="/profil" className="mode-badge">
      {t(`mode.badge.${mode}`)}
    </Link>
  );
}

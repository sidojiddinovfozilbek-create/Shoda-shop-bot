'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/hooks/useI18n';
import { tg } from '@/hooks/useTelegram';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import { useAppStore } from '@/store/appStore';
import { useCartStore } from '@/store/cartStore';
import type { Order, User } from '@/lib/types';

export default function OrderCard({ order: o }: { order: Order }) {
  const [open, setOpen] = useState(false);
  const { t, lang, money } = useI18n();
  const router = useRouter();
  const products = useAppStore((s) => s.products);
  const user = useAppStore((s) => s.user);
  const setUser = useAppStore((s) => s.setUser);
  const showToast = useAppStore((s) => s.showToast);

  const reorder = async () => {
    const cart = useCartStore.getState();
    if (cart.mode !== o.mode) {
      if (cart.items.length && !(await tg.confirm(t('profile.modeWarn')))) return;
      cart.syncMode(o.mode);
      if (user) setUser({ ...user, mode: o.mode });
      api.patch<User>('/me', { mode: o.mode }).then(setUser).catch(() => {});
    }
    let added = 0;
    for (const it of o.items) {
      const p = products.find((x) => x.id === it.productId);
      if (!p || !p.inStock) continue;
      const size = it.size && p.sizes.includes(it.size) ? it.size : null;
      if (p.sizes.length && !size) continue;
      const colorIndex = it.colorIndex != null && p.colors[it.colorIndex] ? it.colorIndex : p.colors.length ? 0 : null;
      useCartStore.getState().add({ productId: p.id, colorIndex, size, qty: it.qty, name: { uz: p.nameUz, ru: p.nameRu, en: p.nameEn }, image: p.images[0] || null });
      added++;
    }
    tg.haptic(added ? 'success' : 'error');
    if (added) {
      showToast(t('product.added'));
      router.push('/savat');
    } else showToast(t('err.PRODUCT_NOT_FOUND'));
  };

  return (
    <div className="order-card">
      <button className="order-head" onClick={() => setOpen(!open)}>
        <div style={{ flex: 1 }}>
          <b>#{o.id}</b> <span className="muted" style={{ fontSize: 13 }}>· {formatDate(o.createdAt, lang)}</span>
          <div style={{ fontWeight: 600, marginTop: 2 }}>{money(o.total)}</div>
        </div>
        <span className={`status ${o.status}`}>{t(`status.${o.status}`)}</span>
        <span className="muted">{open ? '▴' : '▾'}</span>
      </button>
      {open && (
        <div className="order-body">
          {o.items.map((it, i) => (
            <div className="order-item" key={i}>
              {it.image ? <img src={it.image} alt="" /> : <div style={{ width: 44 }} />}
              <div style={{ flex: 1 }}>
                <div>{it.name[lang] || it.name.uz}</div>
                <div className="muted" style={{ fontSize: 12.5 }}>
                  {[it.color ? it.color[lang] || it.color.uz : null, it.size].filter(Boolean).join(' · ')}
                </div>
                <div className="muted" style={{ fontSize: 12.5 }}>
                  {it.unit === 'pack' ? t('cart.packs', { packs: it.qty, pieces: it.qty * it.packSize }) : t('cart.pieces', { n: it.qty })} × {money(it.unitPrice)}
                </div>
              </div>
              <b style={{ whiteSpace: 'nowrap' }}>{money(it.lineTotal)}</b>
            </div>
          ))}
          <div className="summary-row" style={{ marginTop: 8 }}>
            <span>{t('orders.delivery')}</span>
            <span className="muted" style={{ textAlign: 'right' }}>
              {o.delivery === 'PICKUP'
                ? t('checkout.pickup')
                : o.btsMode === 'BRANCH' && o.btsBranch
                  ? `${o.region}, ${o.btsBranch}`
                  : [o.region, o.city, o.address].filter(Boolean).join(', ')}
            </span>
          </div>
          {o.deliveryFee > 0 && (
            <div className="summary-row">
              <span>{o.btsMode === 'HOME' ? t('checkout.feeHome') : t('checkout.feeBranch')}</span>
              <span>{money(o.deliveryFee)}</span>
            </div>
          )}
          <div className="summary-row total">
            <span>{t('orders.total')}</span>
            <span>{money(o.total + (o.deliveryFee || 0))}</span>
          </div>
          <button className="btn btn-outline btn-block" style={{ marginTop: 10 }} onClick={reorder}>
            🔁 {t('orders.reorder')}
          </button>
        </div>
      )}
    </div>
  );
}

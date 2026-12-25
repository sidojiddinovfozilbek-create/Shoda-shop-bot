'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/hooks/useI18n';
import { useCart } from '@/hooks/useCart';
import { tg } from '@/hooks/useTelegram';
import { useCartStore } from '@/store/cartStore';
import { useAppStore } from '@/store/appStore';
import { loc } from '@/lib/utils';
import PageHeader from '@/components/layout/PageHeader';
import Stepper from '@/components/ui/Stepper';
import CheckoutForm from '@/components/features/CheckoutForm';
import PaymentView from '@/components/features/PaymentView';
import UnavailableSheet from '@/components/features/UnavailableSheet';
import { api } from '@/lib/api';
import type { Order, Product } from '@/lib/types';

export default function CartPage() {
  const { t, lang, money } = useI18n();
  const router = useRouter();
  const { lines, total, mode } = useCart();
  const setQty = useCartStore((s) => s.setQty);
  const remove = useCartStore((s) => s.remove);
  const openProduct = useAppStore((s) => s.openProduct);
  const [step, setStep] = useState<'cart' | 'form' | 'pay' | 'done'>('cart');
  const [order, setOrder] = useState<Order | null>(null);
  const [unavailableOpen, setUnavailableOpen] = useState(false);
  const [checking, setChecking] = useState(false);
  const snapshot = useCartStore((s) => s.snapshot);

  // Katalogdan yo'qolgan mahsulotning nomi/rasmi bo'lmasa — serverdan olib qo'yamiz
  useEffect(() => {
    for (const l of lines) {
      if (l.product || l.name) continue;
      api
        .get<Product>(`/products/${l.productId}`)
        .then((p) => snapshot(l.key, { name: { uz: p.nameUz, ru: p.nameRu, en: p.nameEn }, image: p.images[0] || null }))
        .catch(() => {});
    }
  }, [lines, snapshot]);

  /** «Buyurtma berish»: avval katalogni yangilaymiz, tugagan mahsulot bo'lsa — ogohlantiramiz */
  const goCheckout = async () => {
    setChecking(true);
    await useAppStore.getState().refreshCatalog();
    setChecking(false);
    const fresh = useAppStore.getState().products;
    const items = useCartStore.getState().items;
    if (items.some((i) => !fresh.find((p) => p.id === i.productId && p.inStock))) {
      tg.haptic('error');
      setUnavailableOpen(true);
      return;
    }
    setStep('form');
  };

  const back = useCallback(() => setStep('cart'), []);
  const toOrders = useCallback(() => router.push('/buyurtmalar'), [router]);
  useEffect(() => (step === 'form' ? tg.backButton(back) : step === 'pay' ? tg.backButton(toOrders) : undefined), [step, back, toOrders]);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step]);

  if (step === 'pay' && order) return <PaymentView order={order} onSent={toOrders} onLater={toOrders} />;

  if (step === 'done' && order) {
    return (
      <div className="center-screen">
        <div>
          <div className="success-ico">✓</div>
          <h1 className="page-title">{t('done.title')}</h1>
          <p>{t('done.text')}</p>
          <p style={{ fontWeight: 600, fontSize: 18 }}>{t('done.number', { id: order.id })}</p>
          <div style={{ display: 'grid', gap: 10, marginTop: 20 }}>
            <Link href="/buyurtmalar" className="btn btn-primary btn-block">
              {t('done.toOrders')}
            </Link>
            <Link href="/" className="btn btn-outline btn-block">
              {t('done.toHome')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'form' && lines.length) {
    return (
      <>
        <CheckoutForm
          onBack={back}
          onDone={(o) => {
            setOrder(o);
            setStep(o.paymentStatus === 'WAITING' ? 'pay' : 'done');
          }}
          onUnavailable={() => setUnavailableOpen(true)}
        />
        <UnavailableSheet
          open={unavailableOpen}
          lines={lines}
          onClose={() => {
            setUnavailableOpen(false);
            setStep('cart');
          }}
        />
      </>
    );
  }

  if (!lines.length) {
    return (
      <div className="page">
        <PageHeader title={t('cart.title')} />
        <div className="empty">
          <h3>{t('cart.empty')}</h3>
          <p className="muted">{t('cart.emptyText')}</p>
          <Link href="/katalog" className="btn btn-primary" style={{ marginTop: 12 }}>
            {t('home.toCatalog')}
          </Link>
        </div>
      </div>
    );
  }

  const hasUnavailable = lines.some((l) => !l.available);

  return (
    <div className="page">
      <PageHeader title={t('cart.title')} />
      {lines.map((l) => {
        const p = l.product;
        const color = p && l.colorIndex != null ? p.colors[l.colorIndex] : null;
        return (
          <div className="cart-line" key={l.key} style={{ opacity: l.available ? 1 : 0.55 }}>
            <button onClick={() => p && openProduct(p.id)} aria-label="open">
              {l.image ? <img src={l.image} alt="" /> : <div style={{ width: 76, height: 100 }} />}
            </button>
            <div style={{ position: 'relative', minWidth: 0 }}>
              <div className="cart-line-name">{p ? loc(p, 'name', lang) : l.name ? l.name[lang] || l.name.uz : '—'}</div>
              <div className="cart-line-meta">
                {[color ? loc(color, 'name', lang) : null, l.size].filter(Boolean).join(' · ')}
                {!l.available && <span style={{ color: 'var(--accent)' }}> · {t('unavailable.short')}</span>}
              </div>
              <div className="cart-line-meta">
                {t('cart.unitPrice', { price: money(l.unitPrice) })}
                {mode === 'optom' ? ` ${t('product.perPiece')}` : ''}
              </div>
              {mode === 'optom' && <div className="cart-line-meta">{l.unit === 'piece' ? t('cart.pieces', { n: l.qty }) : t('cart.packs', { packs: l.qty, pieces: l.qty * l.pack })}</div>}
              <div className="cart-line-bottom">
                <Stepper small value={l.qty} onChange={(v) => setQty(l.key, v)} />
                <span className="cart-line-total">{money(l.lineTotal)}</span>
              </div>
              <button
                className="remove-btn"
                aria-label={t('cart.remove')}
                onClick={() => {
                  tg.haptic('light');
                  remove(l.key);
                }}
              >
                ✕
              </button>
            </div>
          </div>
        );
      })}

      <div className="summary">
        <div className="summary-row total" style={{ borderTop: 0, marginTop: 0, paddingTop: 0 }}>
          <span>{t('cart.itemsTotal')}</span>
          <span>{money(total)}</span>
        </div>
        <div className="summary-row">
          <span>{t('cart.delivery')}</span>
          <span className="muted" style={{ textAlign: 'right' }}>{t('cart.deliveryAtCheckout')}</span>
        </div>
      </div>
      {hasUnavailable && <div className="form-error">{t('unavailable.title')}</div>}

      <div className="sticky-bottom">
        <button className="btn btn-primary btn-block" disabled={checking || lines.length === 0} onClick={goCheckout}>
          {t('cart.checkout')} · {money(total)}
        </button>
      </div>
      <UnavailableSheet open={unavailableOpen} lines={lines} onClose={() => setUnavailableOpen(false)} />
    </div>
  );
}

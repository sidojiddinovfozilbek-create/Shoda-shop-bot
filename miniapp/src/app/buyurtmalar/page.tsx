'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/hooks/useI18n';
import { tg } from '@/hooks/useTelegram';
import { api } from '@/lib/api';
import PaymentView from '@/components/features/PaymentView';
import OrderCard from '@/components/features/OrderCard';
import type { Order } from '@/lib/types';

export default function OrdersPage() {
  const { t } = useI18n();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState(false);

  const [payId, setPayId] = useState<number | null>(null);

  useEffect(() => {
    // Botdagi «To'lovni yakunlash» tugmasi: ?pay=<buyurtma raqami>
    setPayId(Number(new URLSearchParams(window.location.search).get('pay')) || null);
    api.get<Order[]>('/orders').then(setOrders).catch(() => setError(true));
  }, []);

  const paying = orders?.find((o) => o.id === payId && o.paymentStatus === 'WAITING' && o.status !== 'CANCELLED') || null;
  const closePay = useCallback(() => {
    setPayId(null);
    window.history.replaceState(null, '', '/buyurtmalar');
  }, []);

  const isPaying = !!paying;
  useEffect(() => tg.backButton(() => (isPaying ? closePay() : router.push('/profil'))), [router, isPaying, closePay]);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [isPaying]);

  if (paying) {
    return (
      <PaymentView
        key={paying.id}
        order={paying}
        onSent={(o) => {
          setOrders((list) => list && list.map((x) => (x.id === o.id ? o : x)));
          closePay();
        }}
        onLater={closePay}
      />
    );
  }

  return (
    <div className="page">
      <h1 className="page-title">{t('profile.orders')}</h1>
      {error && <p className="form-error">{t('common.error')}</p>}
      {!orders && !error && (
        <>
          <div className="skeleton" style={{ height: 70, marginBottom: 10 }} />
          <div className="skeleton" style={{ height: 70, marginBottom: 10 }} />
        </>
      )}
      {orders && !orders.length && (
        <div className="empty">
          <p className="muted">{t('profile.noOrders')}</p>
        </div>
      )}
      {orders?.map((o) => <OrderCard key={o.id} order={o} onPay={() => setPayId(o.id)} />)}
    </div>
  );
}

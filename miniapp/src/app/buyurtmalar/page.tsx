'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/hooks/useI18n';
import { tg } from '@/hooks/useTelegram';
import { api } from '@/lib/api';
import OrderCard from '@/components/features/OrderCard';
import type { Order } from '@/lib/types';

export default function OrdersPage() {
  const { t } = useI18n();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    api.get<Order[]>('/orders').then(setOrders).catch(() => setError(true));
  }, []);

  useEffect(() => tg.backButton(() => router.push('/profil')), [router]);

  return (
    <div className="page">
      <h1 className="page-title">{t('profile.orders').replace(/^\S+\s/, '')}</h1>
      {error && <p className="form-error">{t('common.error')}</p>}
      {!orders && !error && (
        <>
          <div className="skeleton" style={{ height: 70, marginBottom: 10 }} />
          <div className="skeleton" style={{ height: 70, marginBottom: 10 }} />
        </>
      )}
      {orders && !orders.length && (
        <div className="empty">
          <div className="big">📜</div>
          <p className="muted">{t('profile.noOrders')}</p>
        </div>
      )}
      {orders?.map((o) => <OrderCard key={o.id} order={o} />)}
    </div>
  );
}

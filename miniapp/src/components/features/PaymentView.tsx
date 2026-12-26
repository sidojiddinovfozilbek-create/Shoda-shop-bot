'use client';

import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/hooks/useI18n';
import { tg } from '@/hooks/useTelegram';
import { api, ApiError } from '@/lib/api';
import { isPdf, prepareReceipt } from '@/lib/image';
import { useAppStore } from '@/store/appStore';
import type { Order, PaymentInfo } from '@/lib/types';

const groups = (n: string) => n.replace(/(\d{4})(?=\d)/g, '$1 ');

/** Kartaga to'lov: karta raqamlari, summa va chek rasmini yuklash */
export default function PaymentView({ order, onSent, onLater }: { order: Order; onSent: (o: Order) => void; onLater: () => void }) {
  const { t, money } = useI18n();
  const config = useAppStore((s) => s.config);
  const [info, setInfo] = useState<PaymentInfo | null>(null);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState<number | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const load = () => {
    setFailed(false);
    api.get<PaymentInfo>('/payment').then(setInfo).catch(() => setFailed(true));
  };
  useEffect(load, []);
  useEffect(() => {
    if (!file) return undefined;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const copy = async (id: number, number: string) => {
    try {
      await navigator.clipboard.writeText(number);
    } catch {
      // Ayrim telefonlarda clipboard yopiq — eski usul
      const el = document.createElement('textarea');
      el.value = number;
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      const ok = document.execCommand('copy');
      el.remove();
      if (!ok) return;
    }
    tg.haptic('success');
    setCopied(id);
  };

  const send = async () => {
    if (!file) return;
    setSending(true);
    setError(null);
    try {
      const saved = await api.upload<Order>(`/orders/${order.id}/receipt`, await prepareReceipt(file));
      tg.haptic('success');
      onSent(saved);
    } catch (e) {
      tg.haptic('error');
      const key = `err.${e instanceof ApiError ? e.code : 'SERVER_ERROR'}`;
      const msg = t(key);
      setError(msg === key ? t('common.error') : msg);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="page">
      <h1 className="page-title">{t('pay.title')}</h1>
      <p className="muted" style={{ marginTop: -6 }}>{t('pay.text', { id: order.id })}</p>

      <div className="pay-card">
        <div className="pay-label">{t('pay.sum')}</div>
        <div className="pay-sum">{money(order.total + order.cartFee)}</div>
        {info && info.cards.length > 0 && <div className="pay-label">{t(info.cards.length > 1 ? 'pay.chooseCard' : 'pay.toCard')}</div>}
        {info?.cards.map((c) => (
          <div className="pay-number" key={c.id}>
            <div>
              <b>{groups(c.number)}</b>
              <span>{c.holder}</span>
            </div>
            <button type="button" onClick={() => copy(c.id, c.number)}>{copied === c.id ? t('pay.copied') : t('pay.copy')}</button>
          </div>
        ))}
        {info && !info.cards.length && <div className="pay-label">{t('pay.noCards', { manager: config?.managerUsername || '' })}</div>}
        {!info && !failed && <div className="pay-label">{t('common.loading')}</div>}
        {failed && (
          <button type="button" className="btn btn-outline btn-block" onClick={load}>
            {t('common.retry')}
          </button>
        )}
      </div>

      <ol className="pay-steps">
        <li>{t('pay.step1')}</li>
        <li>{t('pay.step2')}</li>
        <li>{t('pay.step3')}</li>
      </ol>

      <input
        ref={input}
        type="file"
        accept="image/*,application/pdf,.pdf"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) setFile(f);
          e.target.value = '';
          setError(null);
        }}
      />
      {file && preview ? (
        <div className="pay-receipt">
          {isPdf(file) ? <span className="pay-pdf">PDF</span> : <img src={preview} alt="" />}
          <div style={{ minWidth: 0 }}>
            {t('pay.ready')}
            {isPdf(file) && <div className="muted pay-file">{file.name}</div>}
            <button type="button" className="link-btn" onClick={() => input.current?.click()}>
              {t('pay.change')}
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="pay-upload" onClick={() => input.current?.click()}>
          {t('pay.upload')}
        </button>
      )}
      {error && <div className="form-error">{error}</div>}

      <div className="sticky-bottom">
        <button className="btn btn-primary btn-block" disabled={!file || sending} onClick={send}>
          {sending ? t('checkout.sending') : t('pay.send')}
        </button>
        <button className="btn btn-block" style={{ minHeight: 44, color: 'var(--muted)' }} onClick={onLater}>
          {t('pay.later')}
        </button>
      </div>
    </div>
  );
}

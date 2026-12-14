'use client';

import { useEffect, useMemo, useState } from 'react';
import uz from '@/locales/uz.json';
import Switch from '@/components/ui/Switch';
import Icon from '@/components/ui/Icon';
import { useI18n } from '@/hooks/useI18n';
import { tg } from '@/hooks/useTelegram';
import { useCart } from '@/hooks/useCart';
import { api, ApiError } from '@/lib/api';
import { loc, priceFor, REGIONS } from '@/lib/utils';
import { useAppStore } from '@/store/appStore';
import { useCartStore } from '@/store/cartStore';
import type { BtsData, Order, User } from '@/lib/types';

const uzDict = uz as Record<string, string>;
const regionKeyByName = (name?: string) => REGIONS.find((k) => uzDict[`region.${k}`] === name) || '';

type Delivery = 'BTS' | 'PICKUP';
type BtsMode = 'BRANCH' | 'HOME';

/** Buyurtma shakli. Saqlangan ma'lumotlar avtomatik to'ldiriladi. */
export default function CheckoutForm({
  onBack,
  onDone,
  onUnavailable,
}: {
  onBack: () => void;
  onDone: (order: Order) => void;
  onUnavailable: () => void;
}) {
  const { t, lang, money } = useI18n();
  const user = useAppStore((s) => s.user);
  const setUser = useAppStore((s) => s.setUser);
  const config = useAppStore((s) => s.config);
  const products = useAppStore((s) => s.products);
  const { lines, total, mode } = useCart();
  const clear = useCartStore((s) => s.clear);

  const saved = user?.savedForm || {};
  const [form, setForm] = useState({
    customerName: saved.customerName || [user?.firstName, user?.lastName].filter(Boolean).join(' '),
    phone: saved.phone || user?.phone || '+998 ',
    regionKey: saved.regionKey || regionKeyByName(saved.region || undefined),
    city: saved.btsMode === 'HOME' ? saved.city || '' : '',
    address: saved.btsMode === 'HOME' ? saved.address || '' : '',
    delivery: (saved.delivery || 'BTS') as Delivery,
    btsMode: (saved.btsMode || 'BRANCH') as BtsMode,
    branchCode: saved.btsBranchCode || '',
    shopName: saved.shopName || '',
    comment: '',
  });
  const [bts, setBts] = useState<BtsData | null>(null);
  const [bump, setBump] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    api.get<BtsData>('/bts').then(setBts).catch(() => {});
  }, []);

  const bumpProduct = useMemo(
    () => (config?.orderBump.enabled ? products.find((p) => p.id === config.orderBump.productId && p.inStock) : undefined),
    [config, products],
  );
  const bumpPrice = bumpProduct ? priceFor(bumpProduct, mode).lineUnit : 0;

  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const upd = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    set({ [k]: e.target.value } as Partial<typeof form>);

  const region = bts && form.regionKey ? bts.regions[form.regionKey] : null;
  const branches = region?.branches || [];
  const branchGroups = useMemo(() => {
    const groups = new Map<string, typeof branches>();
    for (const b of branches) groups.set(b.district || '—', [...(groups.get(b.district || '—') || []), b]);
    return [...groups.entries()];
  }, [branches]);
  const branch = branches.find((b) => b.code === form.branchCode) || null;

  const isBts = form.delivery === 'BTS';
  const isBranch = isBts && form.btsMode === 'BRANCH';
  const isHome = isBts && form.btsMode === 'HOME';
  const fee = isBts && region ? (isHome ? region.homeFee : region.branchFee) : 0;
  const itemsTotal = total + (bump ? bumpPrice : 0);
  const grand = itemsTotal + fee;

  const phoneOk = form.phone.replace(/\D/g, '').length >= 9;
  const addressOk = !isBts || (form.regionKey && (isBranch ? !!branch : form.city.trim() && form.address.trim()));
  const valid = form.customerName.trim() && phoneOk && addressOk;

  const useTgPhone = async () => {
    const r = await tg.requestContact();
    if (r.phone) {
      const phone = r.phone.startsWith('+') ? r.phone : `+${r.phone}`;
      set({ phone });
    } else if (r.ok) {
      // Raqam bot orqali saqlanadi — biroz kutib qayta o'qiymiz
      setTimeout(async () => {
        const me = await api.get<User>('/me').catch(() => null);
        if (me?.phone) {
          setUser(me);
          set({ phone: me.phone });
        }
      }, 1500);
    }
  };

  const submit = async () => {
    // Avval mahsulotlar hali bormi — katalogni yangilab tekshiramiz
    await useAppStore.getState().refreshCatalog();
    const fresh = useAppStore.getState().products;
    if (lines.some((l) => !fresh.find((p) => p.id === l.productId && p.inStock))) {
      tg.haptic('error');
      onUnavailable();
      return;
    }
    setTouched(true);
    if (!valid) {
      tg.haptic('error');
      return;
    }
    setSending(true);
    setError(null);
    try {
      const order = await api.post<Order>('/orders', {
        items: lines.filter((l) => l.available).map((l) => ({ productId: l.productId, colorIndex: l.colorIndex, size: l.size, qty: l.qty })),
        customerName: form.customerName,
        phone: form.phone,
        region: isBts && form.regionKey ? uzDict[`region.${form.regionKey}`] : '',
        regionKey: isBts ? form.regionKey : '',
        city: isHome ? form.city : '',
        address: isHome ? form.address : '',
        delivery: form.delivery,
        btsMode: isBts ? form.btsMode : null,
        btsBranchCode: isBranch ? form.branchCode : null,
        shopName: mode === 'optom' ? form.shopName : '',
        comment: form.comment,
        orderBump: bump,
      });
      tg.haptic('success');
      clear();
      api.get<User>('/me').then(setUser).catch(() => {});
      onDone(order);
    } catch (e) {
      tg.haptic('error');
      const code = e instanceof ApiError ? e.code : 'SERVER_ERROR';
      if (code === 'OUT_OF_STOCK' || code === 'PRODUCT_NOT_FOUND') {
        await useAppStore.getState().refreshCatalog();
        onUnavailable();
        return;
      }
      const key = `err.${code}`;
      const msg = t(key);
      setError(msg === key ? t('common.error') : msg);
    } finally {
      setSending(false);
    }
  };

  const inv = (bad: boolean) => (touched && bad ? 'invalid' : '');
  const errorHint = !phoneOk
    ? t('err.PHONE_REQUIRED')
    : !form.customerName.trim()
      ? t('err.NAME_REQUIRED')
      : isBranch && form.regionKey && !branch
        ? t('err.BRANCH_REQUIRED')
        : t('err.ADDRESS_REQUIRED');

  return (
    <div className="page">
      <h1 className="page-title">{t('checkout.title')}</h1>

      <label className="field">
        <span>{t('checkout.name')}</span>
        <input className={`input ${inv(!form.customerName.trim())}`} value={form.customerName} onChange={upd('customerName')} autoComplete="name" />
      </label>

      <label className="field">
        <span>{t('checkout.phone')}</span>
        <input className={`input ${inv(!phoneOk)}`} value={form.phone} onChange={upd('phone')} inputMode="tel" autoComplete="tel" />
      </label>
      {!phoneOk && (
        <button type="button" className="link-btn" style={{ margin: '-4px 0 12px' }} onClick={useTgPhone}>
          {t('checkout.useTgPhone')}
        </button>
      )}

      <div className="field">
        <span>{t('checkout.delivery')}</span>
        <div className="radio-cards">
          <button type="button" className={`radio-card ${isBts ? 'active' : ''}`} onClick={() => set({ delivery: 'BTS' })}>
            <span className="r" />
            <span>
              {t('checkout.bts')}
              <small>{t('checkout.btsHint')}</small>
            </span>
          </button>

          {isBts && (
            <div className="sub-options">
              {(['BRANCH', 'HOME'] as BtsMode[]).map((m) => (
                <button key={m} type="button" className={`radio-card sub ${form.btsMode === m ? 'active' : ''}`} onClick={() => set({ btsMode: m })}>
                  <span className="r" />
                  <span>
                    {m === 'BRANCH' ? t('checkout.btsBranch') : t('checkout.btsHome')}
                    <small>{m === 'BRANCH' ? t('checkout.btsBranchHint') : t('checkout.btsHomeHint')}</small>
                  </span>
                </button>
              ))}
            </div>
          )}

          <button type="button" className={`radio-card ${!isBts ? 'active' : ''}`} onClick={() => set({ delivery: 'PICKUP' })}>
            <span className="r" />
            <span>
              {t('checkout.pickup')}
              <small>{t('checkout.pickupHint')}</small>
            </span>
          </button>
        </div>
      </div>

      {isBts && (
        <>
          <label className="field">
            <span>{t('checkout.region')}</span>
            <select
              className={`select ${inv(!form.regionKey)}`}
              value={form.regionKey}
              onChange={(e) => set({ regionKey: e.target.value, branchCode: '', city: '' })}
            >
              <option value="">{t('checkout.chooseRegion')}</option>
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {t(`region.${r}`)}
                </option>
              ))}
            </select>
          </label>

          {isBranch && (
            <label className="field">
              <span>{t('checkout.branch')}</span>
              <select
                className={`select ${inv(!branch)}`}
                value={form.branchCode}
                onChange={upd('branchCode')}
                disabled={!form.regionKey || !bts}
              >
                <option value="">{form.regionKey ? t('checkout.chooseBranch', { n: branches.length }) : t('checkout.chooseRegionFirst')}</option>
                {branchGroups.map(([district, list]) => (
                  <optgroup key={district} label={district}>
                    {list.map((b) => (
                      <option key={b.code} value={b.code}>
                        {b.name} — {b.address}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              {branch && (
                <small className="field-note">
                  <Icon name="location" size={13} /> {branch.address}
                </small>
              )}
            </label>
          )}

          {isHome && (
            <>
              <label className="field">
                <span>{t('checkout.city')}</span>
                <input
                  className={`input ${inv(!form.city.trim())}`}
                  value={form.city}
                  onChange={upd('city')}
                  list="districts"
                  placeholder={form.regionKey ? t('checkout.cityPh') : t('checkout.chooseRegionFirst')}
                />
                <datalist id="districts">
                  {(region?.districts || []).map((d) => (
                    <option key={d} value={d} />
                  ))}
                </datalist>
              </label>
              <label className="field">
                <span>{t('checkout.homeAddress')}</span>
                <input className={`input ${inv(!form.address.trim())}`} value={form.address} onChange={upd('address')} placeholder={t('checkout.homeAddressPh')} />
              </label>
            </>
          )}
        </>
      )}

      {mode === 'optom' && (
        <label className="field">
          <span>{t('checkout.shopName')}</span>
          <input className="input" value={form.shopName} onChange={upd('shopName')} />
        </label>
      )}

      <label className="field">
        <span>{t('checkout.comment')}</span>
        <textarea className="textarea" value={form.comment} onChange={upd('comment')} placeholder={t('checkout.commentPh')} />
      </label>

      {bumpProduct && (
        <div className="switch-row" style={{ marginBottom: 12 }}>
          <span style={{ flex: 1, fontSize: 14 }}>{t('checkout.bump', { name: loc(bumpProduct, 'name', lang), price: money(bumpPrice) })}</span>
          <Switch on={bump} onChange={setBump} />
        </div>
      )}

      <div className="summary">
        <div className="summary-row">
          <span>{t('cart.itemsTotal')}</span>
          <b>{money(itemsTotal)}</b>
        </div>
        <div className="summary-row">
          <span>{isBts ? (isHome ? t('checkout.feeHome') : t('checkout.feeBranch')) : t('cart.delivery')}</span>
          {isBts ? (
            region ? <b>{money(fee)}</b> : <span className="muted">{t('checkout.chooseRegion')}</span>
          ) : (
            <span className="muted">{t('checkout.pickup')}</span>
          )}
        </div>
        {isBts && region && <div className="summary-note">{t('checkout.feeNote')}</div>}
        <div className="summary-row total">
          <span>{t('orders.total')}</span>
          <span>{money(grand)}</span>
        </div>
      </div>

      {error && <div className="form-error">{error}</div>}
      {touched && !valid && !error && <div className="form-error">{errorHint}</div>}

      <div className="sticky-bottom">
        <button className="btn btn-primary btn-block" onClick={submit} disabled={sending}>
          {sending ? t('checkout.sending') : `${t('checkout.confirm')} · ${money(grand)}`}
        </button>
        <button className="btn btn-block" style={{ minHeight: 44, color: 'var(--muted)' }} onClick={onBack}>
          ← {t('checkout.back')}
        </button>
      </div>
    </div>
  );
}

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
import type { Delivery, Driver, Order, PaymentInfo, Post, PostsData, User } from '@/lib/types';

const uzDict = uz as Record<string, string>;
const regionKeyByName = (name?: string) => REGIONS.find((k) => uzDict[`region.${k}`] === name) || '';

/** Xarid turiga qarab yetkazish usullari (serverdagi bilan bir xil) */
type Kind = 'post' | 'yandex' | 'pickup' | 'driver';
const KINDS: Record<'dona' | 'optom', Kind[]> = { dona: ['post', 'yandex'], optom: ['post', 'pickup', 'driver'] };
const POSTS: Post[] = ['BTS', 'EMU', 'UNEX'];
const kindOf = (d?: Delivery): Kind => (d === 'YANDEX' ? 'yandex' : d === 'PICKUP' ? 'pickup' : d === 'DRIVER' ? 'driver' : 'post');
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
  // Serverda ism va familiya bitta qatorda saqlanadi: birinchi so'z — ism, qolgani — familiya
  const [savedFirst = '', ...savedRest] = (saved.customerName || '').trim().split(/\s+/);
  const savedKind = kindOf(saved.delivery);
  const [form, setForm] = useState({
    firstName: savedFirst || user?.firstName || '',
    lastName: savedRest.join(' ') || user?.lastName || '',
    phone: saved.phone || user?.phone || '+998 ',
    regionKey: saved.regionKey || regionKeyByName(saved.region || undefined),
    city: saved.btsMode === 'HOME' ? saved.city || '' : '',
    address: saved.btsMode === 'HOME' ? saved.address || '' : '',
    yandexAddress: saved.delivery === 'YANDEX' ? saved.address || '' : '',
    kind: KINDS[mode].includes(savedKind) ? savedKind : ('post' as Kind),
    post: (POSTS.find((p) => p === saved.delivery) || 'BTS') as Post,
    payment: 'CARD' as 'CARD' | 'CASH',
    btsMode: (saved.btsMode || 'BRANCH') as BtsMode,
    branchCode: saved.btsBranchCode || '',
    shopName: saved.shopName || '',
    comment: '',
  });
  const [driver, setDriver] = useState<Driver>(saved.driver || { name: '', phone: '+998 ', car: '', place: '' });
  const [data, setData] = useState<PostsData | null>(null);
  const [payInfo, setPayInfo] = useState<PaymentInfo | null>(null);
  const [bump, setBump] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    api.get<PostsData>('/posts').then(setData).catch(() => {});
    api.get<PaymentInfo>('/payment').then(setPayInfo).catch(() => {});
  }, []);

  const bumpProduct = useMemo(
    () => (config?.orderBump.enabled ? products.find((p) => p.id === config.orderBump.productId && p.inStock) : undefined),
    [config, products],
  );
  const bumpPrice = bumpProduct ? priceFor(bumpProduct, mode).lineUnit : 0;

  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const upd = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    set({ [k]: e.target.value } as Partial<typeof form>);

  const region = data && form.regionKey ? data.posts[form.post][form.regionKey] : null;
  const branches = region?.branches || [];
  const branchGroups = useMemo(() => {
    const groups = new Map<string, typeof branches>();
    for (const b of branches) groups.set(b.district || '—', [...(groups.get(b.district || '—') || []), b]);
    return [...groups.entries()];
  }, [branches]);
  const branch = branches.find((b) => b.code === form.branchCode) || null;

  const isPost = form.kind === 'post';
  const isBranch = isPost && form.btsMode === 'BRANCH';
  const isHome = isPost && form.btsMode === 'HOME';
  const isYandex = form.kind === 'yandex';
  const isDriver = form.kind === 'driver';
  const delivery: Delivery = isPost ? form.post : isYandex ? 'YANDEX' : isDriver ? 'DRIVER' : 'PICKUP';
  // Naqd — faqat do'kondan olib ketish va shofyorda
  const cashOk = isDriver || form.kind === 'pickup';
  const payment = cashOk ? form.payment : 'CARD';
  // Pochta puli jamiga kirmaydi: mijoz uni pochtaning o'ziga to'laydi
  const fee = isPost && region ? (isHome ? region.homeFee : region.branchFee) : 0;
  const cartFee = isDriver ? payInfo?.cartFee || 0 : 0;
  const itemsTotal = total + (bump ? bumpPrice : 0);
  const grand = itemsTotal + cartFee;

  const phoneOk = form.phone.replace(/\D/g, '').length >= 9;
  const driverPhoneOk = driver.phone.replace(/\D/g, '').length >= 9;
  const driverOk = !!driver.name.trim() && driverPhoneOk && !!driver.car.trim() && !!driver.place.trim();
  const postOk = !!form.regionKey && (isBranch ? !!branch : !!form.city.trim() && !!form.address.trim());
  const addressOk = isPost ? postOk : isYandex ? !!form.yandexAddress.trim() : isDriver ? driverOk : true;
  const valid = form.firstName.trim() && form.lastName.trim() && phoneOk && addressOk;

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
        items: lines.filter((l) => l.available).map((l) => ({ productId: l.productId, colorIndex: l.colorIndex, size: l.size, qty: l.qty, unit: l.unit })),
        customerName: `${form.firstName.trim()} ${form.lastName.trim()}`,
        phone: form.phone,
        region: isPost && form.regionKey ? uzDict[`region.${form.regionKey}`] : '',
        regionKey: isPost ? form.regionKey : '',
        city: isHome ? form.city : '',
        address: isHome ? form.address : isYandex ? form.yandexAddress : '',
        delivery,
        payment,
        driver: isDriver ? driver : null,
        btsMode: isPost ? form.btsMode : null,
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
    : !form.firstName.trim()
      ? t('err.NAME_REQUIRED')
      : !form.lastName.trim()
      ? t('err.LASTNAME_REQUIRED')
      : isBranch && form.regionKey && !branch
        ? t('err.BRANCH_REQUIRED')
        : isYandex
          ? t('err.YANDEX_ADDRESS_REQUIRED')
          : isDriver
            ? t('err.DRIVER_REQUIRED')
            : t('err.ADDRESS_REQUIRED');

  return (
    <div className="page">
      <h1 className="page-title">{t('checkout.title')}</h1>

      <label className="field">
        <span>{t('checkout.name')}</span>
        <input className={`input ${inv(!form.firstName.trim())}`} value={form.firstName} onChange={upd('firstName')} autoComplete="given-name" />
      </label>

      <label className="field">
        <span>{t('checkout.lastName')}</span>
        <input className={`input ${inv(!form.lastName.trim())}`} value={form.lastName} onChange={upd('lastName')} autoComplete="family-name" />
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
          {KINDS[mode].map((k) => (
            <button key={k} type="button" className={`radio-card ${form.kind === k ? 'active' : ''}`} onClick={() => set({ kind: k })}>
              <span className="r" />
              <span>
                {t(`delivery.${k}`)}
                <small>{t(`delivery.${k}Hint`)}</small>
              </span>
            </button>
          ))}
        </div>
      </div>

      {isPost && (
        <div className="field">
          <span>{t('checkout.whichPost')}</span>
          <div className="segmented" style={{ marginBottom: 10 }}>
            {POSTS.map((p) => (
              <button key={p} type="button" className={form.post === p ? 'active' : ''} onClick={() => set({ post: p, branchCode: '' })}>
                {p}
              </button>
            ))}
          </div>
          <div className="radio-cards">
            {(['BRANCH', 'HOME'] as BtsMode[]).map((m) => (
              <button key={m} type="button" className={`radio-card ${form.btsMode === m ? 'active' : ''}`} onClick={() => set({ btsMode: m })}>
                <span className="r" />
                <span>
                  {m === 'BRANCH' ? t('checkout.postBranch') : t('checkout.btsHome')}
                  <small>{m === 'BRANCH' ? t('checkout.btsBranchHint') : t('checkout.btsHomeHint')}</small>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {isPost && (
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
              <span>{t('checkout.branch', { post: form.post })}</span>
              <select
                className={`select ${inv(!branch)}`}
                value={form.branchCode}
                onChange={upd('branchCode')}
                disabled={!form.regionKey || !data}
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
                  {(data?.districts[form.regionKey] || []).map((d) => (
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

      {isYandex && (
        <label className="field">
          <span>{t('checkout.yandexAddress')}</span>
          <input className={`input ${inv(!form.yandexAddress.trim())}`} value={form.yandexAddress} onChange={upd('yandexAddress')} placeholder={t('checkout.yandexAddressPh')} />
          <small className="field-note">{t('checkout.yandexNote')}</small>
        </label>
      )}

      {isDriver && (
        <>
          {(['name', 'phone', 'car', 'place'] as (keyof Driver)[]).map((k) => (
            <label className="field" key={k}>
              <span>{t(`driver.${k}`)}</span>
              <input
                className={`input ${inv(k === 'phone' ? !driverPhoneOk : !driver[k].trim())}`}
                value={driver[k]}
                onChange={(e) => setDriver((d) => ({ ...d, [k]: e.target.value }))}
                inputMode={k === 'phone' ? 'tel' : undefined}
                placeholder={t(`driver.${k}Ph`)}
              />
            </label>
          ))}
          <p className="muted" style={{ fontSize: 14, margin: '0 0 14px' }}>{t('driver.note')}</p>
        </>
      )}

      <div className="field">
        <span>{t('checkout.payment')}</span>
        <div className="radio-cards">
          {(cashOk ? (['CASH', 'CARD'] as const) : (['CARD'] as const)).map((p) => (
            <button key={p} type="button" className={`radio-card ${payment === p ? 'active' : ''}`} onClick={() => set({ payment: p })}>
              <span className="r" />
              <span>
                {t(`payment.${p}`)}
                <small>{t(`payment.${p}Hint`)}</small>
              </span>
            </button>
          ))}
        </div>
        {!cashOk && <small className="field-note">{t('payment.cardOnly')}</small>}
      </div>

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
        {isDriver && (
          <div className="summary-row">
            <span>{t('checkout.cartFee')}</span>
            {payInfo?.cartFee == null ? <span className="muted">{t('checkout.cartFeeUnknown')}</span> : <b>{money(cartFee)}</b>}
          </div>
        )}
        {isPost && (
          <div className="summary-row">
            <span>
              {t('checkout.postFee', { post: form.post })}
              <small className="summary-note" style={{ display: 'block' }}>{t('checkout.postFeeNote')}</small>
            </span>
            <span className="muted" style={{ textAlign: 'right' }}>
              {form.post !== 'BTS' ? t('checkout.postCounts') : fee ? t('checkout.approx', { sum: money(fee) }) : t('checkout.chooseRegion')}
            </span>
          </div>
        )}
        {isYandex && (
          <div className="summary-row">
            <span>{t('checkout.yandexFee')}</span>
            <span className="muted">{t('checkout.yandexFeeText')}</span>
          </div>
        )}
        <div className="summary-row total">
          <span>{t('checkout.toShop')}</span>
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

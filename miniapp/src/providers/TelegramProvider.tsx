'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { api, ApiError } from '@/lib/api';
import { getWebApp, tg } from '@/hooks/useTelegram';
import { applyTheme } from '@/hooks/useTheme';
import { translate } from '@/hooks/useI18n';
import { useAppStore } from '@/store/appStore';
import { useCartStore } from '@/store/cartStore';
import { isMode, langFromTelegram } from '@/lib/utils';
import type { Category, Product, ShopConfig, Story, User } from '@/lib/types';
import BottomNav from '@/components/layout/BottomNav';
import DemoBadge from '@/components/layout/DemoBadge';
import Toast from '@/components/ui/Toast';
import ProductSheet from '@/components/features/ProductSheet';
import Onboarding from '@/components/features/Onboarding';

const ONB_KEY = 'shoda_onboarding_done';

/** Keshni bazadagi qiymatga moslaydi (kalit foydalanuvchiga bog'langan, bir telefonda bir nechta akkaunt bo'lishi mumkin) */
function syncOnboardingCache(telegramId: string, done: boolean) {
  const key = `${ONB_KEY}_${telegramId}`;
  try {
    localStorage.removeItem(ONB_KEY); // eski, umumiy kalit
    if (done) localStorage.setItem(key, '1');
    else localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
  tg.cloudSet(ONB_KEY, done ? '1' : '0');
}

/**
 * Ilova ishga tushganda: Telegram'ni tayyorlaydi, foydalanuvchini, katalogni va sozlamalarni yuklaydi.
 */
export default function TelegramProvider({ children }: { children: ReactNode }) {
  const ready = useAppStore((s) => s.ready);
  const error = useAppStore((s) => s.error);
  const lang = useAppStore((s) => s.lang);
  const showOnboarding = useAppStore((s) => s.showOnboarding);
  const set = useAppStore((s) => s.set);
  const [attempt, setAttempt] = useState(0);

  const load = useCallback(async () => {
    const wa = getWebApp();
    try {
      wa?.ready();
      wa?.expand();
      if (wa?.disableVerticalSwipes && wa.isVersionAtLeast('7.7')) wa.disableVerticalSwipes();
    } catch {
      /* eski versiya */
    }
    const tgUser = wa?.initDataUnsafe?.user;
    set({ lang: langFromTelegram(tgUser?.language_code), error: null });

    try {
      const [cfg, meRaw] = await Promise.all([api.get<ShopConfig>('/config'), api.get<User>('/me')]);
      let me = meRaw;

      // Rejim: bot tugmasidan (?mode=dona|optom) yoki bazadagi tanlov
      const urlMode = new URLSearchParams(window.location.search).get('mode');
      const patch: Partial<User> = {};
      if (isMode(urlMode) && urlMode !== me.mode) patch.mode = urlMode;
      if (tgUser?.photo_url && tgUser.photo_url !== me.photoUrl) patch.photoUrl = tgUser.photo_url;
      if (Object.keys(patch).length) me = await api.patch<User>('/me', patch);

      useCartStore.getState().syncMode(me.mode);
      applyTheme(me.theme);

      const [categories, products, stories] = await Promise.all([
        api.get<Category[]>('/categories'),
        api.get<Product[]>('/products'),
        api.get<Story[]>('/stories'),
      ]);

      // Onboarding: yagona haqiqat manbai — bazadagi User.onboardingDone.
      // Brauzer (localStorage) va CloudStorage faqat kesh: bazaga moslab yangilanadi, qarorga ta'sir qilmaydi.
      const onboardingDone = me.onboardingDone;
      syncOnboardingCache(String(me.telegramId), onboardingDone);

      set({
        user: me,
        lang: me.language || langFromTelegram(tgUser?.language_code),
        config: cfg,
        categories,
        products,
        stories,
        showOnboarding: !onboardingDone,
        ready: true,
      });
    } catch (e) {
      const code = e instanceof ApiError ? e.code : 'SERVER_ERROR';
      set({ error: code, ready: false });
    }
  }, [set]);

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem('shoda-theme');
    } catch {
      /* ignore */
    }
    if (saved === 'mono' || saved === 'blush') applyTheme(saved);
    load();
  }, [load, attempt]);

  // Admin Panelda o'zgarish bo'lsa, ochiq turgan ilovada ham darhol ko'rinsin:
  // har 5 soniyada yengil «versiya» so'raladi, o'zgargan bo'lsa katalog qayta yuklanadi.
  // Ilovaga qaytib kirganda va har 5 daqiqada (zaxira) — to'liq yangilanadi.
  useEffect(() => {
    if (!ready) return undefined;
    const refresh = () => useAppStore.getState().refreshCatalog();
    let version: number | null = null;
    const check = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const { v } = await api.get<{ v: number }>('/catalog/version');
        if (version !== null && v !== version) await refresh();
        version = v;
      } catch {
        /* tarmoq bo'lmasa, keyingi safar */
      }
    };
    check();
    const onVisible = () => document.visibilityState === 'visible' && refresh();
    document.addEventListener('visibilitychange', onVisible);
    const poll = setInterval(check, 5_000);
    const full = setInterval(refresh, 300_000);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      clearInterval(poll);
      clearInterval(full);
    };
  }, [ready]);

  if (error) {
    const unauthorized = error === 'UNAUTHORIZED';
    return (
      <div className="center-screen">
        <div>
          <img src="/images/logo.jpg" alt="Shoda Shop" className="topbar-logo" style={{ width: 96, height: 96, margin: '0 auto 16px' }} />
          <p>{translate(lang, unauthorized ? 'common.openInTelegram' : 'common.error')}</p>
          {!unauthorized && (
            <button className="btn btn-primary" onClick={() => setAttempt((a) => a + 1)}>
              {translate(lang, 'common.retry')}
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="center-screen">
        <img src="/images/logo.jpg" alt="Shoda Shop" className="topbar-logo" style={{ width: 110, height: 110 }} />
      </div>
    );
  }

  return (
    <>
      <div className="app">{children}</div>
      <BottomNav />
      <DemoBadge />
      <ProductSheet />
      <Toast />
      {showOnboarding && <Onboarding onDone={(telegramId) => syncOnboardingCache(telegramId, true)} />}
    </>
  );
}

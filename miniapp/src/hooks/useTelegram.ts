'use client';

/* Telegram Mini App (WebApp) bilan ishlash uchun yordamchilar */

export interface TgUser {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  photo_url?: string;
}

interface TgButton {
  show(): void;
  hide(): void;
  onClick(cb: () => void): void;
  offClick(cb: () => void): void;
}

export interface WebApp {
  initData: string;
  initDataUnsafe: { user?: TgUser; start_param?: string };
  version: string;
  platform: string;
  ready(): void;
  expand(): void;
  close(): void;
  isVersionAtLeast(v: string): boolean;
  setHeaderColor?(c: string): void;
  setBackgroundColor?(c: string): void;
  setBottomBarColor?(c: string): void;
  disableVerticalSwipes?(): void;
  openLink(url: string, opts?: { try_instant_view?: boolean }): void;
  openTelegramLink(url: string): void;
  showConfirm?(msg: string, cb: (ok: boolean) => void): void;
  showAlert?(msg: string, cb?: () => void): void;
  requestContact?(cb: (ok: boolean, res?: { responseUnsafe?: { contact?: { phone_number?: string } } }) => void): void;
  BackButton?: TgButton;
  HapticFeedback?: {
    impactOccurred(style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft'): void;
    notificationOccurred(type: 'error' | 'success' | 'warning'): void;
    selectionChanged(): void;
  };
  CloudStorage?: {
    setItem(key: string, value: string, cb?: (err: unknown, ok?: boolean) => void): void;
    getItem(key: string, cb: (err: unknown, value?: string) => void): void;
  };
}

declare global {
  interface Window {
    Telegram?: { WebApp?: WebApp };
  }
}

export function getWebApp(): WebApp | null {
  if (typeof window === 'undefined') return null;
  const wa = window.Telegram?.WebApp;
  return wa && wa.initData !== undefined ? wa : null;
}

const atLeast = (v: string) => {
  const wa = getWebApp();
  try {
    return !!wa && wa.isVersionAtLeast(v);
  } catch {
    return false;
  }
};

export const tg = {
  haptic(kind: 'light' | 'success' | 'error' | 'select' = 'light') {
    const h = getWebApp()?.HapticFeedback;
    if (!h || !atLeast('6.1')) return;
    if (kind === 'success' || kind === 'error') h.notificationOccurred(kind);
    else if (kind === 'select') h.selectionChanged();
    else h.impactOccurred('light');
  },
  openLink(url: string) {
    if (!url) return;
    const wa = getWebApp();
    if (wa?.initData) wa.openLink(url);
    else window.open(url, '_blank');
  },
  openTelegramLink(url: string) {
    if (!url) return;
    const wa = getWebApp();
    if (wa?.initData && /^https:\/\/t\.me\//.test(url)) wa.openTelegramLink(url);
    else window.open(url, '_blank');
  },
  confirm(message: string): Promise<boolean> {
    const wa = getWebApp();
    if (wa?.initData && wa.showConfirm && atLeast('6.2')) {
      return new Promise((resolve) => wa.showConfirm!(message, (ok) => resolve(!!ok)));
    }
    return Promise.resolve(window.confirm(message));
  },
  /** Telefon raqamni so'raydi. Raqam bot orqali ham saqlanadi. */
  requestContact(): Promise<{ ok: boolean; phone?: string }> {
    const wa = getWebApp();
    if (!wa?.initData || !wa.requestContact || !atLeast('6.9')) return Promise.resolve({ ok: false });
    return new Promise((resolve) =>
      wa.requestContact!((ok, res) => resolve({ ok: !!ok, phone: res?.responseUnsafe?.contact?.phone_number })),
    );
  },
  cloudGet(key: string): Promise<string | null> {
    const cs = getWebApp()?.CloudStorage;
    if (!cs || !atLeast('6.9')) return Promise.resolve(null);
    return new Promise((resolve) => {
      const timer = setTimeout(() => resolve(null), 1500);
      cs.getItem(key, (err, v) => {
        clearTimeout(timer);
        resolve(err ? null : v || null);
      });
    });
  },
  cloudSet(key: string, value: string) {
    const cs = getWebApp()?.CloudStorage;
    if (cs && atLeast('6.9')) cs.setItem(key, value);
  },
  setColors(bg: string) {
    const wa = getWebApp();
    if (!wa || !atLeast('6.1')) return;
    try {
      wa.setHeaderColor?.(bg);
      wa.setBackgroundColor?.(bg);
      if (atLeast('7.10')) wa.setBottomBarColor?.(bg);
    } catch {
      /* eski versiya */
    }
  },
  backButton(handler: (() => void) | null) {
    const bb = getWebApp()?.BackButton;
    if (!bb || !atLeast('6.1')) return () => {};
    if (!handler) {
      bb.hide();
      return () => {};
    }
    bb.onClick(handler);
    bb.show();
    return () => {
      bb.offClick(handler);
      bb.hide();
    };
  },
};

export function useTelegram() {
  const wa = getWebApp();
  return { webApp: wa, tgUser: wa?.initDataUnsafe?.user ?? null, isTelegram: !!wa?.initData, tg };
}

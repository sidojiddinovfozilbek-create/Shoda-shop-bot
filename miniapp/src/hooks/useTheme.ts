'use client';

import { useAppStore } from '@/store/appStore';
import { api } from '@/lib/api';
import { tg } from '@/hooks/useTelegram';
import { THEMES } from '@/lib/utils';
import type { Theme, User } from '@/lib/types';

/** Mavzuni sahifani qayta yuklamasdan qo'llaydi */
export function applyTheme(theme: Theme) {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem('shoda-theme', theme);
  } catch {
    /* ignore */
  }
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  if (bg) tg.setColors(bg);
}

export function useTheme() {
  const user = useAppStore((s) => s.user);
  const setUser = useAppStore((s) => s.setUser);
  const theme: Theme = user?.theme || 'mono';

  const setTheme = async (next: Theme) => {
    applyTheme(next);
    tg.haptic('select');
    if (user) setUser({ ...user, theme: next });
    try {
      const u = await api.patch<User>('/me', { theme: next });
      setUser(u);
    } catch {
      /* tanlov baribir qo'llangan */
    }
  };

  const toggle = () => {
    const i = THEMES.findIndex((x) => x.code === theme);
    setTheme(THEMES[(i + 1) % THEMES.length].code);
  };

  return { theme, setTheme, toggle };
}

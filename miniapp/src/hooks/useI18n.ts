'use client';

import uz from '@/locales/uz.json';
import ru from '@/locales/ru.json';
import en from '@/locales/en.json';
import { useAppStore } from '@/store/appStore';
import { formatNumber } from '@/lib/utils';
import type { Lang } from '@/lib/types';

const dict: Record<Lang, Record<string, string>> = { uz, ru, en };

export function translate(lang: Lang, key: string, vars?: Record<string, string | number>) {
  const s = dict[lang]?.[key] ?? dict.uz[key] ?? key;
  return vars ? s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? '')) : s;
}

export function useI18n() {
  const lang = useAppStore((s) => s.lang);
  const t = (key: string, vars?: Record<string, string | number>) => translate(lang, key, vars);
  const money = (n: number) => `${formatNumber(n)} ${dict[lang].currency}`;
  return { t, lang, money };
}

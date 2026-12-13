'use client';

import { useAppStore } from '@/store/appStore';

export default function Toast() {
  const toast = useAppStore((s) => s.toast);
  if (!toast) return null;
  return <div className="toast">{toast}</div>;
}

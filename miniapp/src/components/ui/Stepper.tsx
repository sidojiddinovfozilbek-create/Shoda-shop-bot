'use client';

import { tg } from '@/hooks/useTelegram';

export default function Stepper({ value, onChange, min = 1, small }: { value: number; onChange: (v: number) => void; min?: number; small?: boolean }) {
  const change = (v: number) => {
    tg.haptic('select');
    onChange(Math.max(min, Math.min(999, v)));
  };
  return (
    <div className={`stepper ${small ? 'sm' : ''}`}>
      <button type="button" onClick={() => change(value - 1)} aria-label="-">−</button>
      <span>{value}</span>
      <button type="button" onClick={() => change(value + 1)} aria-label="+">+</button>
    </div>
  );
}

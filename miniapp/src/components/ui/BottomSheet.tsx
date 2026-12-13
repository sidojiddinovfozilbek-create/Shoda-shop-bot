'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { tg } from '@/hooks/useTelegram';

/** Pastdan chiqadigan oyna. Tutqichdan pastga tortilsa yopiladi. */
export default function BottomSheet({ open, onClose, children, footer }: { open: boolean; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const [visible, setVisible] = useState(open);
  const [shown, setShown] = useState(false);
  const [drag, setDrag] = useState(0);
  const startY = useRef<number | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setVisible(true);
      const r = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
      document.body.style.overflow = 'hidden';
      return () => cancelAnimationFrame(r);
    }
    setShown(false);
    document.body.style.overflow = '';
    const tmr = setTimeout(() => setVisible(false), 300);
    return () => clearTimeout(tmr);
  }, [open]);

  useEffect(() => (open ? tg.backButton(onClose) : undefined), [open, onClose]);

  if (!visible) return null;

  const onStart = (y: number) => {
    startY.current = y;
  };
  const onMove = (y: number) => {
    if (startY.current == null) return;
    const dy = y - startY.current;
    setDrag(dy > 8 ? dy - 8 : 0);
  };
  const onEnd = () => {
    if (drag > 110) onClose();
    setDrag(0);
    startY.current = null;
  };

  // Kontent tepada bo'lsa, butun oynani pastga tortib yopish mumkin
  const bodyTouchStart = (e: React.TouchEvent) => {
    if ((bodyRef.current?.scrollTop || 0) <= 0) onStart(e.touches[0].clientY);
  };

  return (
    <>
      <div className={`sheet-backdrop ${shown ? 'open' : ''}`} onClick={onClose} />
      <div
        className={`sheet ${shown ? 'open' : ''} ${drag ? 'dragging' : ''}`}
        style={drag ? { transform: `translateY(${drag}px)` } : undefined}
        role="dialog"
        aria-modal="true"
      >
        <div
          className="sheet-handle"
          onTouchStart={(e) => onStart(e.touches[0].clientY)}
          onTouchMove={(e) => onMove(e.touches[0].clientY)}
          onTouchEnd={onEnd}
          onClick={onClose}
        >
          <span />
        </div>
        <button className="icon-btn sheet-close" onClick={onClose} aria-label="close">✕</button>
        <div
          className="sheet-body"
          ref={bodyRef}
          onTouchStart={bodyTouchStart}
          onTouchMove={(e) => {
            if (startY.current != null && (bodyRef.current?.scrollTop || 0) <= 0) onMove(e.touches[0].clientY);
          }}
          onTouchEnd={onEnd}
        >
          {children}
        </div>
        {footer && <div className="sheet-footer">{footer}</div>}
      </div>
    </>
  );
}

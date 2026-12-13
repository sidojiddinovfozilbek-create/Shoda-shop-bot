import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';

/**
 * O'zbekcha matn o'zgarganda ruscha/inglizchani avtomatik to'ldiradi.
 * value: { uz, ru, en }, onPatch({ ru?, en? }). Qo'lda tuzatilgan tarjimaga tegmaydi.
 */
export function useAutoTranslate(value, onPatch) {
  const [busy, setBusy] = useState(false);
  const latest = useRef(value);
  const lastAuto = useRef({ ru: null, en: null });
  latest.current = value;

  useEffect(() => {
    const uz = (value.uz || '').trim();
    if (!uz) return undefined;
    const want = (lang) => !latest.current[lang] || latest.current[lang] === lastAuto.current[lang];
    if (!want('ru') && !want('en')) return undefined;
    const timer = setTimeout(async () => {
      setBusy(true);
      try {
        const r = await api.post('/translate', { texts: [uz] });
        if ((latest.current.uz || '').trim() !== uz) return;
        const patch = {};
        if (want('ru') && r.ru[0]) { patch.ru = r.ru[0]; lastAuto.current.ru = r.ru[0]; }
        if (want('en') && r.en[0]) { patch.en = r.en[0]; lastAuto.current.en = r.en[0]; }
        if (Object.keys(patch).length) onPatch(patch);
      } catch {
        /* tarjima bo'lmasa, saqlashda server yana urinadi */
      } finally {
        setBusy(false);
      }
    }, 700);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value.uz]);

  return busy;
}

/**
 * Uch tilli maydon: faqat o'zbekchasini yozasiz, ruscha va inglizcha avtomatik to'ladi.
 * Avtomatik tarjimani qo'lda tuzatsangiz, u boshqa ustiga yozilmaydi.
 *
 * value: { uz, ru, en }   onChange: (patch) => void  (masalan { ru: '...' })
 */
export default function TriField({ label, value, onChange, multiline = false, compact = false, placeholder = '' }) {
  const busy = useAutoTranslate(value, onChange);

  const Input = multiline ? 'textarea' : 'input';
  const extra = multiline ? { rows: 3 } : {};

  if (compact) {
    return (
      <div className="tri compact">
        <Input {...extra} placeholder={placeholder || "O'zbekcha"} value={value.uz || ''} onChange={(e) => onChange({ uz: e.target.value })} />
        <Input {...extra} className="auto" placeholder="Ruscha (avtomatik)" value={value.ru || ''} onChange={(e) => onChange({ ru: e.target.value })} />
        <Input {...extra} className="auto" placeholder="Inglizcha (avtomatik)" value={value.en || ''} onChange={(e) => onChange({ en: e.target.value })} />
      </div>
    );
  }

  return (
    <div className="tri">
      <label>
        <span>
          {label} <span className="muted">(o'zbekcha)</span>
          {busy && <span className="tri-busy"> · tarjima qilinmoqda…</span>}
        </span>
        <Input {...extra} placeholder={placeholder} value={value.uz || ''} onChange={(e) => onChange({ uz: e.target.value })} />
      </label>
      <div className="tri-auto">
        <label>
          Ruscha (avtomatik)
          <Input {...extra} className="auto" value={value.ru || ''} onChange={(e) => onChange({ ru: e.target.value })} />
        </label>
        <label>
          Inglizcha (avtomatik)
          <Input {...extra} className="auto" value={value.en || ''} onChange={(e) => onChange({ en: e.target.value })} />
        </label>
      </div>
    </div>
  );
}

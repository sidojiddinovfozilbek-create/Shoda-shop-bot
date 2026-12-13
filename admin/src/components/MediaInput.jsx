import { useRef, useState } from 'react';
import { api, errorText } from '../api.js';

const isVideo = (src) => /\.(mp4|mov|webm)$/i.test(src || '');

/**
 * Rasm/video yuklash. multiple=true bo'lsa ro'yxat, aks holda bitta fayl.
 * Rasmni bosish hech narsani o'chirmaydi: faqat «Asosiy qilish» va «O'chirish» tugmalarini ko'rsatadi.
 */
export default function MediaInput({ value, onChange, multiple = false, accept = 'image/*', label = 'Yuklash' }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [selected, setSelected] = useState(null);
  const list = multiple ? value || [] : value ? [value] : [];

  const pick = async (e) => {
    const files = e.target.files;
    if (!files?.length) return;
    setBusy(true);
    setErr('');
    try {
      const res = await api.upload(files);
      onChange(multiple ? [...list, ...res.files] : res.files[0]);
    } catch (ex) {
      setErr(errorText(ex));
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const remove = (i) => {
    if (!confirm(isVideo(list[i]) ? "Videoni o'chirasizmi?" : "Rasmni o'chirasizmi?")) return;
    setSelected(null);
    onChange(multiple ? list.filter((_, j) => j !== i) : null);
  };

  const makeMain = (i) => {
    const next = [...list];
    const [item] = next.splice(i, 1);
    next.unshift(item);
    setSelected(null);
    onChange(next);
  };

  return (
    <div className="media">
      <div className="media-list">
        {list.map((src, i) => (
          <div
            className={`media-item ${selected === i ? 'selected' : ''}`}
            key={src + i}
            role="button"
            tabIndex={0}
            onClick={() => setSelected(selected === i ? null : i)}
          >
            {isVideo(src) ? <video src={src} muted /> : <img src={src} alt="" />}
            {multiple && i === 0 && <span className="media-main">asosiy</span>}
            {selected === i && (
              <div className="media-menu" onClick={(e) => e.stopPropagation()}>
                {multiple && i > 0 && (
                  <button type="button" className="media-menu-main" onClick={() => makeMain(i)}>
                    Asosiy qilish
                  </button>
                )}
                <button type="button" className="media-menu-del" onClick={() => remove(i)}>
                  O'chirish
                </button>
              </div>
            )}
          </div>
        ))}
        <button type="button" className="media-add" onClick={() => ref.current?.click()} disabled={busy}>
          {busy ? '...' : `+ ${label}`}
        </button>
      </div>
      <input ref={ref} type="file" hidden multiple={multiple} accept={accept} onChange={pick} />
      {err && <div className="error">{err}</div>}
    </div>
  );
}

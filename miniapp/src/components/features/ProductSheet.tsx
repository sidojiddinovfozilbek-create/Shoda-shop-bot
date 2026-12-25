'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import BottomSheet from '@/components/ui/BottomSheet';
import Price from '@/components/ui/Price';
import Stepper from '@/components/ui/Stepper';
import { useI18n } from '@/hooks/useI18n';
import { tg } from '@/hooks/useTelegram';
import { useAppStore } from '@/store/appStore';
import { useCartStore } from '@/store/cartStore';
import { imagesFor, loc, priceFor } from '@/lib/utils';

/** Mahsulot oynasi (Bottom Sheet): galereya, rang, o'lcham, miqdor, tarkib */
export default function ProductSheet() {
  const id = useAppStore((s) => s.sheetProductId);
  const products = useAppStore((s) => s.products);
  const config = useAppStore((s) => s.config);
  const close = useAppStore((s) => s.closeProduct);
  const showToast = useAppStore((s) => s.showToast);
  const mode = useCartStore((s) => s.mode);
  const add = useCartStore((s) => s.add);
  const { t, lang, money } = useI18n();

  // Yopilish animatsiyasi vaqtida oxirgi mahsulot ko'rinib tursin
  const [lastId, setLastId] = useState<number | null>(id);
  useEffect(() => {
    if (id != null) setLastId(id);
  }, [id]);
  const p = useMemo(() => products.find((x) => x.id === (id ?? lastId)) || null, [products, id, lastId]);

  const [colorIndex, setColorIndex] = useState<number | null>(null);
  const [size, setSize] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [byPiece, setByPiece] = useState(false);
  const [slide, setSlide] = useState(0);
  const [sizeError, setSizeError] = useState(false);
  const galleryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (id == null || !p) return;
    setColorIndex(p.colors.length ? 0 : null);
    setSize(p.sizes.length === 1 ? p.sizes[0] : null);
    setQty(1);
    setByPiece(false);
    setSlide(0);
    setSizeError(false);
    galleryRef.current?.scrollTo({ left: 0 });
    // Faqat boshqa mahsulot ochilganda: katalog yangilansa, mijozning tanlovi o'zgarib qolmasin
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, p?.id]);

  if (!p) return null;
  const packPr = priceFor(p, mode);
  // Optomda pachka yoki donalab; pachkasi 1 dona bo'lsa, tanlovning ma'nosi yo'q
  const canChoose = mode === 'optom' && packPr.pack > 1;
  const unit = mode !== 'optom' ? undefined : byPiece || !canChoose ? 'piece' : 'pack';
  const pr = priceFor(p, mode, unit);
  const images = imagesFor(p, colorIndex);
  const media = [...images.map((src) => ({ type: 'img' as const, src })), ...(p.video ? [{ type: 'video' as const, src: p.video }] : [])];
  const total = pr.lineUnit * qty;
  const color = colorIndex != null ? p.colors[colorIndex] : null;

  const pickColor = (i: number) => {
    tg.haptic('select');
    setColorIndex(i);
    setSlide(0);
    galleryRef.current?.scrollTo({ left: 0, behavior: 'smooth' });
  };

  const onAdd = () => {
    if (p.sizes.length && !size) {
      setSizeError(true);
      tg.haptic('error');
      return;
    }
    add({ productId: p.id, colorIndex, size, qty, unit, name: { uz: p.nameUz, ru: p.nameRu, en: p.nameEn }, image: images[0] || null });
    tg.haptic('success');
    showToast(t('product.added'));
    close();
  };

  const footer = (
    <button className="btn btn-primary btn-block" disabled={!p.inStock} onClick={onAdd}>
      {p.inStock ? t('product.addToCart', { price: money(total) }) : t('product.outOfStock')}
    </button>
  );

  return (
    <BottomSheet open={id != null} onClose={close} footer={footer}>
      <div
        className="gallery"
        ref={galleryRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          setSlide(Math.round(el.scrollLeft / Math.max(1, el.clientWidth + 8)));
        }}
      >
        {media.map((m, i) =>
          m.type === 'img' ? (
            <div key={m.src + i}>
              <img src={m.src} alt="" loading={i > 1 ? 'lazy' : undefined} />
            </div>
          ) : (
            <div key={m.src}>
              <video src={m.src} controls playsInline preload="metadata" poster={images[0]} />
            </div>
          ),
        )}
      </div>
      {media.length > 1 && (
        <div className="gallery-dots">
          {media.map((_, i) => (
            <span key={i} className={i === slide ? 'active' : ''} />
          ))}
        </div>
      )}

      <h2 className="p-title">{loc(p, 'name', lang)}</h2>
      <div className="p-price">
        <Price value={pr.unit} old={pr.old} suffix={mode === 'optom' ? t('product.perPiece') : undefined} />
      </div>
      {canChoose && <div className="card-pack" style={{ marginTop: 4 }}>{t('product.packInfo', { n: packPr.pack, price: money(packPr.packPrice) })}</div>}

      {p.colors.length > 0 && (
        <>
          <div className="opt-label">
            <span>
              {t('product.color')}: <b>{color ? loc(color, 'name', lang) : ''}</b>
            </span>
          </div>
          <div className="swatches">
            {p.colors.map((c, i) => (
              <button
                key={i}
                className={`swatch ${i === colorIndex ? 'active' : ''}`}
                style={{ background: c.hex }}
                onClick={() => pickColor(i)}
                aria-label={loc(c, 'name', lang)}
              />
            ))}
          </div>
        </>
      )}

      {p.sizes.length > 0 && (
        <>
          <div className="opt-label">
            <span style={sizeError ? { color: 'var(--accent)' } : undefined}>{sizeError ? t('product.chooseSize') : t('product.size')}</span>
          </div>
          <div className="sizes">
            {p.sizes.map((s) => (
              <button
                key={s}
                className={`size ${s === size ? 'active' : ''} ${sizeError ? 'error' : ''}`}
                onClick={() => {
                  tg.haptic('select');
                  setSize(s);
                  setSizeError(false);
                }}
              >
                {s}
              </button>
            ))}
          </div>
        </>
      )}

      {canChoose && (
        <>
          <div className="opt-label">
            <span>{t('product.howToBuy')}</span>
          </div>
          <div className="unit-opts">
            {[false, true].map((piece) => (
              <button
                key={String(piece)}
                type="button"
                className={byPiece === piece ? 'active' : ''}
                aria-pressed={byPiece === piece}
                onClick={() => {
                  if (byPiece === piece) return;
                  tg.haptic('select');
                  setByPiece(piece);
                  setQty(1);
                }}
              >
                {t(piece ? 'product.byPiece' : 'product.byPack')}
                <small>{piece ? t('product.byPieceHint') : t('product.byPackHint', { n: packPr.pack })}</small>
              </button>
            ))}
          </div>
        </>
      )}

      <div className="opt-label">
        <span>{unit === 'pack' ? t('product.qtyPacks') : t('product.qtyPieces')}</span>
        {unit === 'pack' && <b>{t('cart.pieces', { n: qty * pr.pack })}</b>}
      </div>
      <Stepper value={qty} onChange={setQty} />

      {loc(p, 'desc', lang) && <p className="p-desc">{loc(p, 'desc', lang)}</p>}

      {(loc(p, 'country', lang) || loc(p, 'quality', lang)) && (
        <div className="p-facts">
          {loc(p, 'country', lang) && (
            <div className="p-fact">
              <span>{t('product.country')}</span>
              <b>{loc(p, 'country', lang)}</b>
            </div>
          )}
          {loc(p, 'quality', lang) && (
            <div className="p-fact">
              <span>{t('product.quality')}</span>
              <b>{loc(p, 'quality', lang)}</b>
            </div>
          )}
        </div>
      )}

      {p.composition.length > 0 && (
        <>
          <div className="opt-label">
            <span>{t('product.composition')}</span>
          </div>
          <ul className="bullets">
            {p.composition.map((c, i) => (
              <li key={i}>{c[lang] || c.uz}</li>
            ))}
          </ul>
        </>
      )}

      <div className="trust">
        <div className="trust-item">
          <span>{t('product.trustDelivery')}</span>
        </div>
      </div>
    </BottomSheet>
  );
}

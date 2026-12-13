'use client';

import { useI18n } from '@/hooks/useI18n';
import { tg } from '@/hooks/useTelegram';
import { useAppStore } from '@/store/appStore';
import { useCartStore } from '@/store/cartStore';
import { loc, priceFor, variantCount } from '@/lib/utils';
import Price from '@/components/ui/Price';
import type { Product } from '@/lib/types';

export default function ProductCard({ product: p }: { product: Product }) {
  const { t, lang, money } = useI18n();
  const mode = useCartStore((s) => s.mode);
  const add = useCartStore((s) => s.add);
  const openProduct = useAppStore((s) => s.openProduct);
  const showToast = useAppStore((s) => s.showToast);
  const pr = priceFor(p, mode);
  const img = p.images[0] || p.colors[0]?.images[0];

  const quickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!p.inStock) return;
    // Bitta variant: to'g'ridan-to'g'ri savatga; bir nechta: mahsulot oynasi
    if (variantCount(p) > 1) {
      openProduct(p.id);
      return;
    }
    add({ productId: p.id, colorIndex: p.colors.length ? 0 : null, size: p.sizes[0] ?? null, qty: 1, name: { uz: p.nameUz, ru: p.nameRu, en: p.nameEn }, image: img || null });
    tg.haptic('success');
    showToast(t('product.added'));
  };

  return (
    <div className={`card ${p.inStock ? '' : 'out'}`} onClick={() => openProduct(p.id)} role="button" tabIndex={0}>
      <div className="card-img">
        {img ? <img src={img} alt={loc(p, 'name', lang)} loading="lazy" /> : null}
        {!p.inStock ? (
          <span className="tag">{t('product.outOfStock')}</span>
        ) : p.seasonTag ? (
          <span className="tag">{t(`season.${p.seasonTag}`) === `season.${p.seasonTag}` ? p.seasonTag : t(`season.${p.seasonTag}`)}</span>
        ) : null}
        {p.inStock && (
          <button className="card-add" onClick={quickAdd} aria-label="add">
            +
          </button>
        )}
      </div>
      <div className="card-body">
        <div className="card-name">{loc(p, 'name', lang)}</div>
        <Price value={pr.unit} old={pr.old} suffix={mode === 'optom' ? t('product.perPiece') : undefined} />
        {mode === 'optom' && <div className="card-pack">{t('product.packInfo', { n: pr.pack, price: money(pr.packPrice) })}</div>}
        {p.colors.length > 1 && (
          <div className="card-dots">
            {p.colors.slice(0, 6).map((c, i) => (
              <span key={i} className="dot" style={{ background: c.hex }} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

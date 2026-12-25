'use client';

import { useI18n } from '@/hooks/useI18n';
import { tg } from '@/hooks/useTelegram';
import { useAppStore } from '@/store/appStore';
import { useCartStore } from '@/store/cartStore';
import { useFavorites } from '@/store/favoritesStore';
import { loc, priceFor, variantCount } from '@/lib/utils';
import Price from '@/components/ui/Price';
import type { Product } from '@/lib/types';

/** Shu sondan kam qolsa — «Oxirgi N ta qoldi» */
const LOW_STOCK = 5;

const HeartIcon = ({ filled }: { filled: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round">
    <path d="M12 20.5s-7.5-4.6-9.4-9.3C1.4 8.1 3.4 4.5 7 4.5c2 0 3.4 1.1 5 3 1.6-1.9 3-3 5-3 3.6 0 5.6 3.6 4.4 6.7-1.9 4.7-9.4 9.3-9.4 9.3z" />
  </svg>
);

export default function ProductCard({ product: p }: { product: Product }) {
  const { t, lang, money } = useI18n();
  const mode = useCartStore((s) => s.mode);
  const add = useCartStore((s) => s.add);
  const openProduct = useAppStore((s) => s.openProduct);
  const showToast = useAppStore((s) => s.showToast);
  const fav = useFavorites((s) => s.ids.includes(p.id));
  const toggleFav = useFavorites((s) => s.toggle);
  const pr = priceFor(p, mode);
  const img = p.images[0] || p.colors[0]?.images[0];
  const season = p.seasonTag ? (t(`season.${p.seasonTag}`) === `season.${p.seasonTag}` ? p.seasonTag : t(`season.${p.seasonTag}`)) : null;
  const lowStock = p.inStock && p.stock != null && p.stock > 0 && p.stock < LOW_STOCK ? p.stock : null;

  const quickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!p.inStock) return;
    // Bitta variant: to'g'ridan-to'g'ri savatga; bir nechta (yoki optomda pachka/donalab tanlovi): mahsulot oynasi
    if (variantCount(p) > 1 || pr.pack > 1) {
      openProduct(p.id);
      return;
    }
    add({ productId: p.id, colorIndex: p.colors.length ? 0 : null, size: p.sizes[0] ?? null, qty: 1, unit: mode === 'optom' ? 'piece' : undefined, name: { uz: p.nameUz, ru: p.nameRu, en: p.nameEn }, image: img || null });
    tg.haptic('success');
    showToast(t('product.added'));
  };

  const onFav = (e: React.MouseEvent) => {
    e.stopPropagation();
    tg.haptic('select');
    toggleFav(p.id);
  };

  return (
    <div className={`card ${p.inStock ? '' : 'out'}`} onClick={() => openProduct(p.id)} role="button" tabIndex={0}>
      <div className="card-img">
        {img ? <img src={img} alt={loc(p, 'name', lang)} loading="lazy" /> : null}
        {!p.inStock ? (
          <span className="tag">{t('product.outOfStock')}</span>
        ) : pr.percent > 0 ? (
          <span className="card-discount">−{pr.percent}%</span>
        ) : null}
        <button className={`card-fav ${fav ? 'on' : ''}`} onClick={onFav} aria-label={t('product.favorite')} aria-pressed={fav}>
          <HeartIcon filled={fav} />
        </button>
        {lowStock != null && <span className="card-low">{t('product.lastLeft', { n: lowStock })}</span>}
      </div>
      <div className="card-body">
        <div className="card-name">{loc(p, 'name', lang)}</div>
        {season && <div className="card-season">{season}</div>}
        {mode === 'optom' && <div className="card-pack">{t('product.packInfo', { n: pr.pack, price: money(pr.packPrice) })}</div>}
        {p.colors.length > 1 && (
          <div className="card-dots">
            {p.colors.slice(0, 6).map((c, i) => (
              <span key={i} className="dot" style={{ background: c.hex }} />
            ))}
          </div>
        )}
        <div className="card-bottom">
          <Price value={pr.unit} old={pr.old} suffix={mode === 'optom' ? t('product.perPiece') : undefined} />
          {p.inStock && (
            <button className="card-add" onClick={quickAdd} aria-label="add">
              +
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

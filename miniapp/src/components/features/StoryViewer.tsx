'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/hooks/useI18n';
import { tg } from '@/hooks/useTelegram';
import { loc } from '@/lib/utils';
import { useAppStore } from '@/store/appStore';
import type { Story } from '@/lib/types';

const IMAGE_DURATION = 5000;

const svg = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
const SoundOnIcon = () => (
  <svg {...svg} aria-hidden>
    <path d="M11 5 6 9H3v6h3l5 4V5z" />
    <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
  </svg>
);
const SoundOffIcon = () => (
  <svg {...svg} aria-hidden>
    <path d="M11 5 6 9H3v6h3l5 4V5z" />
    <path d="m22 9-6 6M16 9l6 6" />
  </svg>
);
export const isVideo = (src: string) => /\.(mp4|mov|webm)(\?|$)/i.test(src);

/** Hikoya ichidagi videolar/rasmlar ro'yxati (eski yozuvlar uchun — bitta video yoki muqova) */
export function storyMedia(s: Story): string[] {
  if (s.media?.length) return s.media;
  if (s.video) return [s.video];
  return s.cover ? [s.cover] : [];
}

/**
 * To'liq ekranli hikoya (Telegram'dagidek).
 * Har bir hikoya alohida: tepadagi chiziqlar — faqat shu hikoyaning videolari/rasmlari.
 * Hikoya tugasa, keyingi hikoyaga o'tadi. Chap/o'ng bosish — oldingi/keyingi, pastga tortish — yopish.
 */
export default function StoryViewer({ stories, start, onClose, onSeen }: { stories: Story[]; start: number; onClose: () => void; onSeen: (id: number) => void }) {
  const [storyIndex, setStoryIndex] = useState(start);
  const [itemIndex, setItemIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [muted, setMuted] = useState(false);
  const [dragY, setDragY] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const touch = useRef<{ y: number; x: number } | null>(null);
  const router = useRouter();
  const { t, lang } = useI18n();
  const products = useAppStore((s) => s.products);
  const openProduct = useAppStore((s) => s.openProduct);

  const story = stories[storyIndex];
  const items = story ? storyMedia(story) : [];
  const src = items[itemIndex] || null;
  const video = !!src && isVideo(src);

  const next = useCallback(() => {
    setProgress(0);
    if (itemIndex + 1 < items.length) {
      setItemIndex(itemIndex + 1);
      return;
    }
    if (storyIndex + 1 < stories.length) {
      setStoryIndex(storyIndex + 1);
      setItemIndex(0);
      return;
    }
    onClose();
  }, [itemIndex, items.length, storyIndex, stories.length, onClose]);

  const prev = () => {
    setProgress(0);
    if (itemIndex > 0) {
      setItemIndex(itemIndex - 1);
      return;
    }
    if (storyIndex > 0) {
      setStoryIndex(storyIndex - 1);
      setItemIndex(0);
      return;
    }
    // Birinchi hikoyaning boshida — shu videoni qaytadan boshlaymiz
    if (videoRef.current) videoRef.current.currentTime = 0;
  };

  useEffect(() => {
    if (story) onSeen(story.id);
  }, [story, onSeen]);

  useEffect(() => tg.backButton(onClose), [onClose]);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  // Rasm yoki bo'sh hikoya — 5 soniyalik taymer
  useEffect(() => {
    if (!story || video) return undefined;
    const started = Date.now();
    const timer = setInterval(() => {
      const p = (Date.now() - started) / IMAGE_DURATION;
      if (p >= 1) {
        clearInterval(timer);
        next();
      } else setProgress(p);
    }, 50);
    return () => clearInterval(timer);
  }, [story, video, src, next]);

  // Video avtomatik boshlansin (ovoz bilan, bo'lmasa ovozsiz)
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !video) return;
    v.currentTime = 0;
    v.muted = muted;
    v.play().catch(() => {
      v.muted = true;
      setMuted(true);
      v.play().catch(() => {});
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  if (!story) return null;

  const onTouchStart = (e: React.TouchEvent) => {
    touch.current = { y: e.touches[0].clientY, x: e.touches[0].clientX };
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (!touch.current) return;
    const dy = e.touches[0].clientY - touch.current.y;
    if (dy > 0) setDragY(dy);
  };
  const onTouchEnd = () => {
    if (dragY > 120) onClose();
    setDragY(0);
    touch.current = null;
  };

  // Hikoyaga mahsulot biriktirilgan bo'lsa (Admin Panel), tugma o'sha mahsulotni ochadi
  const linked = story.productId ? products.find((p) => p.id === story.productId) : undefined;

  const goCatalog = () => {
    onClose();
    if (linked) openProduct(linked.id);
    else router.push('/katalog');
  };

  const bars = Math.max(1, items.length);

  return (
    <div
      className="story-viewer"
      style={dragY ? { transform: `translateY(${dragY}px)`, opacity: Math.max(0.3, 1 - dragY / 500) } : undefined}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      {video ? (
        <video
          key={`${story.id}-${itemIndex}`}
          ref={videoRef}
          src={src!}
          poster={itemIndex === 0 ? story.cover || undefined : undefined}
          playsInline
          autoPlay
          muted={muted}
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            if (v.duration) setProgress(v.currentTime / v.duration);
          }}
          onEnded={next}
        />
      ) : (
        <div className="story-empty" key={`${story.id}-${itemIndex}`}>
          {src ? <img src={src} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} /> : t('stories.noVideo')}
        </div>
      )}

      {/* Faqat shu hikoyaning chiziqlari */}
      <div className="story-progress">
        {Array.from({ length: bars }, (_, i) => (
          <span key={`${story.id}-${i}`}>
            <i style={{ width: i < itemIndex ? '100%' : i === itemIndex ? `${Math.min(100, progress * 100)}%` : 0 }} />
          </span>
        ))}
      </div>
      <div className="story-head">
        <img src="/images/logo.jpg" alt="" />
        <span>{story.isNew ? t('stories.new') : loc(story, 'title', lang)}</span>
        <button className="story-close" onClick={onClose} aria-label={t('common.close')}>✕</button>
      </div>

      <button className="story-tap left" onClick={prev} aria-label="prev" />
      <button className="story-tap right" onClick={next} aria-label="next" />

      {video && (
        <button
          className="story-sound"
          onClick={() => {
            const v = videoRef.current;
            if (v) v.muted = !muted;
            setMuted(!muted);
          }}
        >
          {muted ? <SoundOffIcon /> : <SoundOnIcon />}
        </button>
      )}

      <div className="story-cta">
        <button className="btn btn-block" onClick={goCatalog}>
          {linked ? t('stories.toProduct') : t('stories.toCatalog')}
        </button>
      </div>
    </div>
  );
}

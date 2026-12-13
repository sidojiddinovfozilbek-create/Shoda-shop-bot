'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/hooks/useI18n';
import { tg } from '@/hooks/useTelegram';
import { loc } from '@/lib/utils';
import { useAppStore } from '@/store/appStore';
import type { Story } from '@/lib/types';

const IMAGE_DURATION = 5000;

/** To'liq ekranli hikoya: bosish — keyingisi, pastga tortish — yopish */
export default function StoryViewer({ stories, start, onClose, onSeen }: { stories: Story[]; start: number; onClose: () => void; onSeen: (id: number) => void }) {
  const [index, setIndex] = useState(start);
  const [progress, setProgress] = useState(0);
  const [muted, setMuted] = useState(false);
  const [dragY, setDragY] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const touch = useRef<{ y: number; x: number; t: number } | null>(null);
  const router = useRouter();
  const { t, lang } = useI18n();
  const products = useAppStore((s) => s.products);
  const openProduct = useAppStore((s) => s.openProduct);
  const story = stories[index];

  const next = useCallback(() => {
    setProgress(0);
    setIndex((i) => {
      if (i + 1 >= stories.length) {
        onClose();
        return i;
      }
      return i + 1;
    });
  }, [stories.length, onClose]);

  const prev = () => {
    setProgress(0);
    setIndex((i) => Math.max(0, i - 1));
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

  // Video yo'q bo'lsa — 5 soniyalik taymer
  useEffect(() => {
    if (!story || story.video) return;
    const started = Date.now();
    const timer = setInterval(() => {
      const p = (Date.now() - started) / IMAGE_DURATION;
      if (p >= 1) {
        clearInterval(timer);
        next();
      } else setProgress(p);
    }, 50);
    return () => clearInterval(timer);
  }, [story, next]);

  // Video avtomatik boshlansin (ovoz bilan, bo'lmasa ovozsiz)
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !story?.video) return;
    v.currentTime = 0;
    v.muted = muted;
    v.play().catch(() => {
      v.muted = true;
      setMuted(true);
      v.play().catch(() => {});
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story]);

  if (!story) return null;

  const onTouchStart = (e: React.TouchEvent) => {
    touch.current = { y: e.touches[0].clientY, x: e.touches[0].clientX, t: Date.now() };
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

  return (
    <div
      className="story-viewer"
      style={dragY ? { transform: `translateY(${dragY}px)`, opacity: Math.max(0.3, 1 - dragY / 500) } : undefined}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      {story.video ? (
        <video
          key={story.id}
          ref={videoRef}
          src={story.video}
          poster={story.cover || undefined}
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
        <div className="story-empty">{story.cover ? <img src={story.cover} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : t('stories.noVideo')}</div>
      )}

      <div className="story-progress">
        {stories.map((s, i) => (
          <span key={s.id}>
            <i style={{ width: i < index ? '100%' : i === index ? `${Math.min(100, progress * 100)}%` : 0 }} />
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

      {story.video && (
        <button
          className="story-sound"
          onClick={() => {
            const v = videoRef.current;
            if (v) v.muted = !muted;
            setMuted(!muted);
          }}
        >
          {muted ? '🔇' : '🔊'}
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

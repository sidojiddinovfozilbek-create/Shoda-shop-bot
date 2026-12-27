'use client';

import { useEffect, useState } from 'react';
import { useI18n } from '@/hooks/useI18n';
import { useAppStore } from '@/store/appStore';
import { loc } from '@/lib/utils';
import type { Story } from '@/lib/types';
import StoryViewer, { isVideo, storyMedia } from './StoryViewer';

const SEEN_KEY = 'shoda-stories-seen';

function readSeen(): number[] {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY) || '[]');
  } catch {
    return [];
  }
}

/** Doira ichidagi rasm: muqova, bo'lmasa birinchi rasm yoki birinchi videoning boshlang'ich kadri, u ham bo'lmasa logotip */
function StoryCover({ story }: { story: Story }) {
  const src = story.cover || storyMedia(story)[0];
  if (src && isVideo(src)) return <video src={`${src}#t=0.1`} muted playsInline preload="metadata" aria-hidden />;
  return <img src={src || '/images/logo.jpg'} alt="" />;
}

/** Telegramdagidek doira shaklidagi hikoyalar qatori */
export default function Stories() {
  const stories = useAppStore((s) => s.stories);
  const { t, lang } = useI18n();
  const [open, setOpen] = useState<number | null>(null);
  const [seen, setSeen] = useState<number[]>([]);

  useEffect(() => setSeen(readSeen()), []);

  const markSeen = (id: number) => {
    setSeen((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id].slice(-200);
      try {
        localStorage.setItem(SEEN_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  if (!stories.length) return null;

  return (
    <>
      <div className="stories">
        {stories.map((s, i) => (
          <button key={s.id} className="story-item" onClick={() => setOpen(i)}>
            <div className={`story-ring ${seen.includes(s.id) ? 'seen' : ''}`}>
              <div className="story-ring-inner">
                <StoryCover story={s} />
              </div>
            </div>
            <span className="story-label">{s.isNew ? t('stories.new') : loc(s, 'title', lang)}</span>
          </button>
        ))}
      </div>
      {open != null && <StoryViewer stories={stories} start={open} onClose={() => setOpen(null)} onSeen={markSeen} />}
    </>
  );
}

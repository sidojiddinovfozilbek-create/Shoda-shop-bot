'use client';

import { useRef, useState } from 'react';
import { useI18n } from '@/hooks/useI18n';
import { tg } from '@/hooks/useTelegram';
import { api } from '@/lib/api';
import { formatNumber } from '@/lib/utils';
import { useAppStore } from '@/store/appStore';
import type { User } from '@/lib/types';

/** Faqat bir marta ko'rsatiladigan 3 slayd */
export default function Onboarding({ onDone }: { onDone: (telegramId: string) => void }) {
  const { t } = useI18n();
  const config = useAppStore((s) => s.config);
  const set = useAppStore((s) => s.set);
  const setUser = useAppStore((s) => s.setUser);
  const [slide, setSlide] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const last = slide === 2;

  const goTo = (i: number) => {
    const el = track.current;
    if (el) el.scrollTo({ left: el.clientWidth * i, behavior: 'smooth' });
  };

  const finish = async () => {
    tg.haptic('success');
    set({ showOnboarding: false });
    // Bazaga yozish (asosiy manba). Tarmoq uzilsa, bir necha marta qayta urinadi.
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const u = await api.patch<User>('/me', { onboardingDone: true });
        setUser(u);
        onDone(String(u.telegramId));
        return;
      } catch {
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
      }
    }
  };

  const members = config?.channelMembers ? `${formatNumber(config.channelMembers)}+` : '';

  return (
    <div className="onb">
      <div
        className="onb-track"
        ref={track}
        onScroll={(e) => {
          const el = e.currentTarget;
          setSlide(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
        }}
      >
        <section className="onb-slide">
          <div className="onb-img">
            <img src="/images/onboarding-1.jpg" alt="" />
          </div>
          <h2>{t('onb.s1')}</h2>
          <p>{t('onb.s1text')}</p>
        </section>

        <section className="onb-slide">
          <div className="onb-img onb-bf" style={{ flex: '0 0 200px', minHeight: 200 }}>
            <img src="/images/logo.jpg" alt="Shoda Shop" style={{ width: 150 }} />
          </div>
          <h2>{t('onb.s2')}</h2>
          <div className="steps">
            {['onb.step1', 'onb.step2', 'onb.step3'].map((k, i) => (
              <div className="step" key={k}>
                <span className="step-num">{i + 1}</span>
                <span>{t(k)}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="onb-slide">
          <div className="onb-img onb-bf">
            <img src="/images/logo.jpg" alt="Shoda Shop" />
          </div>
          <h2>{t('onb.s3', { n: members || '—' })}</h2>
          {config?.channelUrl && (
            <button className="link-btn" style={{ marginTop: 6, alignSelf: 'flex-start' }} onClick={() => tg.openTelegramLink(config.channelUrl)}>
              {t('onb.join')} →
            </button>
          )}
        </section>
      </div>

      <div className="onb-bottom">
        <div className="onb-dots">
          {[0, 1, 2].map((i) => (
            <span key={i} className={i === slide ? 'active' : ''} />
          ))}
        </div>
        <button className="btn btn-primary btn-block" onClick={() => (last ? finish() : goTo(slide + 1))}>
          {last ? t('onb.start') : t('onb.next')}
        </button>
        {!last && (
          <button className="btn btn-block" style={{ minHeight: 40, marginTop: 4, color: 'var(--muted)' }} onClick={finish}>
            {t('onb.skip')}
          </button>
        )}
      </div>
    </div>
  );
}

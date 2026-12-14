'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useI18n } from '@/hooks/useI18n';
import { useTheme } from '@/hooks/useTheme';
import { tg, useTelegram } from '@/hooks/useTelegram';
import { api } from '@/lib/api';
import { initials, LANGS, THEMES } from '@/lib/utils';
import { useAppStore } from '@/store/appStore';
import { useCartStore } from '@/store/cartStore';
import type { Lang, Mode, User } from '@/lib/types';
import Icon from '@/components/ui/Icon';

export default function ProfilePage() {
  const { t } = useI18n();
  const { tgUser } = useTelegram();
  const user = useAppStore((s) => s.user);
  const setUser = useAppStore((s) => s.setUser);
  const set = useAppStore((s) => s.set);
  const config = useAppStore((s) => s.config);
  const showToast = useAppStore((s) => s.showToast);
  const { theme, setTheme } = useTheme();
  const mode = useCartStore((s) => s.mode);
  const [imgError, setImgError] = useState(false);

  if (!user) return null;
  const photo = !imgError ? tgUser?.photo_url || user.photoUrl : null;
  const name = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.username || '';

  const save = async (patch: Partial<User>) => {
    setUser({ ...user, ...patch });
    try {
      setUser(await api.patch<User>('/me', patch));
    } catch {
      /* ignore */
    }
  };

  const changeLang = (l: Lang) => {
    tg.haptic('select');
    set({ lang: l });
    save({ language: l });
  };

  const changeMode = async (m: Mode) => {
    if (m === mode) return;
    const cart = useCartStore.getState();
    if (cart.items.length && !(await tg.confirm(t('profile.modeWarn')))) return;
    tg.haptic('select');
    cart.syncMode(m);
    save({ mode: m });
  };

  const addPhone = async () => {
    const r = await tg.requestContact();
    if (r.phone) {
      const phone = r.phone.startsWith('+') ? r.phone : `+${r.phone}`;
      setUser({ ...user, phone });
      showToast(t('profile.phoneSaved'));
    }
    if (r.ok) {
      // Bot raqamni bazaga yozadi, biroz kutib yangilaymiz
      setTimeout(() => api.get<User>('/me').then(setUser).catch(() => {}), 1500);
    }
  };

  return (
    <div className="page" style={{ paddingTop: 0 }}>
      <div className="profile-head">
        {photo ? <img className="avatar" src={photo} alt="" onError={() => setImgError(true)} /> : <div className="avatar">{initials(user.firstName, user.lastName) || <Icon name="profile" size={44} className="icon-on-primary" />}</div>}
        <div className="profile-name">{name}</div>
        {user.phone ? (
          <div className="muted">{user.phone}</div>
        ) : (
          <button className="btn btn-ghost btn-sm" style={{ marginTop: 6 }} onClick={addPhone}>
            {t('profile.addPhone')}
          </button>
        )}
      </div>

      <Link href="/buyurtmalar" className="menu-item menu-item-orders" style={{ marginTop: 12 }}>
        <span>{t('profile.orders')}</span>
        <span className="arrow">›</span>
      </Link>

      <Link href="/sevimlilar" className="menu-item menu-item-orders">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden style={{ color: 'var(--primary)', flexShrink: 0 }}>
          <path d="M12 20.5s-7.5-4.6-9.4-9.3C1.4 8.1 3.4 4.5 7 4.5c2 0 3.4 1.1 5 3 1.6-1.9 3-3 5-3 3.6 0 5.6 3.6 4.4 6.7-1.9 4.7-9.4 9.3-9.4 9.3z" />
        </svg>
        <span>{t('profile.favorites')}</span>
        <span className="arrow">›</span>
      </Link>

      <div className="panel">
        <div className="panel-title">{t('profile.mode')}</div>
        <div className="segmented">
          {(['dona', 'optom'] as Mode[]).map((m) => (
            <button key={m} className={mode === m ? 'active' : ''} onClick={() => changeMode(m)}>
              {t(`mode.badge.${m}`)}
            </button>
          ))}
        </div>
      </div>

      <div className="panel">
        <div className="panel-title">{t('profile.language')}</div>
        <div className="segmented">
          {LANGS.map((l) => (
            <button key={l.code} className={(user.language || 'uz') === l.code ? 'active' : ''} onClick={() => changeLang(l.code)}>
              {l.label}
            </button>
          ))}
        </div>
      </div>

      <div className="panel">
        <div className="panel-title">{t('profile.theme')}</div>
        <div className="theme-opts">
          {THEMES.map((th) => (
            <button key={th.code} className={`theme-opt ${theme === th.code ? 'active' : ''}`} onClick={() => setTheme(th.code)}>
              <span className="theme-preview" style={{ background: th.preview }} />
              <span>{t(`theme.${th.code}`)}</span>
            </button>
          ))}
        </div>
      </div>

      {config?.managerUsername && (
        <button className="menu-item" onClick={() => tg.openTelegramLink(`https://t.me/${config.managerUsername}`)}>
          <span>{t('profile.manager')}</span>
          <span className="arrow">@{config.managerUsername}</span>
        </button>
      )}
      {config?.channelUrl && (
        <button className="menu-item" onClick={() => tg.openTelegramLink(config.channelUrl)}>
          <Icon name="telegram" size={20} />
          <span>{t('profile.channel')}</span>
          <span className="arrow">›</span>
        </button>
      )}
      {config?.instagramUrl && (
        <button className="menu-item" onClick={() => tg.openLink(config.instagramUrl)}>
          <Icon name="instagram" size={20} />
          <span>{t('profile.instagram')}</span>
          <span className="arrow">›</span>
        </button>
      )}
      {config?.mapsUrl && (
        <button className="menu-item" onClick={() => tg.openLink(config.mapsUrl)}>
          <Icon name="location" size={20} />
          <span>{t('profile.address')}</span>
          <span className="arrow">›</span>
        </button>
      )}
    </div>
  );
}

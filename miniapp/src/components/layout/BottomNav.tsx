'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useI18n } from '@/hooks/useI18n';
import { useCart } from '@/hooks/useCart';
import { tg } from '@/hooks/useTelegram';
import Icon, { type IconName } from '@/components/ui/Icon';

const ITEMS = [
  { href: '/', ico: 'home' as IconName, key: 'nav.home', match: (p: string) => p === '/' },
  { href: '/katalog', ico: 'catalog' as IconName, key: 'nav.catalog', match: (p: string) => p.startsWith('/katalog') },
  { href: '/savat', ico: 'cart' as IconName, key: 'nav.cart', match: (p: string) => p.startsWith('/savat') },
  { href: '/profil', ico: 'profile' as IconName, key: 'nav.profile', match: (p: string) => p.startsWith('/profil') || p.startsWith('/buyurtmalar') || p.startsWith('/sevimlilar') },
];

export default function BottomNav() {
  const path = usePathname() || '/';
  const { t } = useI18n();
  const { lines } = useCart();
  const count = lines.length;

  return (
    <nav className="bottom-nav">
      <div className="bottom-nav-inner">
        {ITEMS.map((it) => (
          <Link key={it.href} href={it.href} className={`nav-item ${it.match(path) ? 'active' : ''}`} onClick={() => tg.haptic('select')}>
            <Icon name={it.ico} size={22} className="ico" />
            <span>{t(it.key)}</span>
            {it.href === '/savat' && count > 0 && <span className="nav-badge">{count}</span>}
          </Link>
        ))}
      </div>
    </nav>
  );
}

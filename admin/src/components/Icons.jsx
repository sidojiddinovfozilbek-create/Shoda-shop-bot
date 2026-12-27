/** Tepadagi menyu uchun chiziqli ikonkalar (SVG) */
const base = {
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

export const OrdersIcon = () => (
  <svg {...base}>
    <path d="M6 2h12a1 1 0 0 1 1 1v18l-3-2-2 2-2-2-2 2-2-2-3 2V3a1 1 0 0 1 1-1z" />
    <path d="M9 7h6M9 11h6M9 15h4" />
  </svg>
);

export const ProductsIcon = () => (
  <svg {...base}>
    <path d="M20.4 6.6 16 4a4 4 0 0 1-8 0L3.6 6.6a1 1 0 0 0-.4 1.3l1.3 2.6a1 1 0 0 0 1.3.4L7 10.4V20a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-9.6l1.2.5a1 1 0 0 0 1.3-.4l1.3-2.6a1 1 0 0 0-.4-1.3z" />
  </svg>
);

export const CategoriesIcon = () => (
  <svg {...base}>
    <rect x="3" y="3" width="7" height="7" rx="1.5" />
    <rect x="14" y="3" width="7" height="7" rx="1.5" />
    <rect x="3" y="14" width="7" height="7" rx="1.5" />
    <rect x="14" y="14" width="7" height="7" rx="1.5" />
  </svg>
);

/** Parolni ko'rsatish / yashirish */
export const EyeIcon = () => (
  <svg {...base} width={22} height={22}>
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

export const EyeOffIcon = () => (
  <svg {...base} width={22} height={22}>
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
    <path d="M4 4l16 16" />
  </svg>
);

export const StoriesIcon = () => (
  <svg {...base}>
    <circle cx="12" cy="12" r="9" />
    <path d="m10 8.5 5 3.5-5 3.5z" />
  </svg>
);

export const StatsIcon = () => (
  <svg {...base}>
    <path d="M4 20V11M10 20V4M16 20v-7M21 20H3" />
  </svg>
);

export const SettingsIcon = () => (
  <svg {...base}>
    <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
    <circle cx="16" cy="7" r="2.6" />
    <circle cx="8" cy="17" r="2.6" />
  </svg>
);

export const PrintIcon = () => (
  <svg {...base} width={20} height={20}>
    <path d="M7 8V3h10v5M7 17H4a1 1 0 0 1-1-1v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a1 1 0 0 1-1 1h-3" />
    <path d="M7 14h10v7H7z" />
  </svg>
);

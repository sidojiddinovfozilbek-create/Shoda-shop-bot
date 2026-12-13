'use client';

export default function DemoBadge() {
  if (process.env.NEXT_PUBLIC_SHOW_DEMO_BADGE === 'false') return null;
  return <div className="demo-badge">DEMO</div>;
}

'use client';

import ModeBadge from '@/components/features/ModeBadge';

export default function PageHeader({ title }: { title: string }) {
  return (
    <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
      <h1 className="page-title">{title}</h1>
      <div style={{ marginBottom: 16 }}>
        <ModeBadge />
      </div>
    </div>
  );
}

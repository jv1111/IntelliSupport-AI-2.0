import type { ReactNode } from 'react';

import { Card } from './card';

export interface StatCardProps {
  label: string;
  value: ReactNode;
  description?: string;
  trailing?: ReactNode;
  badge?: ReactNode;
  className?: string;
}

export function StatCard({
  label,
  value,
  description,
  trailing,
  badge,
  className,
}: StatCardProps) {
  return (
    <Card
      variant="panel"
      className={['p-4', className].filter(Boolean).join(' ')}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-text-primary">{label}</p>
        {trailing}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <p className="text-2xl font-semibold text-text-primary">{value}</p>
        {badge}
      </div>

      {description && (
        <p className="mt-1 text-xs text-text-muted">{description}</p>
      )}
    </Card>
  );
}

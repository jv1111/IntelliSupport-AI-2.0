import type { ReactNode } from 'react';

import { Card } from './card';

export interface ProductRowCardProps {
  image: ReactNode;
  category: string;
  provider: string;
  title: string;
  startingPrice: string;
  billingPeriod: string;
  status?: ReactNode;
  actions?: ReactNode;
}

export function ProductRowCard({
  image,
  category,
  provider,
  title,
  startingPrice,
  billingPeriod,
  status,
  actions,
}: ProductRowCardProps) {
  return (
    <Card
      variant="compact"
      className="flex flex-col gap-4 p-3.5 sm:flex-row sm:items-center sm:gap-4 sm:p-4"
    >
      <div className="relative h-36 w-full shrink-0 overflow-hidden rounded-xl bg-surface-muted sm:h-14 sm:w-20">
        {image}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-2 text-xs">
          <span className="shrink-0 font-semibold text-brand-600">
            {category}
          </span>
          <span aria-hidden="true" className="text-text-subtle">
            •
          </span>
          <span className="truncate text-text-secondary">{provider}</span>
        </div>

        <h2 className="mt-1 truncate text-sm font-semibold text-text-primary sm:text-base">
          {title}
        </h2>

        <div className="mt-1 flex items-center gap-2">
          <p className="text-xs font-semibold text-text-primary">
            {startingPrice} {billingPeriod}
          </p>
          {status}
        </div>
      </div>

      {actions && (
        <div className="flex shrink-0 items-center justify-end gap-2">
          {actions}
        </div>
      )}
    </Card>
  );
}

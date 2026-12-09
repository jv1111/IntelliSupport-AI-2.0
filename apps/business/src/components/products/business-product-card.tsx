'use client';

import type { ReactNode } from 'react';
import { MessageSquare, Pencil } from 'lucide-react';

import { Button, Card, Divider, SmallBadge } from '@intellisupport/ui';

export interface BusinessProductCardProps {
  image: ReactNode;
  category: string;
  provider: string;
  title: string;
  description: string;
  startingPrice: string;
  billingPeriod: string;
  inquiryCount: number;
  needsUpdateReason?: string;
  onEditClick?: () => void;
}

export function BusinessProductCard({
  image,
  category,
  provider,
  title,
  description,
  startingPrice,
  billingPeriod,
  inquiryCount,
  needsUpdateReason,
  onEditClick,
}: BusinessProductCardProps) {
  return (
    <article className="h-full">
      <Card variant="compact" className="flex h-full flex-col">
        <div className="relative aspect-[16/10] overflow-hidden rounded-t-2xl bg-surface-muted">
          {image}
          {needsUpdateReason && (
            <SmallBadge
              variant="warning"
              className="absolute top-4 left-4 shadow-sm"
            >
              Needs update: {needsUpdateReason}
            </SmallBadge>
          )}
        </div>

        <div className="flex flex-1 flex-col p-6">
          <div className="flex min-w-0 items-center gap-2 text-xs">
            <SmallBadge variant="muted">{category}</SmallBadge>
            <span
              aria-hidden="true"
              className="size-1 shrink-0 rounded-full bg-text-subtle"
            />
            <span className="truncate text-text-secondary">{provider}</span>
          </div>

          <h2 className="mt-3 line-clamp-2 min-h-12 text-base leading-6 font-semibold text-text-primary">
            {title}
          </h2>

          <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-text-secondary">
            {description}
          </p>

          <p className="mt-3 flex items-center gap-1.5 text-xs text-text-secondary">
            <MessageSquare
              size={14}
              aria-hidden="true"
              className="text-text-subtle"
            />
            <span className="font-semibold text-text-primary">
              {inquiryCount.toLocaleString('en-US')}
            </span>
            total inquiries
          </p>

          <div className="mt-auto pt-5">
            <Divider className="mb-4" />

            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-text-muted">Starting at</p>
                <p className="mt-0.5 text-sm font-bold whitespace-nowrap text-text-primary">
                  {startingPrice}{' '}
                  <span className="font-semibold">{billingPeriod}</span>
                </p>
              </div>

              <Button
                type="button"
                variant="soft"
                size="sm"
                rightIcon={<Pencil size={14} />}
                onClick={onEditClick}
              >
                Edit
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </article>
  );
}

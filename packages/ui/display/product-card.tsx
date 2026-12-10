'use client';

import type { ReactNode } from 'react';
import { ArrowUpRight, Bookmark } from 'lucide-react';

import { Button } from '../actions/button';
import { ToggleButton } from '../actions/toggle-button';
import { Card } from './card';
import { Divider } from './divider';
import { SmallBadge } from './small-badge';

export interface ProductCardProps {
  image: ReactNode;
  category: string;
  provider: string;
  title: string;
  description: string;
  startingPrice: string;
  billingPeriod: string;
  isSaved?: boolean;
  showBookmark?: boolean;
  onBookmarkClick?: (isSaved: boolean) => void;
  onInquireClick?: () => void;
}

export function ProductCard({
  image,
  category,
  provider,
  title,
  description,
  startingPrice,
  billingPeriod,
  isSaved = false,
  showBookmark = true,
  onBookmarkClick,
  onInquireClick,
}: ProductCardProps) {
  return (
    <article className="h-full">
      <Card variant="compact" className="flex h-full flex-col">
        <div className="relative aspect-[16/10] overflow-hidden rounded-t-2xl bg-surface-muted">
          {image}
          {showBookmark && (
            <ToggleButton
              variant="bookmark"
              isToggled={isSaved}
              onToggle={(nextIsSaved) => onBookmarkClick?.(nextIsSaved)}
              aria-label={
                isSaved
                  ? `Remove ${title} from saved products and services`
                  : `Save ${title}`
              }
              className="absolute top-4 right-4 shadow-sm backdrop-blur"
            >
              <Bookmark
                size={16}
                fill={isSaved ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
            </ToggleButton>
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
                rightIcon={<ArrowUpRight size={14} />}
                onClick={onInquireClick}
              >
                Inquire
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </article>
  );
}

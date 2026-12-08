'use client';

import { Sparkles } from 'lucide-react';

import { Badge } from '@intellisupport/ui';

export interface StoreBannerProps {
  title: string;
  description: string;
  badgeLabel?: string;
  className?: string;
}

export function StoreBanner({
  title,
  description,
  badgeLabel = 'Official Store',
  className,
}: StoreBannerProps) {
  return (
    <section
      aria-label={title}
      className={[
        'rounded-2xl border border-white/15 bg-linear-to-r from-brand-900 via-brand-600 to-[#7226a8] px-5 py-5 text-white shadow-xl shadow-brand-950/15 sm:px-7 sm:py-6',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <Badge variant="neutral">
        <Sparkles
          size={12}
          className="text-amber-300"
          aria-hidden="true"
        />
        <span className="ml-1 text-[10px] font-semibold tracking-[0.12em] text-white uppercase">
          {badgeLabel}
        </span>
      </Badge>

      <h1 className="mt-3 text-2xl leading-tight font-bold tracking-tight sm:text-3xl">
        {title}
      </h1>

      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/80 sm:text-base">
        {description}
      </p>
    </section>
  );
}

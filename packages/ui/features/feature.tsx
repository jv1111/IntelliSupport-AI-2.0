import type { ReactNode } from 'react';

export interface FeatureProps {
  icon: ReactNode;
  children: ReactNode;
  className?: string;
}

export function Feature({ icon, children, className }: FeatureProps) {
  return (
    <li
      className={[
        'flex items-center gap-3.5 text-sm leading-normal text-hero-text-muted',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span
        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-brand-400/25 bg-brand-500/16 text-brand-300"
        aria-hidden="true"
      >
        {icon}
      </span>

      <span>{children}</span>
    </li>
  );
}

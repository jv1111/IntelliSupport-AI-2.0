import type { ReactNode } from 'react';

export interface BrandProps {
  icon: ReactNode;
  name?: string;
  tagline?: string;
  className?: string;
}

export function Brand({
  icon,
  name = 'IntelliSupport',
  tagline = 'SUPPORT OS',
  className,
}: BrandProps) {
  return (
    <div
      className={['flex items-center gap-3.5', className]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-br from-brand-500 to-brand-600 shadow-brand">
        <span
          className="inline-flex items-center justify-center"
          aria-hidden="true"
        >
          {icon}
        </span>
      </div>

      <div>
        <div className="text-base leading-[1.2] font-bold tracking-[-0.01em]">
          {name}
        </div>

        <div className="mt-0.75 text-[10px] font-semibold tracking-widest text-brand-400 uppercase">
          {tagline}
        </div>
      </div>
    </div>
  );
}

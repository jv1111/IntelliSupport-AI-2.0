import type { ReactNode } from 'react';

export interface FeatureListProps {
  children: ReactNode;
  className?: string;
}

export function FeatureList({ children, className }: FeatureListProps) {
  return (
    <ul
      className={['flex list-none flex-col gap-4', className]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </ul>
  );
}

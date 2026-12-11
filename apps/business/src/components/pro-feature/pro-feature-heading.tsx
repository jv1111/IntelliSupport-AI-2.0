import type { ReactNode } from 'react';

import { SmallBadge } from '@intellisupport/ui';

export type ProFeatureHeadingLevel = 'page' | 'section';

export interface ProFeatureHeadingProps {
  level: ProFeatureHeadingLevel;
  badge: string;
  title: string;
  description: string;
  icon?: ReactNode;
  className?: string;
}

const titleClasses: Record<ProFeatureHeadingLevel, string> = {
  page: 'text-3xl',
  section: 'text-2xl',
};

export function ProFeatureHeading({
  level,
  badge,
  title,
  description,
  icon,
  className,
}: ProFeatureHeadingProps) {
  const Title = level === 'page' ? 'h1' : 'h2';

  return (
    <div
      className={['flex flex-col items-center text-center', className]
        .filter(Boolean)
        .join(' ')}
    >
      <SmallBadge variant="active" className="mb-4 gap-1.5 uppercase">
        {icon}
        {badge}
      </SmallBadge>

      <Title
        className={[
          'font-semibold text-text-primary',
          titleClasses[level],
        ].join(' ')}
      >
        {title}
      </Title>

      <p className="mt-2 text-sm text-text-muted">{description}</p>
    </div>
  );
}

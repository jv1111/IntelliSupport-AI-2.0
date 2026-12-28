import type { ReactNode } from 'react';
import { Check } from 'lucide-react';

import { Badge } from '@intellisupport/ui';

export interface ProFeatureHighlightProps {
  icon: ReactNode;
  title: string;
  description: string;
  features: string[];
  className?: string;
}

export function ProFeatureHighlight({
  icon,
  title,
  description,
  features,
  className,
}: ProFeatureHighlightProps) {
  return (
    <section
      className={[
        'flex flex-col items-center gap-4 px-6 text-center',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div
        className="flex h-20 w-20 items-center justify-center rounded-full bg-brand-50 text-brand-600"
        aria-hidden="true"
      >
        {icon}
      </div>

      <h3 className="text-base font-semibold text-text-primary">{title}</h3>

      <p className="max-w-md text-xs leading-relaxed text-text-muted">
        {description}
      </p>

      <ul className="flex list-none flex-wrap justify-center gap-2">
        {features.map((feature) => (
          <li key={feature}>
            <Badge
              size="small"
              variant="muted"
              className="gap-1.5 border border-border"
            >
              <Check size={10} aria-hidden="true" />
              {feature}
            </Badge>
          </li>
        ))}
      </ul>
    </section>
  );
}

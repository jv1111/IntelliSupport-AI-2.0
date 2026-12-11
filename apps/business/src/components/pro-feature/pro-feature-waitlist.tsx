import { Rocket } from 'lucide-react';

import { Button, Card } from '@intellisupport/ui';

export interface ProFeatureWaitlistProps {
  title: string;
  description: string;
  joinLabel: string;
  note: string;
  onJoinWaitlist?: () => void;
  className?: string;
}

export function ProFeatureWaitlist({
  title,
  description,
  joinLabel,
  note,
  onJoinWaitlist,
  className,
}: ProFeatureWaitlistProps) {
  return (
    <Card
      variant="subtle"
      className={[
        'flex flex-col items-center gap-4 px-6 py-8 text-center',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <h3 className="text-base font-semibold text-text-primary">{title}</h3>

      <p className="max-w-xl text-xs text-text-muted">{description}</p>

      <Button onClick={onJoinWaitlist}>{joinLabel}</Button>

      <p className="inline-flex items-center gap-1.5 text-2xs text-text-muted">
        <Rocket size={12} aria-hidden="true" />
        {note}
      </p>
    </Card>
  );
}

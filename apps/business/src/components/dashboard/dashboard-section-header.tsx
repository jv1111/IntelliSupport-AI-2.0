import { ArrowRight } from 'lucide-react';
import { Button } from '@intellisupport/ui';

interface DashboardSectionHeaderProps {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function DashboardSectionHeader({
  title,
  description,
  actionLabel,
  onAction,
}: DashboardSectionHeaderProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 className="text-base font-semibold text-text-primary">{title}</h2>
        {description && (
          <p className="mt-1 text-sm text-text-muted">{description}</p>
        )}
      </div>
      {actionLabel && (
        <Button
          variant="text"
          size="sm"
          rightIcon={<ArrowRight size={14} />}
          onClick={onAction}
        >
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

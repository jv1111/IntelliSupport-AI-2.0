import { Ticket } from 'lucide-react';

import { Badge, StatCard } from '@intellisupport/ui';

export interface TicketCounts {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  closed: number;
}

interface TicketStatsProps {
  counts: TicketCounts;
}

export function TicketStats({ counts }: TicketStatsProps) {
  const resolutionRate =
    counts.total === 0 ? 0 : Math.round((counts.resolved / counts.total) * 100);

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      <StatCard
        label="Total Tickets"
        value={counts.total}
        description="All requests received"
        trailing={
          <Ticket size={16} aria-hidden="true" className="text-text-subtle" />
        }
      />

      <StatCard
        label="Open"
        value={counts.open}
        description="Awaiting first response"
        trailing={
          <Badge size="small" variant="warning">
            Active
          </Badge>
        }
      />

      <StatCard
        label="In Progress"
        value={counts.inProgress}
        description="Under investigation"
        trailing={
          <Badge size="small" variant="info">
            Assigned
          </Badge>
        }
      />

      <StatCard
        label="Resolved"
        value={counts.resolved}
        description="Resolved & verified"
        trailing={
          <Badge size="small" variant="success">
            {resolutionRate}% resolved
          </Badge>
        }
      />

      <StatCard
        label="Closed"
        value={counts.closed}
        description="Manually closed tickets"
        trailing={
          <Badge size="small" variant="muted">
            Closed
          </Badge>
        }
      />
    </div>
  );
}

'use client';

import { useRouter } from 'next/navigation';
import { Card } from '@intellisupport/ui';

import { DashboardSectionHeader } from '@/components/dashboard/dashboard-section-header';
import type { DashboardSummary } from '@/sample/dashboard';

interface DashboardSupportOverviewProps {
  tickets: DashboardSummary['tickets'];
  onViewAll?: () => void;
}

export function DashboardSupportOverview({
  tickets,
  onViewAll,
}: DashboardSupportOverviewProps) {
  const router = useRouter();
  const openTickets = () => router.push('/support-tickets');
  const totals = [
    { label: 'Open Support Tickets', value: tickets.open },
    { label: 'In-Progress Tickets', value: tickets.inProgress },
    { label: 'Unresolved Requests', value: tickets.unresolved },
  ];
  const priorities = [
    { label: 'High', value: tickets.high, color: 'bg-rose-500' },
    { label: 'Medium', value: tickets.medium, color: 'bg-amber-400' },
    { label: 'Low', value: tickets.low, color: 'bg-emerald-500' },
  ];

  return (
    <Card variant="panel" className="p-5">
      <DashboardSectionHeader
        title="Support Overview"
        description="Support Status Summary"
        actionLabel="View All Tickets"
        onAction={onViewAll ?? openTickets}
      />
      <dl className="mt-4 grid grid-cols-3 gap-3">
        {totals.map((total) => (
          <div key={total.label}>
            <dt className="text-xs text-text-muted">{total.label}</dt>
            <dd className="text-2xl font-semibold text-text-primary">
              {total.value}
            </dd>
          </div>
        ))}
      </dl>
      <div aria-hidden="true" className="mt-3 flex h-1.5 gap-0.5">
        {priorities.map((priority) => (
          <span
            key={priority.label}
            className={priority.color}
            style={{ flexGrow: priority.value }}
          />
        ))}
      </div>
      <ul className="mt-2 flex justify-between text-xs text-text-secondary">
        {priorities.map((priority) => (
          <li key={priority.label} className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className={`size-2 rounded-full ${priority.color}`}
            />
            {priority.label}: {priority.value}
          </li>
        ))}
      </ul>
    </Card>
  );
}

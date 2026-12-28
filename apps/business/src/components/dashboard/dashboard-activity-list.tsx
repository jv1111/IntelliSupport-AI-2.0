'use client';

import { MessageSquare, Rocket, Ticket } from 'lucide-react';
import { Card } from '@intellisupport/ui';

import { DashboardSectionHeader } from '@/components/dashboard/dashboard-section-header';
import type { DashboardActivity } from '@/sample/dashboard';

const ACTIVITY_ICONS = { ticket: Ticket, message: MessageSquare, ai: Rocket };

interface DashboardActivityListProps {
  activities: DashboardActivity[];
  onSelectActivity?: (id: string) => void;
}

export function DashboardActivityList({
  activities,
  onSelectActivity,
}: DashboardActivityListProps) {
  return (
    <Card variant="panel" className="p-5">
      <DashboardSectionHeader
        title="Recent Activity & Interactions"
        description="Recent Workspace Activity"
      />
      <ul className="mt-4 space-y-3">
        {activities.map((activity) => {
          const Icon = ACTIVITY_ICONS[activity.type];

          return (
            <li key={activity.id}>
              <button
                type="button"
                className="flex w-full cursor-pointer items-center gap-3 text-left"
                onClick={() => onSelectActivity?.(activity.id)}
              >
                <Icon
                  size={15}
                  aria-hidden="true"
                  className="shrink-0 text-text-muted"
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs text-text-muted">
                    {activity.title}
                  </span>
                  <span className="block text-sm text-text-primary">
                    {activity.description}
                  </span>
                </span>
                <span className="shrink-0 text-xs text-text-muted">
                  {activity.time}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

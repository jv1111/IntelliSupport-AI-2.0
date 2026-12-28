import { DashboardActivityList } from '@/components/dashboard/dashboard-activity-list';
import { DashboardAutomationStatus } from '@/components/dashboard/dashboard-automation-status';
import { DashboardConversations } from '@/components/dashboard/dashboard-conversations';
import { DashboardHeader } from '@/components/dashboard/dashboard-header';
import { DashboardPeriodFilter } from '@/components/dashboard/dashboard-period-filter';
import { DashboardResources } from '@/components/dashboard/dashboard-resources';
import { DashboardStats } from '@/components/dashboard/dashboard-stats';
import { DashboardSupportOverview } from '@/components/dashboard/dashboard-support-overview';
import { DASHBOARD_PERIODS, type DashboardPeriod } from '@/sample/dashboard';
import { getBusinessDashboard } from '@/services/dashboard/get-business-dashboard';

interface DashboardPageProps {
  searchParams: Promise<{
    period?: string | string[];
  }>;
}

export default async function DashboardPage({
  searchParams,
}: DashboardPageProps) {
  const params = await searchParams;
  const periodParam = Array.isArray(params.period)
    ? params.period[0]
    : params.period;

  const period: DashboardPeriod =
    DASHBOARD_PERIODS.find((option) => option.value === periodParam)?.value ??
    '7d';

  const dashboard = await getBusinessDashboard(period);
  const summary = dashboard.summary;

  return (
    <div className="flex h-full flex-col">
      <DashboardHeader />

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-6">
        <div>
          <h1 className="text-lg font-semibold text-text-primary">
            Business Overview
          </h1>
          <p className="mt-0.5 text-sm text-text-secondary">
            Track customer conversations, support tickets, AI automation status,
            and store resources.
          </p>
        </div>

        <DashboardPeriodFilter period={period} />
        <DashboardStats summary={summary} />

        <div className="grid items-start gap-4 xl:grid-cols-3">
          <div className="min-w-0 space-y-4 xl:col-span-2">
            <DashboardConversations
              conversations={dashboard.conversations}
              activeTotal={summary.conversations.activeTotal}
            />
            <DashboardActivityList activities={dashboard.activities} />
          </div>

          <div className="min-w-0 space-y-4">
            <DashboardSupportOverview tickets={summary.tickets} />
            <DashboardAutomationStatus
              bot={summary.bot}
              totalProducts={summary.resources.products}
            />
            <DashboardResources resources={summary.resources} />
          </div>
        </div>
      </div>
    </div>
  );
}

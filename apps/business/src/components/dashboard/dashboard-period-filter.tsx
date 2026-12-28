'use client';

import { useRouter } from 'next/navigation';
import { FilterTabs } from '@intellisupport/ui';

import { DASHBOARD_PERIODS, type DashboardPeriod } from '@/sample/dashboard';

interface DashboardPeriodFilterProps {
  period: DashboardPeriod;
  onPeriodChange?: (period: DashboardPeriod) => void;
}

export function DashboardPeriodFilter({
  period,
  onPeriodChange,
}: DashboardPeriodFilterProps) {
  const router = useRouter();

  return (
    <FilterTabs<DashboardPeriod>
      ariaLabel="Dashboard period"
      options={DASHBOARD_PERIODS}
      value={period}
      onValueChange={
        onPeriodChange ??
        ((value) => router.replace(`/?period=${value}`, { scroll: false }))
      }
    />
  );
}

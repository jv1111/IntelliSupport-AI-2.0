import { BusinessHeader } from '@/components/shared/business-header';

export function DashboardHeader() {
  return (
    <BusinessHeader
      breadcrumbs={[{ label: 'Dashboard', current: true, emphasized: true }]}
    />
  );
}

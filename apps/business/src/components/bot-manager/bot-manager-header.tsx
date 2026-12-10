import {
  BusinessHeader,
  type BusinessHeaderBreadcrumb,
} from '@/components/shared/business-header';

export function BotManagerHeader() {
  const breadcrumbs: BusinessHeaderBreadcrumb[] = [
    {
      label: 'Bot Manager',
      current: true,
      emphasized: true,
    },
  ];

  return <BusinessHeader breadcrumbs={breadcrumbs} />;
}

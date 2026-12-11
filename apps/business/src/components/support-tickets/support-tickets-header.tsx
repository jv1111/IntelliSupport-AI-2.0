import { BusinessHeader } from '@/components/shared/business-header';

export function SupportTicketsHeader() {
  return (
    <BusinessHeader
      breadcrumbs={[
        {
          label: 'Support Tickets',
          current: true,
          emphasized: true,
        },
      ]}
    />
  );
}

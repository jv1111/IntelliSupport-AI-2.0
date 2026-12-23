import { BusinessHeader } from '@/components/shared/business-header';

export function ConversationHeader() {
  return (
    <BusinessHeader
      breadcrumbs={[
        {
          label: 'Messages',
          current: true,
          emphasized: true,
        },
      ]}
    />
  );
}

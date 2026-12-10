import { BusinessHeader } from '@/components/shared/business-header';

export function ConversationHeader() {
  return (
    <BusinessHeader
      breadcrumbs={[
        {
          label: 'Conversations',
          current: true,
          emphasized: true,
        },
      ]}
    />
  );
}

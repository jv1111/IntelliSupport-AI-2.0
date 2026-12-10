import { SmallBadge } from '@intellisupport/ui';

import {
  BusinessHeader,
  type BusinessHeaderBreadcrumb,
} from '@/components/shared/business-header';

export type BotManagerHeaderVariant = 'list' | 'create' | 'follow-ups';

export interface BotManagerHeaderProps {
  variant?: BotManagerHeaderVariant;
  productName?: string;
  messageNumber?: number;
}

export function BotManagerHeader({
  variant = 'list',
  productName,
  messageNumber,
}: BotManagerHeaderProps) {
  if (variant === 'list') {
    return (
      <BusinessHeader
        breadcrumbs={[
          {
            label: 'Bot Manager',
            current: true,
            emphasized: true,
          },
        ]}
      />
    );
  }

  const breadcrumbs: BusinessHeaderBreadcrumb[] = [
    {
      label: 'Bot Manager',
      href: '/bot-manager',
    },
  ];

  if (variant === 'create') {
    breadcrumbs.push({
      label: 'Add Instant Chat Reply',
      current: true,
      emphasized: true,
    });

    return <BusinessHeader breadcrumbs={breadcrumbs} />;
  }

  breadcrumbs.push(
    {
      label: 'Add Instant Chat Reply',
      href: '/bot-manager/new',
    },
    {
      label: messageNumber
        ? `Message ${messageNumber} Follow-ups`
        : 'Follow-ups',
      current: true,
      emphasized: true,
    },
  );

  return (
    <BusinessHeader
      breadcrumbs={breadcrumbs}
      leftContent={
        productName ? (
          <SmallBadge variant="muted">{productName}</SmallBadge>
        ) : null
      }
    />
  );
}

'use client';

import { Badge } from '@intellisupport/ui';

import {
  BusinessHeader,
  type BusinessHeaderBreadcrumb,
} from '@/components/shared/business-header';

export type BotManagerHeaderVariant = 'list' | 'editor' | 'follow-ups';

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

  if (variant === 'editor') {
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
      href: '/bot-manager/editor',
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
          <Badge size="small" variant="muted">
            {productName}
          </Badge>
        ) : null
      }
    />
  );
}

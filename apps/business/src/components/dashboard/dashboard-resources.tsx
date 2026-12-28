'use client';

import { useRouter } from 'next/navigation';
import { Button, Card } from '@intellisupport/ui';

import { DashboardSectionHeader } from '@/components/dashboard/dashboard-section-header';
import type { DashboardSummary } from '@/sample/dashboard';

interface DashboardResourcesProps {
  resources: DashboardSummary['resources'];
  onManageProducts?: () => void;
  onManageArticles?: () => void;
}

export function DashboardResources({
  resources,
  onManageProducts,
  onManageArticles,
}: DashboardResourcesProps) {
  const router = useRouter();
  const items = [
    {
      label: 'Total Products',
      value: `${resources.products} Products`,
      action: 'Manage Products',
      onClick: onManageProducts ?? (() => router.push('/products')),
    },
    {
      label: 'Knowledge Articles',
      value: `${resources.articles} Articles`,
      action: 'Manage Articles',
      onClick: onManageArticles ?? (() => router.push('/knowledge')),
    },
  ];

  return (
    <Card variant="panel" className="p-5">
      <DashboardSectionHeader title="Business Resources" />
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {items.map((item) => (
          <Card key={item.label} variant="subtle" className="p-3">
            <p className="text-xs text-text-muted">{item.label}</p>
            <p className="text-lg font-semibold text-text-primary">
              {item.value}
            </p>
            <Button
              variant="outline"
              size="sm"
              fullWidth
              className="mt-2"
              onClick={item.onClick}
            >
              {item.action}
            </Button>
          </Card>
        ))}
      </div>
    </Card>
  );
}

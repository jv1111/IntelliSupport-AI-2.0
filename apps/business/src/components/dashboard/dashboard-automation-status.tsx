'use client';

import { useRouter } from 'next/navigation';
import { Button, Card, Badge } from '@intellisupport/ui';

import { DashboardSectionHeader } from '@/components/dashboard/dashboard-section-header';
import type { DashboardSummary } from '@/sample/dashboard';

interface DashboardAutomationStatusProps {
  bot: DashboardSummary['bot'];
  totalProducts: number;
  onManageBot?: () => void;
  onConfigureBot?: () => void;
}

export function DashboardAutomationStatus({
  bot,
  totalProducts,
  onManageBot,
  onConfigureBot,
}: DashboardAutomationStatusProps) {
  const router = useRouter();
  const openBotManager = () => router.push('/bot-manager');

  return (
    <Card variant="panel" className="p-5">
      <DashboardSectionHeader
        title="AI Automation Status"
        description="AI Support Assistant"
        actionLabel="Manage Bot"
        onAction={onManageBot ?? openBotManager}
      />
      <dl className="mt-3 grid grid-cols-[1fr_auto] gap-y-2 text-sm text-text-primary">
        <dt>AI Support Assistant</dt>
        <dd className="text-right">
          <Badge size="small" variant={bot.enabled ? 'success' : 'muted'}>
            {bot.enabled ? 'Enabled' : 'Disabled'}
          </Badge>
        </dd>
        <dt>Instant Chat Reply</dt>
        <dd className="text-right">
          <Badge size="small" variant={bot.instantReply ? 'success' : 'muted'}>
            {bot.instantReply ? 'Active' : 'Inactive'}
          </Badge>
        </dd>
        <dt>Configured Products</dt>
        <dd className="text-right font-semibold">
          {bot.configuredProducts} / {totalProducts} Products
        </dd>
      </dl>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-text-primary">
          {bot.resolutionRate === null
            ? 'AI auto-resolution rate not tracked'
            : `${bot.resolutionRate}% AI Auto-resolution rate this week`}
        </p>
        <Button size="sm" onClick={onConfigureBot ?? openBotManager}>
          Configure Bot Settings
        </Button>
      </div>
    </Card>
  );
}

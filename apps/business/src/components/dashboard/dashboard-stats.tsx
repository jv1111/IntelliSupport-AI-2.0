'use client';

import { useRouter } from 'next/navigation';
import { Bot, Database, MessageSquare, Ticket } from 'lucide-react';
import { Button, Badge, StatCard } from '@intellisupport/ui';

import type { DashboardSummary } from '@/sample/dashboard';

interface DashboardStatsProps {
  summary: DashboardSummary;
  onStatSelect?: (href: string) => void;
}

export function DashboardStats({ summary, onStatSelect }: DashboardStatsProps) {
  const router = useRouter();
  const { conversations, tickets, bot, resources } = summary;
  const action = (label: string, href: string, Icon: typeof Bot) => (
    <Button
      variant="soft"
      size="icon"
      aria-label={label}
      onClick={() => (onStatSelect ?? router.push)(href)}
    >
      <Icon size={16} aria-hidden="true" />
    </Button>
  );

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="New Conversations"
        value={conversations.total}
        badge={
          <Badge size="small" variant="success">
            {conversations.change}
          </Badge>
        }
        description={`Active: ${conversations.active} · Awaiting Response: ${conversations.awaiting}`}
        trailing={action('Open messages', '/conversations', MessageSquare)}
      />
      <StatCard
        label="Open Support Tickets"
        value={tickets.open}
        badge={
          <Badge size="small" variant="danger">
            {tickets.high} High Priority
          </Badge>
        }
        description={`In progress: ${tickets.inProgress} · Unresolved: ${tickets.unresolved}`}
        trailing={action('Open support tickets', '/support-tickets', Ticket)}
      />
      <StatCard
        label="AI Support Assistant"
        value={bot.enabled ? 'Enabled' : 'Disabled'}
        badge={
          <Badge size="small" variant={bot.enabled ? 'success' : 'muted'}>
            {bot.enabled ? 'Active' : 'Inactive'}
          </Badge>
        }
        description={`${
          bot.resolutionRate === null
            ? 'AI resolution rate not tracked'
            : `${Math.round(bot.resolutionRate)}% instant resolution rate`
        } · Bot Manager`}
        trailing={action('Open bot manager', '/bot-manager', Bot)}
      />
      <StatCard
        label="Resources Overview"
        value={`${resources.products} Products`}
        description={`${resources.articles} Knowledge articles · Active sync`}
        trailing={action('Open products', '/products', Database)}
      />
    </div>
  );
}

import type { SmallBadgeVariant } from '@intellisupport/ui';

export const DASHBOARD_PERIODS = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
  { value: 'all', label: 'All' },
] as const;

export type DashboardPeriod = (typeof DASHBOARD_PERIODS)[number]['value'];

export interface DashboardConversation {
  id: string;
  subject: string;
  customer: string;
  product: string;
  status: string;
  statusVariant: SmallBadgeVariant;
  time: string;
}

export interface DashboardActivity {
  id: string;
  type: 'ticket' | 'message' | 'ai';
  title: string;
  description: string;
  time: string;
}

export interface DashboardSummary {
  conversations: {
    total: number;
    change: string;
    active: number;
    awaiting: number;
    activeTotal: number;
  };
  tickets: {
    open: number;
    inProgress: number;
    unresolved: number;
    high: number;
    medium: number;
    low: number;
  };
  bot: {
    enabled: boolean;
    instantReply: boolean;
    resolutionRate: number | null;
    configuredProducts: number;
  };
  resources: {
    products: number;
    articles: number;
  };
}

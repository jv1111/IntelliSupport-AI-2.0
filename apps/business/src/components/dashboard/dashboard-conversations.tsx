'use client';

import { useRouter } from 'next/navigation';
import { DataTable, Badge, type DataTableColumn } from '@intellisupport/ui';

import { DashboardSectionHeader } from '@/components/dashboard/dashboard-section-header';
import type { DashboardConversation } from '@/sample/dashboard';

interface DashboardConversationsProps {
  conversations: DashboardConversation[];
  activeTotal: number;
  onViewAll?: () => void;
  onSelectConversation?: (id: string) => void;
}

export function DashboardConversations({
  conversations,
  activeTotal,
  onViewAll,
  onSelectConversation,
}: DashboardConversationsProps) {
  const router = useRouter();
  const openMessages = () => router.push('/conversations');
  const columns: DataTableColumn<DashboardConversation>[] = [
    {
      key: 'subject',
      header: 'Subject',
      renderCell: (row) => (
        <button
          type="button"
          className="cursor-pointer text-left hover:text-brand-600"
          onClick={() =>
            onSelectConversation ? onSelectConversation(row.id) : openMessages()
          }
        >
          {row.subject}
        </button>
      ),
    },
    { key: 'customer', header: 'Customer', renderCell: (row) => row.customer },
    { key: 'product', header: 'Product', renderCell: (row) => row.product },
    {
      key: 'status',
      header: 'Status',
      renderCell: (row) => (
        <Badge size="small" variant={row.statusVariant}>
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'time',
      header: 'Updated',
      renderCell: (row) => row.time,
      cellClassName: 'text-right text-text-muted',
    },
  ];

  return (
    <DataTable
      ariaLabel="Customer activity and conversations"
      columns={columns}
      rows={conversations}
      getRowKey={(row) => row.id}
      tableClassName="min-w-160 text-sm text-text-primary"
      hideColumnHeaders
      emptyState="No conversations yet."
      header={
        <div className="p-5">
          <DashboardSectionHeader
            title="Customer Activity & Conversations"
            description="Recent Customer Conversations"
            actionLabel="View All Conversations"
            onAction={onViewAll ?? openMessages}
          />
        </div>
      }
      footer={
        <p className="px-5 py-4 text-xs text-text-muted">
          Showing {conversations.length} of {activeTotal} active customer
          conversations.
        </p>
      }
    />
  );
}

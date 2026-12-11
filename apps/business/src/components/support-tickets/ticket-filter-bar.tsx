'use client';

import { Download } from 'lucide-react';

import {
  Button,
  SearchInput,
  Select,
  type SelectOption,
} from '@intellisupport/ui';

import {
  supportTicketPriorityOptions,
  supportTicketStatusOptions,
  type SupportTicketPriority,
  type SupportTicketStatus,
} from '@/sample/support-tickets';

export type TicketStatusFilter = 'all' | SupportTicketStatus;
export type TicketPriorityFilter = 'all' | SupportTicketPriority;
export type TicketSort = 'latest' | 'oldest' | 'priority';

const STATUS_FILTER_OPTIONS: readonly SelectOption<TicketStatusFilter>[] = [
  { value: 'all', label: 'All statuses' },
  ...supportTicketStatusOptions,
];

const PRIORITY_FILTER_OPTIONS: readonly SelectOption<TicketPriorityFilter>[] = [
  { value: 'all', label: 'All priorities' },
  ...supportTicketPriorityOptions,
];

const SORT_OPTIONS: readonly SelectOption<TicketSort>[] = [
  { value: 'latest', label: 'Latest update' },
  { value: 'oldest', label: 'Oldest update' },
  { value: 'priority', label: 'Highest priority' },
];

interface TicketFilterBarProps {
  search: string;
  status: TicketStatusFilter;
  priority: TicketPriorityFilter;
  sort: TicketSort;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: TicketStatusFilter) => void;
  onPriorityChange: (value: TicketPriorityFilter) => void;
  onSortChange: (value: TicketSort) => void;
  onExport: () => void;
}

export function TicketFilterBar({
  search,
  status,
  priority,
  sort,
  onSearchChange,
  onStatusChange,
  onPriorityChange,
  onSortChange,
  onExport,
}: TicketFilterBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <SearchInput
        size="sm"
        aria-label="Search support tickets"
        placeholder="Search ticket ID, subject, or related product..."
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        containerClassName="min-w-56 flex-1 basis-64"
        className="text-xs"
      />

      <Select
        ariaLabel="Filter by status"
        className="w-40"
        options={STATUS_FILTER_OPTIONS}
        value={status}
        onValueChange={onStatusChange}
      />

      <Select
        ariaLabel="Filter by priority"
        className="w-40"
        options={PRIORITY_FILTER_OPTIONS}
        value={priority}
        onValueChange={onPriorityChange}
      />

      <Select
        ariaLabel="Sort tickets"
        className="w-44"
        options={SORT_OPTIONS}
        value={sort}
        onValueChange={onSortChange}
      />

      <Button
        variant="outline"
        size="sm"
        className="h-10 rounded-xl"
        leftIcon={<Download size={15} />}
        onClick={onExport}
      >
        Export
      </Button>
    </div>
  );
}

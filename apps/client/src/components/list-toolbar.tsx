'use client';

import type { ReactNode } from 'react';
import { SearchInput } from '@intellisupport/ui';

export interface ListToolbarProps {
  searchLabel: string;
  searchPlaceholder: string;
  query: string;
  onQueryChange: (query: string) => void;
  children: ReactNode;
}

export function ListToolbar({
  searchLabel,
  searchPlaceholder,
  query,
  onQueryChange,
  children,
}: ListToolbarProps) {
  return (
    <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <SearchInput
        size="sm"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        placeholder={searchPlaceholder}
        aria-label={searchLabel}
        containerClassName="w-full lg:max-w-sm"
      />

      {children}
    </div>
  );
}

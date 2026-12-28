'use client';

import type { Key, ReactNode } from 'react';
import { Card } from './card';

export interface DataTableColumn<T> {
  key: string;
  header: ReactNode;
  renderCell: (row: T) => ReactNode;
  headerClassName?: string;
  cellClassName?: string;
}

export interface DataTableProps<T> {
  ariaLabel: string;
  columns: readonly DataTableColumn<T>[];
  rows: readonly T[];
  getRowKey: (row: T) => Key;
  getRowClassName?: (row: T) => string | undefined;
  className?: string;
  tableClassName?: string;
  emptyState?: ReactNode;
  footer?: ReactNode;
  header?: ReactNode;
  hideColumnHeaders?: boolean;
}

export function DataTable<T>({
  ariaLabel,
  columns,
  rows,
  getRowKey,
  getRowClassName,
  className,
  tableClassName,
  emptyState,
  footer,
  header,
  hideColumnHeaders = false,
}: DataTableProps<T>) {
  return (
    <Card
      variant="compact"
      role="region"
      aria-label={ariaLabel}
      className={['overflow-hidden', className].filter(Boolean).join(' ')}
    >
      {header}
      <div className="overflow-x-auto">
        <table
          className={['w-full border-collapse text-left', tableClassName]
            .filter(Boolean)
            .join(' ')}
        >
          <thead
            className={hideColumnHeaders ? 'sr-only' : 'bg-surface-subtle'}
          >
            <tr className="border-b border-border">
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={[
                    'px-5 py-3.5 text-xs font-semibold tracking-wide text-text-muted uppercase',
                    column.headerClassName,
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length > 0
              ? rows.map((row) => (
                  <tr
                    key={getRowKey(row)}
                    className={[
                      'border-b border-border-subtle last:border-b-0',
                      getRowClassName?.(row),
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    {columns.map((column) => (
                      <td
                        key={column.key}
                        className={['px-5 py-4', column.cellClassName]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        {column.renderCell(row)}
                      </td>
                    ))}
                  </tr>
                ))
              : emptyState !== undefined && (
                  <tr>
                    <td
                      colSpan={columns.length}
                      className="px-5 py-10 text-center text-sm text-text-secondary"
                    >
                      {emptyState}
                    </td>
                  </tr>
                )}
          </tbody>
        </table>
      </div>

      {footer && <div className="border-t border-border-subtle">{footer}</div>}
    </Card>
  );
}

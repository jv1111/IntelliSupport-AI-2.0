import { Fragment, type ReactNode } from 'react';
import Link from 'next/link';
import { Bell } from 'lucide-react';

import { Button } from '@intellisupport/ui';

export interface BusinessHeaderBreadcrumb {
  label: string;
  href?: string;
  current?: boolean;
  emphasized?: boolean;
  truncate?: boolean;
}

interface BusinessHeaderProps {
  breadcrumbs: BusinessHeaderBreadcrumb[];
  leftContent?: ReactNode;
  actions?: ReactNode;
}

export function BusinessHeader({
  breadcrumbs,
  leftContent,
  actions,
}: BusinessHeaderProps) {
  return (
    <header className="ui-divider-border-b flex min-h-16 shrink-0 flex-nowrap items-center justify-between gap-3 bg-surface px-6 py-2.5">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <nav aria-label="Breadcrumb" className="mr-2 min-w-0 shrink-0 text-sm">
          <ol className="flex min-w-0 list-none items-center gap-1.5 text-text-muted">
            <li className="shrink-0">Workspace</li>

            {breadcrumbs.map((breadcrumb, index) => (
              <Fragment key={`${index}-${breadcrumb.label}`}>
                <li aria-hidden="true">/</li>
                <li
                  aria-current={breadcrumb.current ? 'page' : undefined}
                  className={[
                    'min-w-0',
                    breadcrumb.emphasized
                      ? 'font-medium text-text-primary'
                      : 'shrink-0',
                    breadcrumb.truncate ? 'truncate' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  {breadcrumb.href ? (
                    <Link
                      href={breadcrumb.href}
                      className="transition-colors hover:text-text-primary"
                    >
                      {breadcrumb.label}
                    </Link>
                  ) : (
                    breadcrumb.label
                  )}
                </li>
              </Fragment>
            ))}
          </ol>
        </nav>

        {leftContent}
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-3">
        {actions}

        <Button variant="ghost" size="icon" aria-label="Notifications">
          <Bell size={18} aria-hidden="true" />
        </Button>
      </div>
    </header>
  );
}

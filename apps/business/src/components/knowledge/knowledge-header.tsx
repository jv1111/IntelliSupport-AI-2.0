import { Bell } from 'lucide-react';

import { Button } from '@intellisupport/ui';

export function KnowledgeHeader() {
  return (
    <header className="ui-divider-border-b flex min-h-16 shrink-0 items-center justify-between gap-3 bg-surface px-4 py-2.5">
      <nav aria-label="Breadcrumb" className="shrink-0 text-xs">
        <ol className="flex list-none items-center gap-2 text-text-muted">
          <li>Workspace</li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="font-semibold text-text-primary">
            Knowledge
          </li>
        </ol>
      </nav>

      <Button variant="ghost" size="icon" aria-label="Notifications">
        <Bell size={16} aria-hidden="true" />
      </Button>
    </header>
  );
}

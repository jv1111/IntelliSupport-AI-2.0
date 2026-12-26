import { Info } from 'lucide-react';

import { Card } from '@intellisupport/ui';

export function ClosedTicketNotice() {
  return (
    <div className="ui-divider-border-t p-3 sm:p-4">
      <Card
        variant="subtle"
        className="flex items-center gap-2.5 px-3 py-3 text-sm text-text-secondary"
      >
        <Info size={16} aria-hidden="true" className="shrink-0" />
        <p>This ticket is closed. Use the Open action above to reopen it.</p>
      </Card>
    </div>
  );
}

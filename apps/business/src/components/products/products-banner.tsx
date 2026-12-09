import { Package } from 'lucide-react';
import { Card } from '@intellisupport/ui/card';

export function ProductsBanner() {
  return (
    <Card
      variant="compact"
      role="region"
      aria-label="Products overview"
      className="flex items-center gap-4 p-5 shadow-sm"
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
        <Package size={20} aria-hidden="true" />
      </span>

      <div className="min-w-0">
        <h1 className="text-lg font-semibold text-text-primary">
          Your Products
        </h1>
        <p className="mt-0.5 text-sm text-text-secondary">
          Manage the products and services listed in your store, and keep an eye
          on the ones that need attention.
        </p>
      </div>
    </Card>
  );
}

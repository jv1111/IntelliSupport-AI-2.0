'use client';

import { BusinessHeader } from '@/components/shared/business-header';

export function SampleHeader() {
  return (
    <BusinessHeader
      breadcrumbs={[{ label: 'Samples', current: true, emphasized: true }]}
    />
  );
}

import { BusinessHeader } from '@/components/shared/business-header';

export interface ProFeatureHeaderProps {
  label: string;
}

export function ProFeatureHeader({ label }: ProFeatureHeaderProps) {
  return (
    <BusinessHeader
      breadcrumbs={[{ label, current: true, emphasized: true }]}
    />
  );
}

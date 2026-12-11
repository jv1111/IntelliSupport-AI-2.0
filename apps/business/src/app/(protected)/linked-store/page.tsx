'use client';

import { Receipt, Sparkles, Store } from 'lucide-react';

import { Card } from '@intellisupport/ui';

import { ProFeatureHeader } from '@/components/pro-feature/pro-feature-header';
import { ProFeatureHeading } from '@/components/pro-feature/pro-feature-heading';
import { ProFeatureHighlight } from '@/components/pro-feature/pro-feature-highlight';
import { ProFeatureWaitlist } from '@/components/pro-feature/pro-feature-waitlist';
import { proFeaturePreview } from '@/sample/pro-features';

export default function LinkedStorePage() {
  return (
    <div className="flex h-full flex-col">
      <ProFeatureHeader label="Linked Store" />

      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-8">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
          <ProFeatureHeading
            level="page"
            icon={<Sparkles size={12} aria-hidden="true" />}
            {...proFeaturePreview.pageHeading}
          />

          <Card variant="promo" className="flex flex-col gap-8 p-8">
            <ProFeatureHeading
              level="section"
              {...proFeaturePreview.sectionHeading}
            />

            <div className="grid gap-8 md:grid-cols-2 md:divide-x md:divide-border-subtle">
              <ProFeatureHighlight
                icon={<Store size={36} />}
                {...proFeaturePreview.storefronts}
              />
              <ProFeatureHighlight
                icon={<Receipt size={36} />}
                {...proFeaturePreview.billing}
              />
            </div>

            <ProFeatureWaitlist {...proFeaturePreview.waitlist} />
          </Card>
        </div>
      </div>
    </div>
  );
}

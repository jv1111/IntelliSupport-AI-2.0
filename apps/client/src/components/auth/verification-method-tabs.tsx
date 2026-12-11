'use client';

import { Mail, Phone } from 'lucide-react';

import { Button } from '@intellisupport/ui';

export type VerificationMethod = 'phone' | 'email';

interface VerificationMethodTabsProps {
  method: VerificationMethod;
  onMethodChange: (method: VerificationMethod) => void;
}

export function VerificationMethodTabs({
  method,
  onMethodChange,
}: VerificationMethodTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Verification method"
      className="mb-6 grid grid-cols-2 gap-1.5 rounded-xl border border-border bg-surface-muted p-1.5"
    >
      <Button
        variant="tab"
        size="tab"
        active={method === 'phone'}
        role="tab"
        aria-selected={method === 'phone'}
        leftIcon={<Phone size={15} aria-hidden="true" />}
        onClick={() => onMethodChange('phone')}
      >
        Verify with phone
      </Button>

      <Button
        variant="tab"
        size="tab"
        active={method === 'email'}
        role="tab"
        aria-selected={method === 'email'}
        leftIcon={<Mail size={15} aria-hidden="true" />}
        onClick={() => onMethodChange('email')}
      >
        Verify with email
      </Button>
    </div>
  );
}

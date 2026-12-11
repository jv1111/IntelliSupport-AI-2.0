'use client';

import type { SubmitEventHandler } from 'react';
import { ArrowRight, Mail, Phone } from 'lucide-react';

import { Button, Input } from '@intellisupport/ui';

import type { VerificationMethod } from './verification-method-tabs';

interface ForgotPasswordFormProps {
  method: VerificationMethod;
  email: string;
  phone: string;
  onEmailChange: (value: string) => void;
  onPhoneChange: (value: string) => void;
  onSubmit: SubmitEventHandler<HTMLFormElement>;
  isSubmitting?: boolean;
  errorMessage?: string;
}

export function ForgotPasswordForm({
  method,
  email,
  phone,
  onEmailChange,
  onPhoneChange,
  onSubmit,
  isSubmitting = false,
  errorMessage,
}: ForgotPasswordFormProps) {
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      {method === 'email' ? (
        <Input
          id="forgot-password-email"
          name="email"
          label="Email address"
          type="email"
          value={email}
          onChange={(event) => onEmailChange(event.target.value)}
          placeholder="Enter your email address"
          autoComplete="email"
          required
          leadingIcon={<Mail size={16} className="text-text-subtle" />}
        />
      ) : (
        <Input
          id="forgot-password-phone"
          name="phone"
          label="Phone number"
          type="tel"
          value={phone}
          onChange={(event) => onPhoneChange(event.target.value)}
          placeholder="Enter your phone number"
          autoComplete="tel"
          required
          leadingIcon={<Phone size={16} className="text-text-subtle" />}
        />
      )}

      {errorMessage ? (
        <p
          role="alert"
          className="rounded-lg border border-feedback-danger/30 bg-feedback-danger/10 px-3 py-2 text-sm text-feedback-danger-strong"
        >
          {errorMessage}
        </p>
      ) : null}

      <Button
        type="submit"
        variant="primary"
        fullWidth
        className="mt-1"
        disabled={isSubmitting}
        rightIcon={<ArrowRight size={16} aria-hidden="true" />}
      >
        <span>{isSubmitting ? 'Sending...' : 'Continue'}</span>
      </Button>
    </form>
  );
}

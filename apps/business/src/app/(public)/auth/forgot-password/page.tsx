'use client';

import Link from 'next/link';
import { useState, type SubmitEvent } from 'react';
import { ArrowLeft, ArrowRight, Mail, Phone, Sparkles } from 'lucide-react';
import { Brand, Button, Card, Input } from '@intellisupport/ui';

type VerificationMethod = 'phone' | 'email';

export default function ForgotPasswordPage() {
  const [method, setMethod] = useState<VerificationMethod>('email');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
  };

  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-canvas px-6 py-12 font-[var(--font-geist-sans),Arial,Helvetica,sans-serif] text-text-primary max-sm:px-4 max-sm:py-8">
      <div className="mb-8 flex justify-center">
        <Brand
          icon={
            <Sparkles
              size={20}
              className="text-text-inverse"
              aria-hidden="true"
            />
          }
        />
      </div>

      <Card className="w-full max-w-110 p-10 shadow-auth-card max-sm:px-5 max-sm:py-7">
        <div className="mb-7 text-center">
          <h1 className="mb-2 bg-linear-to-r from-text-primary via-brand-800 to-brand-600 bg-clip-text text-auth-title leading-[1.2] font-bold tracking-[-0.02em] text-transparent">
            Forgot password
          </h1>

          <p className="text-sm leading-[1.6] text-text-muted">
            Choose how you want to verify your account to reset your password.
          </p>
        </div>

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
            onClick={() => setMethod('phone')}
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
            onClick={() => setMethod('email')}
          >
            Verify with email
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {method === 'email' ? (
            <Input
              id="forgot-password-email"
              label="Email address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              autoComplete="email"
              leadingIcon={<Mail size={16} className="text-text-subtle" />}
            />
          ) : (
            <Input
              id="forgot-password-phone"
              label="Phone number"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Enter your phone number"
              autoComplete="tel"
              leadingIcon={<Phone size={16} className="text-text-subtle" />}
            />
          )}

          <Button
            type="submit"
            variant="primary"
            fullWidth
            className="mt-1"
            rightIcon={<ArrowRight size={16} aria-hidden="true" />}
          >
            <span>Continue</span>
          </Button>
        </form>

        <div className="mt-6 text-center">
          <Link
            href="/auth"
            className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-brand-600 no-underline transition-colors duration-150 ease-in hover:text-brand-700 hover:underline"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Back to sign in</span>
          </Link>
        </div>
      </Card>
    </main>
  );
}

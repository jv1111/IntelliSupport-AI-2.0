'use client';

import Link from 'next/link';
import { useState, type SubmitEventHandler } from 'react';
import { ArrowLeft, Sparkles } from 'lucide-react';

import { Brand, Card } from '@intellisupport/ui';

import { AuthHeader } from '@/components/auth/auth-header';
import { ForgotPasswordForm } from '@/components/auth/forgot-password-form';
import {
  VerificationMethodTabs,
  type VerificationMethod,
} from '@/components/auth/verification-method-tabs';

export default function ForgotPasswordPage() {
  const [method, setMethod] = useState<VerificationMethod>('email');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  const handleSubmit: SubmitEventHandler<HTMLFormElement> = (event) => {
    event.preventDefault();
  };

  return (
    <main className="flex min-h-svh w-full items-center justify-center px-4 py-12 text-text-primary">
      <Card className="w-full max-w-md p-7 shadow-auth-card sm:p-10">
        <div className="mb-8 flex justify-center">
          <Brand
            icon={
              <Sparkles
                size={19}
                className="text-text-inverse"
                aria-hidden="true"
              />
            }
            tagline="CLIENT PORTAL"
          />
        </div>

        <AuthHeader
          title="Forgot password"
          description="Choose how you want to verify your account to reset your password."
        />

        <VerificationMethodTabs method={method} onMethodChange={setMethod} />

        <ForgotPasswordForm
          method={method}
          email={email}
          phone={phone}
          onEmailChange={setEmail}
          onPhoneChange={setPhone}
          onSubmit={handleSubmit}
        />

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

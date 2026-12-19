import Link from 'next/link';
import { ArrowLeft, Lock, Sparkles } from 'lucide-react';

import { Brand, Card } from '@intellisupport/ui';

import { ResetPasswordForm } from '@/components/auth/reset-password-form';
import { resetBusinessPassword } from '@/services/auth/password-recovery';

interface ResetPasswordPageProps {
  params: Promise<{
    token: string;
  }>;
}

export default async function ResetPasswordPage({
  params,
}: ResetPasswordPageProps) {
  const { token } = await params;

  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center px-6 py-12 font-sans text-text-primary max-sm:px-4 max-sm:py-8">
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
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <Lock size={21} aria-hidden="true" />
          </div>

          <h1 className="mb-2 bg-linear-to-r from-text-primary via-brand-800 to-brand-600 bg-clip-text text-auth-title leading-tight font-bold tracking-tight text-transparent">
            Reset password
          </h1>

          <p className="text-sm leading-relaxed text-text-muted">
            Choose a new password for your business account.
          </p>
        </div>

        <ResetPasswordForm
          token={token}
          onResetPassword={resetBusinessPassword}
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

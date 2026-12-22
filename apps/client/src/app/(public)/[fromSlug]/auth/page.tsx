import { Suspense } from 'react';

import { AuthPage } from '@/components/auth/auth-page';
import { loginClientAccount } from '@/services/auth/login-client';
import { registerClientAccount } from '@/services/auth/register-client';
import { googleLoginClientAccount } from '@/services/auth/google-login';
import { completeGoogleOnboardingClientAccount } from '@/services/auth/complete-google-onboarding';

type StoreAuthPageProps = {
  params: Promise<{ fromSlug: string }>;
};

export default async function StoreAuthPage({ params }: StoreAuthPageProps) {
  const { fromSlug } = await params;

  return (
    <Suspense fallback={<main className="min-h-svh" />}>
      <AuthPage
        fromSlug={fromSlug}
        onLogin={loginClientAccount}
        onRegister={registerClientAccount}
        onGoogleLogin={googleLoginClientAccount}
        onCompleteGoogleOnboarding={completeGoogleOnboardingClientAccount}
      />
    </Suspense>
  );
}

export const instant = false;

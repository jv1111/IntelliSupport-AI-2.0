import { Suspense } from 'react';

import { AuthPage } from '@/components/auth/auth-page';
import { loginClientAccount } from '@/services/auth/login-client';
import { registerClientAccount } from '@/services/auth/register-client';
import { googleLoginClientAccount } from '@/services/auth/google-login';
import { completeGoogleOnboardingClientAccount } from '@/services/auth/complete-google-onboarding';

export default function ClientAuthPage() {
  return (
    <Suspense fallback={<main className="min-h-svh" />}>
      <AuthPage
        onLogin={loginClientAccount}
        onRegister={registerClientAccount}
        onGoogleLogin={googleLoginClientAccount}
        onCompleteGoogleOnboarding={completeGoogleOnboardingClientAccount}
      />
    </Suspense>
  );
}

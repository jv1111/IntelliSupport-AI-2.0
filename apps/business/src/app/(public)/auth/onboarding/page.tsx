import { redirect } from 'next/navigation';

import { GoogleOnboardingForm } from '@/components/auth/google-onboarding-form';
import { completeGoogleOnboardingBusinessAccount } from '@/services/auth/complete-google-onboarding';
import { getGoogleOnboardingSession } from '@/services/auth/get-google-onboarding-session';

export const instant = false;

export default async function GoogleOnboardingPage() {
  const hasOnboardingSession = await getGoogleOnboardingSession();

  if (!hasOnboardingSession) {
    redirect('/auth');
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface px-4 py-12">
      <GoogleOnboardingForm
        onSubmit={completeGoogleOnboardingBusinessAccount}
      />
    </main>
  );
}

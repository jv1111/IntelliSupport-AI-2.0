import { getBusinessSessionData } from '@/services/auth/get-business-session';

export async function getGoogleOnboardingSession(): Promise<boolean> {
  const result = await getBusinessSessionData(false, true);

  if (!result || !result.success || !result.response.ok) {
    return false;
  }

  if (result.payload.errors?.length) {
    return false;
  }

  return result.payload.data?.myGoogleOnboarding === true;
}

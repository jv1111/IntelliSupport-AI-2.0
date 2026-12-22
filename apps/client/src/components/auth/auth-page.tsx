'use client';

import { useState, type SubmitEventHandler } from 'react';
import Script from 'next/script';
import { useRouter, useSearchParams } from 'next/navigation';

import { AuthForm } from './auth-form';
import type {
  ClientAuthActionResult,
  ClientAuthInput,
  ClientGoogleAuthActionResult,
  CompleteGoogleClientOnboardingInput,
} from '@/services/auth/types';

type AuthMode = 'signin' | 'signup';

interface GoogleCodeResponse {
  code?: string;
  error?: string;
}

interface GoogleCodeClient {
  requestCode: () => void;
}

interface GoogleCodeClientConfig {
  client_id: string;
  scope: string;
  ux_mode: 'popup';
  prompt?: 'none' | 'consent' | 'select_account';
  callback: (response: GoogleCodeResponse) => void;
  error_callback: (error: { type: string }) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initCodeClient: (config: GoogleCodeClientConfig) => GoogleCodeClient;
        };
      };
    };
  }
}

function getAuthDestination(
  returnTo: string | null,
  fromSlug?: string,
): string {
  if (fromSlug && fromSlug !== '.' && fromSlug !== '..') {
    return `/store/${encodeURIComponent(fromSlug)}`;
  }

  if (
    !returnTo ||
    !returnTo.startsWith('/') ||
    returnTo.startsWith('//') ||
    returnTo.includes('\\')
  ) {
    return '/';
  }

  const isAllowed =
    returnTo.startsWith('/store/') ||
    ['/conversations', '/tickets', '/saved-products-services'].some(
      (path) =>
        returnTo === path ||
        returnTo.startsWith(`${path}/`) ||
        returnTo.startsWith(`${path}?`),
    );

  return isAllowed ? returnTo : '/';
}

interface AuthPageProps {
  fromSlug?: string;
  onLogin: (input: ClientAuthInput) => Promise<ClientAuthActionResult>;
  onRegister: (input: ClientAuthInput) => Promise<ClientAuthActionResult>;
  onGoogleLogin: (code: string) => Promise<ClientGoogleAuthActionResult>;
  onCompleteGoogleOnboarding: (
    input: CompleteGoogleClientOnboardingInput,
  ) => Promise<ClientAuthActionResult>;
}

export function AuthPage({
  fromSlug,
  onLogin,
  onRegister,
  onGoogleLogin,
  onCompleteGoogleOnboarding,
}: AuthPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [googleErrorMessage, setGoogleErrorMessage] = useState('');
  const [isGoogleSigningIn, setIsGoogleSigningIn] = useState(false);
  const [showGoogleOnboarding, setShowGoogleOnboarding] = useState(false);

  const mode: AuthMode =
    searchParams.get('mode') === 'signup' ? 'signup' : 'signin';

  const getDestination = () =>
    getAuthDestination(searchParams.get('returnTo'), fromSlug);

  const handleModeChange = (nextMode: AuthMode) => {
    setErrorMessage('');
    setGoogleErrorMessage('');

    const params = new URLSearchParams(searchParams.toString());
    params.set('mode', nextMode);

    const authPath = fromSlug
      ? `/${encodeURIComponent(fromSlug)}/auth`
      : '/auth';

    router.replace(`${authPath}?${params.toString()}`, { scroll: false });
  };

  const handleSignUpSubmit = async (values: ClientAuthInput) => {
    const registerResult = await onRegister(values);

    if (!registerResult.success) {
      throw new Error(registerResult.message);
    }

    const loginResult = await onLogin(values);

    if (!loginResult.success) {
      throw new Error(loginResult.message);
    }

    window.location.replace(getDestination());
  };

  const handleSignInSubmit: SubmitEventHandler<HTMLFormElement> = async (
    event,
  ) => {
    event.preventDefault();
    setErrorMessage('');

    try {
      const result = await onLogin({ username, password });

      if (!result.success) {
        setErrorMessage(result.message);
        return;
      }

      setPassword('');
      window.location.replace(getDestination());
    } catch {
      setErrorMessage('Unable to complete login. Please try again.');
    }
  };

  const handleGoogleAuth = () => {
    setGoogleErrorMessage('');

    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    const googleOAuth = window.google?.accounts?.oauth2;

    if (!clientId || !googleOAuth) {
      setGoogleErrorMessage(
        'Google sign-in is unavailable. Please try again later.',
      );
      return;
    }

    setIsGoogleSigningIn(true);

    try {
      const client = googleOAuth.initCodeClient({
        client_id: clientId,
        scope: 'openid email profile',
        ux_mode: 'popup',
        prompt: 'select_account',
        callback: async (response) => {
          if (!response.code) {
            setGoogleErrorMessage(
              'Google sign-in could not be completed. Please try again.',
            );
            setIsGoogleSigningIn(false);
            return;
          }

          try {
            const result = await onGoogleLogin(response.code);

            if (!result.success) {
              setGoogleErrorMessage(result.message);
              return;
            }

            if (result.requiresOnboarding) {
              setShowGoogleOnboarding(true);
              return;
            }

            window.location.replace(getDestination());
          } catch {
            setGoogleErrorMessage(
              'Unable to complete Google sign-in. Please try again.',
            );
          } finally {
            setIsGoogleSigningIn(false);
          }
        },
        error_callback: () => {
          setGoogleErrorMessage(
            'Google sign-in was cancelled or could not be completed.',
          );
          setIsGoogleSigningIn(false);
        },
      });

      client.requestCode();
    } catch {
      setGoogleErrorMessage('Unable to open Google sign-in. Please try again.');
      setIsGoogleSigningIn(false);
    }
  };

  const handleGoogleOnboardingSubmit = async (
    input: CompleteGoogleClientOnboardingInput,
  ) => {
    const result = await onCompleteGoogleOnboarding(input);

    if (!result.success) {
      throw new Error(result.message);
    }

    window.location.replace(getDestination());
  };

  return (
    <>
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
      />

      <AuthForm
        mode={mode}
        username={username}
        password={password}
        errorMessage={errorMessage}
        googleErrorMessage={googleErrorMessage}
        isGoogleSigningIn={isGoogleSigningIn}
        showGoogleOnboarding={showGoogleOnboarding}
        onModeChange={handleModeChange}
        onUsernameChange={setUsername}
        onPasswordChange={setPassword}
        onSignInSubmit={handleSignInSubmit}
        onSignUpSubmit={handleSignUpSubmit}
        onGoogleAuth={handleGoogleAuth}
        onGoogleOnboardingSubmit={handleGoogleOnboardingSubmit}
      />
    </>
  );
}

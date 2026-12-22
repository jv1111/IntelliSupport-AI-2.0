'use client';

import type { SubmitEventHandler } from 'react';
import Link from 'next/link';
import { Sparkles } from 'lucide-react';

import { Brand, Button, Card, Divider, ErrorMessage } from '@intellisupport/ui';

import type {
  ClientAuthInput,
  CompleteGoogleClientOnboardingInput,
} from '@/services/auth/types';

import { GoogleOnboardingForm } from './google-onboarding-form';
import { SignInForm } from './sign-in-form';
import { SignUpForm } from './sign-up-form';

type AuthMode = 'signin' | 'signup';

interface AuthFormProps {
  mode: AuthMode;
  username: string;
  password: string;
  errorMessage: string;
  googleErrorMessage: string;
  isGoogleSigningIn: boolean;
  showGoogleOnboarding: boolean;
  onModeChange: (mode: AuthMode) => void;
  onUsernameChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSignInSubmit: SubmitEventHandler<HTMLFormElement>;
  onSignUpSubmit: (values: ClientAuthInput) => void | Promise<void>;
  onGoogleAuth: () => void;
  onGoogleOnboardingSubmit: (
    input: CompleteGoogleClientOnboardingInput,
  ) => void | Promise<void>;
}

export function AuthForm({
  mode,
  username,
  password,
  errorMessage,
  googleErrorMessage,
  isGoogleSigningIn,
  showGoogleOnboarding,
  onModeChange,
  onUsernameChange,
  onPasswordChange,
  onSignInSubmit,
  onSignUpSubmit,
  onGoogleAuth,
  onGoogleOnboardingSubmit,
}: AuthFormProps) {
  const isSignIn = mode === 'signin';

  return (
    <main className="flex min-h-svh w-full items-center justify-center px-4 py-12 text-text-primary">
      <div className="w-full max-w-md">
        <Card className="w-full p-7 shadow-auth-card sm:p-10">
          <div className="mb-8 flex flex-col items-center text-center">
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

            <h1 className="mt-8 bg-linear-to-r from-text-primary via-brand-800 to-brand-600 bg-clip-text text-auth-title leading-tight font-bold tracking-tight text-transparent">
              {showGoogleOnboarding
                ? 'Complete your account'
                : isSignIn
                  ? 'Sign in to your account'
                  : 'Create your account'}
            </h1>

            <p className="mt-2 max-w-xs text-sm leading-relaxed text-text-muted">
              {showGoogleOnboarding
                ? 'Choose a username to finish setting up your IntelliSupport client account.'
                : isSignIn
                  ? 'Sign in to continue to your IntelliSupport account.'
                  : 'Get started with your IntelliSupport client account.'}
            </p>
          </div>

          {showGoogleOnboarding ? (
            <GoogleOnboardingForm onSubmit={onGoogleOnboardingSubmit} />
          ) : (
            <>
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="mb-7 grid grid-cols-2 gap-1.5 rounded-xl border border-border bg-surface-muted p-1.5"
              >
                <Button
                  variant="tab"
                  size="tab"
                  active={isSignIn}
                  role="tab"
                  aria-selected={isSignIn}
                  onClick={() => onModeChange('signin')}
                >
                  Sign In
                </Button>

                <Button
                  variant="tab"
                  size="tab"
                  active={!isSignIn}
                  role="tab"
                  aria-selected={!isSignIn}
                  onClick={() => onModeChange('signup')}
                >
                  Sign Up
                </Button>
              </div>

              <Button
                type="button"
                variant="outline"
                fullWidth
                onClick={onGoogleAuth}
                disabled={isGoogleSigningIn}
                leftIcon={
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      className="fill-google-blue"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.54-1.14 2.85-2.4 3.72v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.22z"
                    />
                    <path
                      className="fill-google-green"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      className="fill-google-yellow"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                    />
                    <path
                      className="fill-google-red"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                    />
                  </svg>
                }
              >
                {isGoogleSigningIn
                  ? 'Signing in with Google...'
                  : 'Continue with Google'}
              </Button>

              <ErrorMessage
                message={googleErrorMessage}
                variant="banner"
                className="mt-3"
              />

              <div className="my-6 flex items-center gap-3.5 text-xs text-text-subtle">
                <Divider className="flex-1" />
                <span>or continue with credentials</span>
                <Divider className="flex-1" />
              </div>

              {isSignIn ? (
                <SignInForm
                  username={username}
                  password={password}
                  onUsernameChange={onUsernameChange}
                  onPasswordChange={onPasswordChange}
                  onSignInSubmit={onSignInSubmit}
                  errorMessage={errorMessage}
                  forgotPasswordLink={
                    <Link
                      href="/auth/forgot-password"
                      className="text-xs font-medium text-brand-600 no-underline transition-colors duration-150 ease-in hover:text-brand-700 hover:underline"
                    >
                      Forgot password?
                    </Link>
                  }
                />
              ) : (
                <SignUpForm onSubmit={onSignUpSubmit} />
              )}
            </>
          )}
        </Card>
      </div>
    </main>
  );
}

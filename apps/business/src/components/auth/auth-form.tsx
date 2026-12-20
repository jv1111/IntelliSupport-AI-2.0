'use client';

import type { ReactNode, SubmitEventHandler } from 'react';

import type { SignUpValues } from '@intellisupport/validations/auth';

import { Button, Card, Divider } from '@intellisupport/ui';

import { SignInForm } from './sign-in-form';
import { SignUpForm } from './sign-up-form';

export type AuthMode = 'signin' | 'signup';

export interface AuthFormProps {
  mode: AuthMode;
  username: string;
  password: string;
  onModeChange: (mode: AuthMode) => void;
  onUsernameChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSignInSubmit: SubmitEventHandler<HTMLFormElement>;
  isSigningIn?: boolean;
  onSignUpSubmit?: (values: SignUpValues) => void | Promise<void>;
  onGoogleAuth?: () => void;
  isGoogleAuthLoading?: boolean;
  googleErrorMessage?: string;
  forgotPasswordLink?: ReactNode;
  successMessage?: string;
  errorMessage?: string;
}

export function AuthForm({
  mode,
  username,
  password,
  onModeChange,
  onUsernameChange,
  onPasswordChange,
  onSignInSubmit,
  isSigningIn = false,
  onSignUpSubmit,
  onGoogleAuth,
  isGoogleAuthLoading = false,
  googleErrorMessage,
  forgotPasswordLink,
  successMessage,
  errorMessage,
}: AuthFormProps) {
  return (
    <section
      aria-label="Authentication form"
      className="flex items-center justify-center px-6 py-12 max-sm:px-4 max-sm:py-8"
    >
      <Card className="w-full max-w-110 p-10 shadow-auth-card max-sm:px-5 max-sm:py-7">
        <div
          role="tablist"
          aria-label="Authentication mode"
          className="mb-8 grid grid-cols-2 gap-1.5 rounded-xl border border-border bg-surface-muted p-1.5"
        >
          <Button
            variant="tab"
            size="tab"
            active={mode === 'signin'}
            role="tab"
            aria-selected={mode === 'signin'}
            onClick={() => onModeChange('signin')}
          >
            Sign In
          </Button>

          <Button
            variant="tab"
            size="tab"
            active={mode === 'signup'}
            role="tab"
            aria-selected={mode === 'signup'}
            onClick={() => onModeChange('signup')}
          >
            Sign Up
          </Button>
        </div>

        <div className="mb-7 text-center">
          <h2 className="mb-2 bg-linear-to-r from-text-primary via-brand-800 to-brand-600 bg-clip-text text-auth-title leading-tight font-bold tracking-tight text-transparent">
            {mode === 'signin' ? 'Welcome back' : 'Create your account'}
          </h2>

          <p className="text-sm leading-relaxed text-text-muted">
            {mode === 'signin'
              ? 'Sign in to manage your AI knowledge base and customer replies.'
              : 'Get started with your AI knowledge base and customer replies.'}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          fullWidth
          onClick={onGoogleAuth}
          disabled={isGoogleAuthLoading}
          leftIcon={
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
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
          Continue with Google
        </Button>

        {googleErrorMessage ? (
          <p
            role="alert"
            className="mt-3 rounded-lg border border-feedback-danger/30 bg-feedback-danger/10 px-3 py-2 text-sm text-feedback-danger-strong"
          >
            {googleErrorMessage}
          </p>
        ) : null}

        <div className="my-6 flex items-center gap-3.5 text-xs text-text-subtle">
          <Divider className="flex-1" />
          <span>or continue with credentials</span>
          <Divider className="flex-1" />
        </div>

        {mode === 'signin' && successMessage ? (
          <p
            role="status"
            className="mb-5 rounded-lg border border-brand-100 bg-brand-50 px-3 py-2 text-sm text-brand-700"
          >
            {successMessage}
          </p>
        ) : null}

        {mode === 'signin' ? (
          <SignInForm
            username={username}
            password={password}
            onUsernameChange={onUsernameChange}
            onPasswordChange={onPasswordChange}
            onSignInSubmit={onSignInSubmit}
            isSigningIn={isSigningIn}
            forgotPasswordLink={forgotPasswordLink}
            errorMessage={errorMessage}
          />
        ) : (
          <SignUpForm onSubmit={onSignUpSubmit} />
        )}

        <p className="mt-6 text-center text-xs leading-relaxed text-text-subtle">
          By continuing, you agree to IntelliSupport&apos;s{' '}
          <a href="#terms" className="text-text-secondary underline">
            Terms of Service
          </a>{' '}
          and{' '}
          <a href="#privacy" className="text-text-secondary underline">
            Privacy Policy
          </a>
          .
        </p>
      </Card>
    </section>
  );
}

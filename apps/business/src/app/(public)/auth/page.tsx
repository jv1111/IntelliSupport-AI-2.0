'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type SubmitEvent } from 'react';
import { BookOpen, Package, Sparkles } from 'lucide-react';

import {
  AuthForm,
  Badge,
  Brand,
  Feature,
  FeatureList,
  type AuthFormProps,
  type AuthMode,
} from '@intellisupport/ui';
import { registerBusinessAccount } from '@/services/auth/register-business';
import { loginBusinessAccount } from '@/services/auth/login-business';

type SignUpValues = Parameters<NonNullable<AuthFormProps['onSignUpSubmit']>>[0];

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>('signin');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const handleSignInSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage('');

    const result = await loginBusinessAccount({ username, password });

    if (!result.success) {
      setErrorMessage(result.message);
      return;
    }

    setPassword('');
    router.replace('/');
  };

  const handleModeChange = (nextMode: AuthMode) => {
    setSuccessMessage('');
    setErrorMessage('');
    setMode(nextMode);
  };

  const handleSignUpSubmit = async (values: SignUpValues) => {
    const result = await registerBusinessAccount(values);

    if (!result.success) {
      throw new Error(result.message);
    }

    setUsername(result.username);
    setPassword('');
    setSuccessMessage('Account created. Sign in with your credentials.');
    setMode('signin');
  };

  return (
    <div className="relative grid min-h-screen w-full grid-cols-[repeat(auto-fit,minmax(360px,1fr))] overflow-hidden bg-canvas font-[var(--font-geist-sans),Arial,Helvetica,sans-serif] text-text-primary">
      <section
        aria-label="Platform overview"
        className="relative flex min-h-screen flex-col justify-between gap-12 overflow-hidden bg-hero bg-[radial-gradient(circle_at_20%_25%,var(--color-hero-glow),transparent_48%),radial-gradient(circle_at_80%_75%,var(--color-hero-glow-secondary),transparent_52%)] px-14 pt-12 pb-10 text-hero-foreground max-sm:px-6 max-sm:py-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Brand
            icon={
              <Sparkles
                size={20}
                className="text-text-inverse"
                aria-hidden="true"
              />
            }
          />

          <Badge variant="neutral">AI Knowledge Engine v3.4</Badge>
        </div>

        <div className="max-w-135">
          <Badge variant="accent">AI-Powered Customer Experience</Badge>

          <h1 className="mb-6 text-[clamp(2.25rem,3.6vw,3.25rem)] leading-[1.1] font-bold tracking-[-0.03em] text-white">
            Deliver smarter customer support,{' '}
            <span className="bg-linear-to-r from-brand-300 via-brand-400 to-indigo-200 bg-clip-text text-transparent">
              with AI.
            </span>
          </h1>

          <p className="mb-10 text-base leading-[1.7] text-hero-muted">
            Bring your product information, support guides, and automated
            replies together. Give customers helpful, consistent answers while
            you stay in control of how your business handles support.
          </p>

          <FeatureList>
            <Feature icon={<Package size={14} aria-hidden="true" />}>
              Keep your products and support information organized
            </Feature>

            <Feature icon={<BookOpen size={14} aria-hidden="true" />}>
              Build a Knowledge Base for accurate AI answers
            </Feature>

            <Feature icon={<Sparkles size={14} aria-hidden="true" />}>
              Automate product-specific replies and follow-ups
            </Feature>
          </FeatureList>
        </div>

        <div className="relative flex flex-wrap items-center justify-between gap-3 border-t border-t-hero-border pt-6 text-[11px] font-semibold tracking-[0.08em] text-hero-subtle uppercase">
          <span>INTELLISUPPORT AI • INTELLIGENT SUPPORT WORKSPACE</span>
          <span className="text-hero-dim">POWERED BY INTELLISUPPORT AI</span>
        </div>
      </section>

      <div className="relative flex min-h-screen items-center justify-center bg-canvas">
        {errorMessage ? (
          <p
            role="alert"
            className="absolute top-4 left-1/2 z-10 w-[min(90%,28rem)] -translate-x-1/2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {errorMessage}
          </p>
        ) : null}

        <AuthForm
          mode={mode}
          username={username}
          password={password}
          onModeChange={handleModeChange}
          onUsernameChange={setUsername}
          onPasswordChange={setPassword}
          onSignInSubmit={handleSignInSubmit}
          onSignUpSubmit={handleSignUpSubmit}
          successMessage={successMessage}
          forgotPasswordLink={
            <Link
              href="/auth/forgot-password"
              className="text-xs font-medium text-brand-600 no-underline transition-colors duration-150 ease-in hover:text-brand-700 hover:underline"
            >
              Forgot password?
            </Link>
          }
        />
      </div>
    </div>
  );
}

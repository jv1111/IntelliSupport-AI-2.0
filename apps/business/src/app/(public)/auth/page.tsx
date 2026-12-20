'use client';

import Link from 'next/link';
import Script from 'next/script';
import { useRouter } from 'next/navigation';
import { useState, type SubmitEvent } from 'react';
import { BookOpen, Package, Sparkles } from 'lucide-react';

import {
  AuthForm,
  type AuthFormProps,
  type AuthMode,
} from '@/components/auth/auth-form';
import { Badge, Brand, Feature, FeatureList } from '@intellisupport/ui';
import { registerBusinessAccount } from '@/services/auth/register-business';
import { loginBusinessAccount } from '@/services/auth/login-business';
import { googleLoginBusinessAccount } from '@/services/auth/google-login';

type SignUpValues = Parameters<NonNullable<AuthFormProps['onSignUpSubmit']>>[0];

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

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>('signin');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isGoogleSigningIn, setIsGoogleSigningIn] = useState(false);
  const [googleErrorMessage, setGoogleErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const handleSignInSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage('');
    setIsSigningIn(true);

    try {
      const result = await loginBusinessAccount({ username, password });

      if (!result.success) {
        setErrorMessage(result.message);
        return;
      }

      setPassword('');
      router.replace('/');
    } finally {
      setIsSigningIn(false);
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
            const result = await googleLoginBusinessAccount(response.code);

            if (!result.success) {
              setGoogleErrorMessage(result.message);
              return;
            }

            router.replace(
              result.requiresOnboarding ? '/auth/onboarding' : '/',
            );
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

  const handleModeChange = (nextMode: AuthMode) => {
    setSuccessMessage('');
    setErrorMessage('');
    setGoogleErrorMessage('');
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
    <div className="relative grid min-h-screen w-full grid-cols-[repeat(auto-fit,minmax(360px,1fr))] overflow-hidden font-sans text-text-primary">
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
      />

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

          <h1 className="mb-6 text-5xl leading-none font-bold tracking-tight text-white">
            Deliver smarter customer support,{' '}
            <span className="bg-linear-to-r from-brand-300 via-brand-400 to-indigo-200 bg-clip-text text-transparent">
              with AI.
            </span>
          </h1>

          <p className="mb-10 text-base leading-relaxed text-hero-muted">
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

        <div className="ui-divider-border-t ui-divider-inverse relative flex flex-wrap items-center justify-between gap-3 pt-6 text-2xs font-semibold tracking-widest text-hero-subtle uppercase">
          <span>INTELLISUPPORT AI • INTELLIGENT SUPPORT WORKSPACE</span>
          <span className="text-hero-dim">POWERED BY INTELLISUPPORT AI</span>
        </div>
      </section>

      <div className="relative flex min-h-screen items-center justify-center">
        <AuthForm
          mode={mode}
          username={username}
          password={password}
          onModeChange={handleModeChange}
          onUsernameChange={setUsername}
          onPasswordChange={setPassword}
          onSignInSubmit={handleSignInSubmit}
          isSigningIn={isSigningIn}
          onSignUpSubmit={handleSignUpSubmit}
          onGoogleAuth={handleGoogleAuth}
          isGoogleAuthLoading={isGoogleSigningIn}
          googleErrorMessage={googleErrorMessage}
          successMessage={successMessage}
          errorMessage={errorMessage}
          forgotPasswordLink={
            <Link
              href="/auth/forgot-password?from=auth"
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

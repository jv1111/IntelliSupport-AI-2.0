'use client';

import Link from 'next/link';
import { Suspense, useEffect, useState, useSyncExternalStore } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Sparkles } from 'lucide-react';

import { Brand, Card, VerificationCodeModal } from '@intellisupport/ui';

import { ForgotPasswordEmailForm } from '@/components/auth/forgot-password-email-form';
import {
  requestPasswordReset,
  verifyPasswordReset,
} from '@/services/auth/password-recovery';

const PASSWORD_RESET_FLOW_STORAGE_KEY = 'business-password-reset-flow';

interface StoredPasswordResetFlow {
  email: string;
  challengeId: string;
  resendSeconds: number;
}

const listeners = new Set<() => void>();

function subscribeToPasswordResetFlow(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', listener);

  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

function getPasswordResetFlowSnapshot() {
  return window.sessionStorage.getItem(PASSWORD_RESET_FLOW_STORAGE_KEY);
}

function getServerPasswordResetFlowSnapshot() {
  return null;
}

function updatePasswordResetFlow(flow: StoredPasswordResetFlow | null) {
  if (flow) {
    window.sessionStorage.setItem(
      PASSWORD_RESET_FLOW_STORAGE_KEY,
      JSON.stringify(flow),
    );
  } else {
    window.sessionStorage.removeItem(PASSWORD_RESET_FLOW_STORAGE_KEY);
  }

  listeners.forEach((listener) => listener());
}

function parsePasswordResetFlow(
  snapshot: string | null,
): StoredPasswordResetFlow | null {
  if (!snapshot) return null;

  try {
    const parsed = JSON.parse(snapshot) as Partial<StoredPasswordResetFlow>;

    if (
      typeof parsed.email === 'string' &&
      parsed.email.length > 0 &&
      typeof parsed.challengeId === 'string' &&
      parsed.challengeId.length > 0 &&
      typeof parsed.resendSeconds === 'number' &&
      Number.isFinite(parsed.resendSeconds) &&
      parsed.resendSeconds >= 0
    ) {
      return {
        email: parsed.email,
        challengeId: parsed.challengeId,
        resendSeconds: parsed.resendSeconds,
      };
    }
  } catch {
    return null;
  }

  return null;
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ForgotPasswordPageContent />
    </Suspense>
  );
}

function ForgotPasswordPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isFreshEntry = searchParams.get('from') === 'auth';

  const storedFlowSnapshot = useSyncExternalStore(
    subscribeToPasswordResetFlow,
    getPasswordResetFlowSnapshot,
    getServerPasswordResetFlowSnapshot,
  );

  const storedFlow = parsePasswordResetFlow(storedFlowSnapshot);
  const currentFlow = isFreshEntry ? null : storedFlow;

  const [verificationError, setVerificationError] = useState<string>();
  const [isVerificationLoading, setIsVerificationLoading] = useState(false);

  useEffect(() => {
    if (!isFreshEntry) return;

    updatePasswordResetFlow(null);
    router.replace('/auth/forgot-password');
  }, [isFreshEntry, router]);

  useEffect(() => {
    if (storedFlowSnapshot && !storedFlow) {
      updatePasswordResetFlow(null);
    }
  }, [storedFlowSnapshot, storedFlow]);

  const handleRequestCode = async (value: string) => {
    const result = await requestPasswordReset(value);

    if (result.success) {
      setVerificationError(undefined);

      updatePasswordResetFlow({
        email: value,
        challengeId: result.data.challengeId,
        resendSeconds: result.data.resendSeconds,
      });
    }

    return result;
  };

  const handleVerifyCode = async (code: string) => {
    if (!currentFlow) return;

    setVerificationError(undefined);
    setIsVerificationLoading(true);

    try {
      const result = await verifyPasswordReset(currentFlow.challengeId, code);

      if (!result.success) {
        setVerificationError(result.message);
        return;
      }

      updatePasswordResetFlow(null);

      router.push(`/reset-password/${encodeURIComponent(result.data.token)}`);
    } catch {
      setVerificationError('Unable to verify the code. Please try again.');
    } finally {
      setIsVerificationLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!currentFlow) return;

    setVerificationError(undefined);
    setIsVerificationLoading(true);

    try {
      const result = await requestPasswordReset(currentFlow.email);

      if (!result.success) {
        setVerificationError(result.message);
        return;
      }

      updatePasswordResetFlow({
        email: currentFlow.email,
        challengeId: result.data.challengeId,
        resendSeconds: result.data.resendSeconds,
      });
    } catch {
      setVerificationError('Unable to resend the code. Please try again.');
    } finally {
      setIsVerificationLoading(false);
    }
  };

  const handleReturnToEmail = () => {
    updatePasswordResetFlow(null);
    setVerificationError(undefined);
  };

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
          <h1 className="mb-2 bg-linear-to-r from-text-primary via-brand-800 to-brand-600 bg-clip-text text-auth-title leading-tight font-bold tracking-tight text-transparent">
            Forgot password
          </h1>
        </div>

        {!currentFlow ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm leading-relaxed text-text-muted">
              Enter the verified email address associated with your business
              account. We will send a one-time verification code.
            </p>

            <ForgotPasswordEmailForm onSubmit={handleRequestCode} />
          </div>
        ) : (
          <p className="text-sm leading-relaxed text-text-muted">
            Enter the verification code sent to{' '}
            <strong>{currentFlow.email}</strong>.
          </p>
        )}

        {!currentFlow ? (
          <div className="mt-6 text-center">
            <Link
              href="/auth"
              className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-brand-600 no-underline transition-colors duration-150 ease-in hover:text-brand-700 hover:underline"
            >
              <span>Back to sign in</span>
            </Link>
          </div>
        ) : null}
      </Card>

      <VerificationCodeModal
        open={Boolean(currentFlow)}
        title="Verify password reset code"
        description={`Enter the six-digit code sent to ${currentFlow?.email ?? ''}.`}
        confirmLabel="Verify code"
        changeLabel="Use a different email address"
        resendSeconds={currentFlow?.resendSeconds ?? 0}
        error={verificationError}
        isLoading={isVerificationLoading}
        onVerify={handleVerifyCode}
        onResend={handleResendCode}
        onChangeTarget={handleReturnToEmail}
        onClose={handleReturnToEmail}
      />
    </main>
  );
}

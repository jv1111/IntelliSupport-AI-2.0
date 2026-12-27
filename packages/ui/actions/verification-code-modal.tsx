'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { ShieldCheck } from 'lucide-react';
import { CodeInput } from '../forms/code-input';
import { ErrorMessage } from '../display/error-message';
import { SuccessMessage } from '../display/success-message';
import { Button } from './button';
import { ConfirmationModal } from './confirmation-modal';

export interface VerificationCodeModalProps {
  open: boolean;
  description: string;
  title?: string;
  icon?: ReactNode;
  codeLength?: number;
  resendSeconds?: number;
  error?: string;
  successMessage?: string;
  changeLabel?: string;
  confirmLabel?: string;
  isLoading?: boolean;
  onVerify: (code: string) => void;
  onResend: () => void;
  onChangeTarget?: () => void;
  onClose: () => void;
}

function formatCountdown(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(totalSeconds % 60).padStart(2, '0');

  return `${minutes}:${seconds}`;
}

export function VerificationCodeModal({
  open,
  ...props
}: VerificationCodeModalProps) {
  if (!open) return null;

  return <VerificationCodeDialog {...props} />;
}

function VerificationCodeDialog({
  description,
  title = 'Verify Code',
  icon = <ShieldCheck size={22} aria-hidden="true" />,
  codeLength = 6,
  resendSeconds = 45,
  error,
  successMessage,
  changeLabel,
  confirmLabel = 'Verify Code',
  isLoading = false,
  onVerify,
  onResend,
  onChangeTarget,
  onClose,
}: Omit<VerificationCodeModalProps, 'open'>) {
  const [code, setCode] = useState('');

  const handleResend = () => {
    setCode('');
    onResend();
  };

  return (
    <ConfirmationModal
      open
      layout="narrow"
      centered
      footerLayout="split"
      icon={icon}
      title={title}
      description={description}
      confirmLabel={confirmLabel}
      confirmDisabled={code.length < codeLength}
      isLoading={isLoading}
      onConfirm={() => onVerify(code)}
      onClose={onClose}
    >
      <div className="flex flex-col items-center gap-5 pt-1">
        <div className="flex w-full flex-col items-center gap-3">
          <p className="text-compact font-semibold text-text-label">
            {codeLength}-digit verification code
          </p>

          <CodeInput
            value={code}
            length={codeLength}
            label={`${codeLength}-digit verification code`}
            invalid={Boolean(error)}
            disabled={isLoading}
            autoFocus
            onChange={setCode}
          />

          <ErrorMessage message={error} variant="inline" className="w-full" />
          <SuccessMessage message={successMessage} className="w-full" />
        </div>

        <div className="flex flex-col items-center gap-1">
          <ResendControl
            key={resendSeconds}
            seconds={resendSeconds}
            isLoading={isLoading}
            onResend={handleResend}
          />

          {onChangeTarget && changeLabel && (
            <Button
              type="button"
              variant="text"
              size="sm"
              disabled={isLoading}
              onClick={onChangeTarget}
            >
              {changeLabel}
            </Button>
          )}
        </div>
      </div>
    </ConfirmationModal>
  );
}

interface ResendControlProps {
  seconds: number;
  isLoading: boolean;
  onResend: () => void;
}

function ResendControl({ seconds, isLoading, onResend }: ResendControlProps) {
  const [secondsLeft, setSecondsLeft] = useState(seconds);

  useEffect(() => {
    if (secondsLeft <= 0) return;

    const timer = window.setTimeout(
      () => setSecondsLeft((current) => current - 1),
      1000,
    );

    return () => window.clearTimeout(timer);
  }, [secondsLeft]);

  const handleResend = () => {
    setSecondsLeft(seconds);
    onResend();
  };

  if (secondsLeft > 0) {
    return (
      <p className="text-sm text-text-muted">
        Didn&apos;t get the code? Resend in{' '}
        <span className="font-medium text-text-primary tabular-nums">
          {formatCountdown(secondsLeft)}
        </span>
      </p>
    );
  }

  return (
    <Button
      type="button"
      variant="text"
      size="sm"
      disabled={isLoading}
      onClick={handleResend}
    >
      Resend code
    </Button>
  );
}

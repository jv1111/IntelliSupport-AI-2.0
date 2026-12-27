import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { InternalServerErrorException } from '@nestjs/common';

export const VERIFICATION_CODE_TTL_MS = 10 * 60 * 1000;
export const VERIFICATION_RESEND_INTERVAL_MS = 45 * 1000;
export const MAX_VERIFICATION_ATTEMPTS = 5;

type VerificationCodePurpose =
  'business-email' | 'client-email' | 'password-reset';

const PURPOSE_SETTINGS: Record<
  VerificationCodePurpose,
  { prefix: string; configurationError: string }
> = {
  'business-email': {
    prefix: '',
    configurationError: 'Email verification is not configured',
  },
  'client-email': {
    prefix: 'client-email-verification-code:',
    configurationError: 'Email verification is not configured',
  },
  'password-reset': {
    prefix: 'password-reset-code:',
    configurationError: 'Password recovery is not configured',
  },
};

function getVerificationSecret(purpose: VerificationCodePurpose): string {
  const secret = process.env.BUSINESS_EMAIL_VERIFICATION_SECRET?.trim();

  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new InternalServerErrorException(
      PURPOSE_SETTINGS[purpose].configurationError,
    );
  }

  return secret;
}

export function assertVerificationCodeConfigured(
  purpose: VerificationCodePurpose,
): void {
  getVerificationSecret(purpose);
}

export function generateVerificationCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, '0');
}

export function hashVerificationCode(
  code: string,
  purpose: VerificationCodePurpose,
): string {
  return createHmac('sha256', getVerificationSecret(purpose))
    .update(PURPOSE_SETTINGS[purpose].prefix)
    .update(code)
    .digest('hex');
}

export function isVerificationCodeMatch(
  expectedHash: string,
  code: string,
  purpose: VerificationCodePurpose,
): boolean {
  const expected = Buffer.from(expectedHash, 'hex');
  const provided = Buffer.from(hashVerificationCode(code, purpose), 'hex');

  return (
    expected.length === provided.length &&
    expected.length > 0 &&
    timingSafeEqual(expected, provided)
  );
}

export function getRemainingVerificationResendSeconds(
  lastSentAt: Date | null,
  now: Date = new Date(),
): number {
  if (!lastSentAt) {
    return 0;
  }

  const elapsed = now.getTime() - lastSentAt.getTime();

  return Math.max(
    0,
    Math.ceil((VERIFICATION_RESEND_INTERVAL_MS - elapsed) / 1000),
  );
}

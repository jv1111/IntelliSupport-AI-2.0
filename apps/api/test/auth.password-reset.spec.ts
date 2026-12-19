import { createHash, createHmac, randomBytes } from 'node:crypto';
import {
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { compare } from 'bcryptjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma } from './infrastructure/test-database.js';
import { createBusinessFixture } from './infrastructure/test-fixtures.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { PasswordService } from '../src/modules/auth/services/password.service.js';
import { SessionsService } from '../src/modules/sessions/sessions.service.js';
import { StoreService } from '../src/modules/store/store.service.js';
import type {
  MailService,
  SendEmailInput,
} from '../src/modules/mail/mail.service.js';

const PASSWORD_RESET_SECRET =
  'password-reset-test-verification-secret-32-bytes';

const mailService = {
  sendEmail: vi.fn(async (_input: SendEmailInput): Promise<void> => {}),
};

describe('AuthService password reset', () => {
  const passwordService = new PasswordService();
  const sessionsService = new SessionsService(prisma);
  const storeService = new StoreService(prisma);

  const service = new AuthService(
    prisma,
    sessionsService,
    passwordService,
    storeService,
    mailService as unknown as MailService,
  );

  beforeEach(() => {
    mailService.sendEmail.mockReset();
    mailService.sendEmail.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  function enablePasswordResetSecret() {
    vi.stubEnv('BUSINESS_EMAIL_VERIFICATION_SECRET', PASSWORD_RESET_SECRET);
  }

  function hashVerificationCode(code: string): string {
    return createHmac('sha256', PASSWORD_RESET_SECRET)
      .update('password-reset-code:')
      .update(code)
      .digest('hex');
  }

  function hashResetToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  async function createVerifiedBusinessEmail(email = 'owner@example.com') {
    const passwordHash = await passwordService.hashPassword('OldPassword123');

    const business = await createBusinessFixture({
      passwordHash,
    });

    const businessEmail = await prisma.businessEmail.create({
      data: {
        userBusinessId: business.id,
        email,
        normalizedEmail: email.toLowerCase(),
        verifiedAt: new Date(),
        isPrimary: true,
      },
    });

    return { business, businessEmail };
  }

  async function createPasswordResetChallenge(
    userBusinessId: string,
    businessEmailId: string,
    options: {
      code?: string;
      expiresAt?: Date;
      attempts?: number;
      consumedAt?: Date | null;
    } = {},
  ) {
    const code = options.code ?? '123456';

    return prisma.passwordResetChallenge.create({
      data: {
        id: randomBytes(32).toString('hex'),
        userBusinessId,
        businessEmailId,
        codeHash: hashVerificationCode(code),
        expiresAt: options.expiresAt ?? new Date(Date.now() + 60_000),
        attempts: options.attempts ?? 0,
        consumedAt: options.consumedAt ?? null,
      },
    });
  }

  async function createPasswordResetToken(
    userBusinessId: string,
    token: string,
    expiresAt = new Date(Date.now() + 60_000),
  ) {
    return prisma.passwordResetToken.create({
      data: {
        userBusinessId,
        tokenHash: hashResetToken(token),
        expiresAt,
      },
    });
  }

  describe('requestPasswordReset', () => {
    it('should reject invalid email addresses', async () => {
      const invalidEmails = [
        '',
        '   ',
        'invalid-email',
        `${'a'.repeat(245)}@example.com`,
      ];

      for (const email of invalidEmails) {
        await expect(
          service.requestPasswordReset(email),
        ).rejects.toBeInstanceOf(BadRequestException);
      }

      expect(mailService.sendEmail).not.toHaveBeenCalled();
    });

    it('should reject an email that is not associated with a business account', async () => {
      enablePasswordResetSecret();

      await expect(
        service.requestPasswordReset('unknown@example.com'),
      ).rejects.toThrow(
        'This email address is not associated with a business account.',
      );

      expect(mailService.sendEmail).not.toHaveBeenCalled();
    });

    it('should reject an email that has not been verified', async () => {
      enablePasswordResetSecret();

      const business = await createBusinessFixture();

      await prisma.businessEmail.create({
        data: {
          userBusinessId: business.id,
          email: 'unverified@example.com',
          normalizedEmail: 'unverified@example.com',
        },
      });

      await expect(
        service.requestPasswordReset('unverified@example.com'),
      ).rejects.toThrow('This email address has not been verified.');

      expect(mailService.sendEmail).not.toHaveBeenCalled();
    });

    it('should reject requests when password recovery is not configured', async () => {
      const { businessEmail } = await createVerifiedBusinessEmail();

      vi.stubEnv('BUSINESS_EMAIL_VERIFICATION_SECRET', '');

      await expect(
        service.requestPasswordReset(businessEmail.email),
      ).rejects.toBeInstanceOf(InternalServerErrorException);

      expect(mailService.sendEmail).not.toHaveBeenCalled();
    });

    it('should not send another password reset code during the resend cooldown', async () => {
      enablePasswordResetSecret();

      const { business, businessEmail } = await createVerifiedBusinessEmail();

      const result = await service.requestPasswordReset(
        '  OWNER@EXAMPLE.COM  ',
      );

      expect(result).toMatchObject({
        challengeId: expect.stringMatching(/^[a-f0-9]{64}$/),
        message: expect.any(String),
        resendSeconds: 45,
      });

      const challenge = await prisma.passwordResetChallenge.findUnique({
        where: { id: result.challengeId },
      });

      expect(challenge).toMatchObject({
        id: result.challengeId,
        userBusinessId: business.id,
        businessEmailId: businessEmail.id,
        attempts: 0,
        consumedAt: null,
      });

      expect(challenge?.codeHash).toMatch(/^[a-f0-9]{64}$/);
      expect(challenge?.expiresAt.getTime()).toBeGreaterThan(Date.now());

      expect(mailService.sendEmail).toHaveBeenCalledTimes(1);

      const payload = mailService.sendEmail.mock.calls[0]?.[0];

      expect(payload).toMatchObject({
        to: businessEmail.email,
        subject: 'Your IntelliSupport AI password reset code',
      });

      expect(payload?.html).toContain('Reset your password');

      const code = payload?.html.match(/>\s*(\d{6})\s*</)?.[1];

      if (!code) {
        throw new Error('Password reset email did not contain a code');
      }

      const repeated = await service.requestPasswordReset(businessEmail.email);

      expect(repeated.challengeId).toBe(result.challengeId);
      expect(repeated.resendSeconds).toBeGreaterThan(0);
      expect(mailService.sendEmail).toHaveBeenCalledTimes(1);
    });

    it('should not retain a usable password reset code when email delivery fails', async () => {
      enablePasswordResetSecret();

      const { business, businessEmail } = await createVerifiedBusinessEmail();

      mailService.sendEmail.mockRejectedValueOnce(
        new Error('Mail delivery failed'),
      );

      const result = await service.requestPasswordReset(businessEmail.email);

      expect(result).toMatchObject({
        challengeId: expect.stringMatching(/^[a-f0-9]{64}$/),
        message: expect.any(String),
        resendSeconds: 0,
      });

      expect(
        await prisma.passwordResetChallenge.count({
          where: { userBusinessId: business.id },
        }),
      ).toBe(0);

      expect(mailService.sendEmail).toHaveBeenCalledTimes(1);
    });
  });

  describe('verifyPasswordResetCode', () => {
    it('should reject invalid password reset request IDs and verification codes', async () => {
      await expect(
        service.verifyPasswordResetCode('invalid', '123456'),
      ).rejects.toBeInstanceOf(BadRequestException);

      await expect(
        service.verifyPasswordResetCode('a'.repeat(64), '12345'),
      ).rejects.toBeInstanceOf(BadRequestException);

      await expect(
        service.verifyPasswordResetCode('a'.repeat(64), 'abcdef'),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('should reject a code submission for an unknown password reset request', async () => {
      await expect(
        service.verifyPasswordResetCode('a'.repeat(64), '123456'),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('should reject a verification code after its password reset request expires', async () => {
      enablePasswordResetSecret();

      const { business, businessEmail } = await createVerifiedBusinessEmail();

      const challenge = await createPasswordResetChallenge(
        business.id,
        businessEmail.id,
        {
          expiresAt: new Date(Date.now() - 1000),
        },
      );

      await expect(
        service.verifyPasswordResetCode(challenge.id, '123456'),
      ).rejects.toBeInstanceOf(BadRequestException);

      const savedChallenge = await prisma.passwordResetChallenge.findUnique({
        where: { id: challenge.id },
      });

      expect(savedChallenge?.consumedAt).toBeInstanceOf(Date);
    });

    it('should reject an incorrect verification code and record the failed attempt', async () => {
      enablePasswordResetSecret();

      const { business, businessEmail } = await createVerifiedBusinessEmail();

      const challenge = await createPasswordResetChallenge(
        business.id,
        businessEmail.id,
      );

      await expect(
        service.verifyPasswordResetCode(challenge.id, '654321'),
      ).rejects.toBeInstanceOf(BadRequestException);

      const savedChallenge = await prisma.passwordResetChallenge.findUnique({
        where: { id: challenge.id },
      });

      expect(savedChallenge?.attempts).toBe(1);
      expect(savedChallenge?.consumedAt).toBeNull();
    });

    it('should reject verification after five incorrect codes', async () => {
      enablePasswordResetSecret();

      const { business, businessEmail } = await createVerifiedBusinessEmail();

      const challenge = await createPasswordResetChallenge(
        business.id,
        businessEmail.id,
        { attempts: 5 },
      );

      await expect(
        service.verifyPasswordResetCode(challenge.id, '123456'),
      ).rejects.toThrow(
        'Maximum verification attempts reached. Request a new code.',
      );

      const savedChallenge = await prisma.passwordResetChallenge.findUnique({
        where: { id: challenge.id },
      });

      expect(savedChallenge?.attempts).toBe(5);
    });

    it('should issue a password reset token and invalidate previously issued tokens', async () => {
      enablePasswordResetSecret();

      const { business, businessEmail } = await createVerifiedBusinessEmail();

      const challenge = await createPasswordResetChallenge(
        business.id,
        businessEmail.id,
      );

      const previousToken = 'previous-password-reset-token';

      await createPasswordResetToken(business.id, previousToken);

      const result = await service.verifyPasswordResetCode(
        challenge.id,
        '123456',
      );

      expect(result.token).toBeTruthy();
      expect(result.token).not.toBe('123456');
      expect(result.expiresAt.getTime()).toBeGreaterThan(Date.now());

      const savedChallenge = await prisma.passwordResetChallenge.findUnique({
        where: { id: challenge.id },
      });

      expect(savedChallenge?.consumedAt).toBeInstanceOf(Date);

      const savedTokens = await prisma.passwordResetToken.findMany({
        where: { userBusinessId: business.id },
      });

      expect(savedTokens).toHaveLength(2);

      const generatedToken = savedTokens.find(
        (token) => token.tokenHash === hashResetToken(result.token),
      );

      expect(generatedToken).toMatchObject({
        userBusinessId: business.id,
        consumedAt: null,
      });

      expect(generatedToken?.tokenHash).not.toBe(result.token);

      const previousSavedToken = savedTokens.find(
        (token) => token.tokenHash === hashResetToken(previousToken),
      );

      expect(previousSavedToken?.consumedAt).toBeInstanceOf(Date);

      await expect(
        service.verifyPasswordResetCode(challenge.id, '123456'),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(businessEmail.verifiedAt).toBeInstanceOf(Date);
    });
  });

  describe('resetPassword', () => {
    it('should reject passwords that do not satisfy validation rules', async () => {
      await expect(
        service.resetPassword({
          token: 'reset-token',
          newPassword: 'short',
          confirmPassword: 'short',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      await expect(
        service.resetPassword({
          token: 'reset-token',
          newPassword: 'NewPassword123',
          confirmPassword: 'DifferentPassword123',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('should reject an unknown password reset token', async () => {
      await expect(
        service.resetPassword({
          token: 'unknown-token',
          newPassword: 'NewPassword123',
          confirmPassword: 'NewPassword123',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('should update the password and mark the reset token as used', async () => {
      const previousPasswordHash =
        await passwordService.hashPassword('OldPassword123');

      const business = await createBusinessFixture({
        passwordHash: previousPasswordHash,
      });

      const token = 'valid-password-reset-token';

      await createPasswordResetToken(business.id, token);

      await expect(
        service.resetPassword({
          token,
          newPassword: 'NewPassword123',
          confirmPassword: 'NewPassword123',
        }),
      ).resolves.toEqual({ success: true });

      const savedUser = await prisma.userBusiness.findUnique({
        where: { id: business.id },
        select: { passwordHash: true },
      });

      expect(savedUser?.passwordHash).not.toBe(previousPasswordHash);
      expect(await compare('NewPassword123', savedUser!.passwordHash!)).toBe(
        true,
      );

      const savedToken = await prisma.passwordResetToken.findUnique({
        where: { tokenHash: hashResetToken(token) },
      });

      expect(savedToken?.consumedAt).toBeInstanceOf(Date);

      await expect(
        service.resetPassword({
          token,
          newPassword: 'AnotherPassword123',
          confirmPassword: 'AnotherPassword123',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('should reject an expired password reset token and mark it as used', async () => {
      const previousPasswordHash =
        await passwordService.hashPassword('OldPassword123');

      const business = await createBusinessFixture({
        passwordHash: previousPasswordHash,
      });

      const token = 'expired-password-reset-token';

      await createPasswordResetToken(
        business.id,
        token,
        new Date(Date.now() - 1000),
      );

      await expect(
        service.resetPassword({
          token,
          newPassword: 'NewPassword123',
          confirmPassword: 'NewPassword123',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      const savedToken = await prisma.passwordResetToken.findUnique({
        where: { tokenHash: hashResetToken(token) },
      });

      expect(savedToken?.consumedAt).toBeInstanceOf(Date);

      const savedUser = await prisma.userBusiness.findUnique({
        where: { id: business.id },
        select: { passwordHash: true },
      });

      expect(savedUser?.passwordHash).toBe(previousPasswordHash);
    });
  });
});

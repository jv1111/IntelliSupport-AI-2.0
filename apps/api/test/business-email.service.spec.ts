import { createHmac } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { prisma } from './infrastructure/test-database.js';
import { createBusinessFixture } from './infrastructure/test-fixtures.js';
import type { SendEmailInput } from '../src/modules/mail/mail.service.js';
import { BusinessEmailService } from '../src/modules/business-email/business-email.service.js';

describe('BusinessEmailService', () => {
  const mailService = {
    sendEmail: vi.fn(async (_input: SendEmailInput) => {}),
  };

  const service = new BusinessEmailService(prisma, mailService);
  const verificationSecret = 'business-email-test-verification-secret-32-bytes';

  afterEach(() => {
    vi.unstubAllEnvs();
    mailService.sendEmail.mockClear();
  });

  function enableVerificationSecret() {
    vi.stubEnv('BUSINESS_EMAIL_VERIFICATION_SECRET', verificationSecret);
  }

  async function createEmailWithVerificationCode(
    userBusinessId: string,
    options: {
      email?: string;
      code?: string;
      expiresAt?: Date;
      attempts?: number;
    } = {},
  ) {
    const code = options.code ?? '123456';
    const email = await service.add(userBusinessId, {
      email: options.email ?? 'verification@example.com',
    });

    await prisma.businessEmail.update({
      where: { id: email.id },
      data: {
        verificationCodeHash: createHmac('sha256', verificationSecret)
          .update(code)
          .digest('hex'),
        verificationCodeExpiresAt:
          options.expiresAt ?? new Date(Date.now() + 60_000),
        verificationAttempts: options.attempts ?? 0,
      },
    });

    return email;
  }

  describe('add', () => {
    it('should create a pending email for the authenticated business', async () => {
      const business = await createBusinessFixture();

      const result = await service.add(business.id, {
        email: '  Owner@Example.com  ',
      });

      expect(result).toMatchObject({
        email: 'Owner@Example.com',
        isPrimary: false,
        verifiedAt: null,
      });

      const savedEmail = await prisma.businessEmail.findUnique({
        where: { id: result.id },
      });

      expect(savedEmail).toMatchObject({
        userBusinessId: business.id,
        email: 'Owner@Example.com',
        normalizedEmail: 'owner@example.com',
        isPrimary: false,
        verifiedAt: null,
        verificationAttempts: 0,
      });
    });

    it('should reject an invalid email address', async () => {
      const business = await createBusinessFixture();

      await expect(
        service.add(business.id, { email: 'invalid-email' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('should reject an email address longer than 254 characters', async () => {
      const business = await createBusinessFixture();
      const email = `${'a'.repeat(245)}@example.com`;

      await expect(service.add(business.id, { email })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('should reject duplicate normalized email addresses', async () => {
      const business = await createBusinessFixture();

      await service.add(business.id, {
        email: 'owner@example.com',
      });

      await expect(
        service.add(business.id, {
          email: 'OWNER@EXAMPLE.COM',
        }),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(
        await prisma.businessEmail.count({
          where: { userBusinessId: business.id },
        }),
      ).toBe(1);
    });

    it('should enforce the three-email account limit', async () => {
      const business = await createBusinessFixture();

      await service.add(business.id, { email: 'one@example.com' });
      await service.add(business.id, { email: 'two@example.com' });
      await service.add(business.id, { email: 'three@example.com' });

      await expect(
        service.add(business.id, { email: 'four@example.com' }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(
        await prisma.businessEmail.count({
          where: { userBusinessId: business.id },
        }),
      ).toBe(3);
    });
  });

  describe('findByOwner', () => {
    it('should return only emails belonging to the requested business', async () => {
      const business = await createBusinessFixture();
      const anotherBusiness = await createBusinessFixture();

      await service.add(business.id, { email: 'first@example.com' });
      await service.add(business.id, { email: 'second@example.com' });
      await service.add(anotherBusiness.id, {
        email: 'another@example.com',
      });

      const result = await service.findByOwner(business.id);

      expect(result).toHaveLength(2);
      expect(result.map((email) => email.email)).toEqual([
        'first@example.com',
        'second@example.com',
      ]);
    });

    it('should order primary and verified emails before pending emails', async () => {
      const business = await createBusinessFixture();

      const pending = await service.add(business.id, {
        email: 'pending@example.com',
      });
      const verified = await service.add(business.id, {
        email: 'verified@example.com',
      });
      const primary = await service.add(business.id, {
        email: 'primary@example.com',
      });

      await prisma.businessEmail.update({
        where: { id: verified.id },
        data: { verifiedAt: new Date() },
      });

      await prisma.businessEmail.update({
        where: { id: primary.id },
        data: {
          verifiedAt: new Date(),
          isPrimary: true,
        },
      });

      const result = await service.findByOwner(business.id);

      expect(result.map((email) => email.id)).toEqual([
        primary.id,
        verified.id,
        pending.id,
      ]);
    });
  });

  describe('setPrimary', () => {
    it('should make a verified email primary and unset the previous primary', async () => {
      const business = await createBusinessFixture();

      const currentPrimary = await service.add(business.id, {
        email: 'current@example.com',
      });
      const nextPrimary = await service.add(business.id, {
        email: 'next@example.com',
      });

      await prisma.businessEmail.update({
        where: { id: currentPrimary.id },
        data: {
          verifiedAt: new Date(),
          isPrimary: true,
        },
      });

      await prisma.businessEmail.update({
        where: { id: nextPrimary.id },
        data: { verifiedAt: new Date() },
      });

      const result = await service.setPrimary(business.id, nextPrimary.id);

      expect(result).toMatchObject({
        id: nextPrimary.id,
        isPrimary: true,
      });

      const savedEmails = await prisma.businessEmail.findMany({
        where: { userBusinessId: business.id },
      });

      expect(savedEmails.filter((email) => email.isPrimary)).toHaveLength(1);
      expect(
        savedEmails.find((email) => email.id === currentPrimary.id)?.isPrimary,
      ).toBe(false);
    });

    it('should reject an unverified email', async () => {
      const business = await createBusinessFixture();
      const email = await service.add(business.id, {
        email: 'pending@example.com',
      });

      await expect(
        service.setPrimary(business.id, email.id),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('should reject an email belonging to another business', async () => {
      const business = await createBusinessFixture();
      const anotherBusiness = await createBusinessFixture();

      const email = await service.add(anotherBusiness.id, {
        email: 'another@example.com',
      });

      await expect(
        service.setPrimary(business.id, email.id),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('delete', () => {
    it('should delete an owned non-primary email', async () => {
      const business = await createBusinessFixture();
      const email = await service.add(business.id, {
        email: 'remove@example.com',
      });

      await expect(service.delete(business.id, email.id)).resolves.toBe(true);

      expect(
        await prisma.businessEmail.findUnique({
          where: { id: email.id },
        }),
      ).toBeNull();
    });

    it('should prevent deletion of the primary email', async () => {
      const business = await createBusinessFixture();
      const email = await service.add(business.id, {
        email: 'primary@example.com',
      });

      await prisma.businessEmail.update({
        where: { id: email.id },
        data: {
          verifiedAt: new Date(),
          isPrimary: true,
        },
      });

      await expect(
        service.delete(business.id, email.id),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(
        await prisma.businessEmail.findUnique({
          where: { id: email.id },
        }),
      ).not.toBeNull();
    });

    it('should reject deletion of an email belonging to another business', async () => {
      const business = await createBusinessFixture();
      const anotherBusiness = await createBusinessFixture();

      const email = await service.add(anotherBusiness.id, {
        email: 'another@example.com',
      });

      await expect(
        service.delete(business.id, email.id),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('update', () => {
    it('should reject an invalid or excessively long email address', async () => {
      const business = await createBusinessFixture();
      const email = await service.add(business.id, {
        email: 'current@example.com',
      });

      const invalidEmails = ['invalid-email', `${'a'.repeat(245)}@example.com`];

      for (const invalidEmail of invalidEmails) {
        await expect(
          service.update(business.id, email.id, {
            email: invalidEmail,
          }),
        ).rejects.toBeInstanceOf(BadRequestException);
      }
    });

    it('should reject updating an email belonging to another business', async () => {
      const business = await createBusinessFixture();
      const anotherBusiness = await createBusinessFixture();
      const email = await service.add(anotherBusiness.id, {
        email: 'another@example.com',
      });

      await expect(
        service.update(business.id, email.id, {
          email: 'updated@example.com',
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('should reject an email already verified by another business', async () => {
      const business = await createBusinessFixture();
      const anotherBusiness = await createBusinessFixture();

      const currentEmail = await service.add(business.id, {
        email: 'current@example.com',
      });

      const claimedEmail = await service.add(anotherBusiness.id, {
        email: 'claimed@example.com',
      });

      await prisma.businessEmail.update({
        where: { id: claimedEmail.id },
        data: { verifiedAt: new Date() },
      });

      await expect(
        service.update(business.id, currentEmail.id, {
          email: 'claimed@example.com',
        }),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('should reject updating an email when its existing replacement is already verified', async () => {
      const business = await createBusinessFixture();
      const originalEmail = await service.add(business.id, {
        email: 'original@example.com',
      });

      await prisma.businessEmail.create({
        data: {
          userBusinessId: business.id,
          email: 'replacement@example.com',
          normalizedEmail: 'replacement@example.com',
          replacesEmailId: originalEmail.id,
          verifiedAt: new Date(),
        },
      });

      await expect(
        service.update(business.id, originalEmail.id, {
          email: 'updated@example.com',
        }),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });

  describe('sendVerificationCode', () => {
    it('should reject an email belonging to another business', async () => {
      const business = await createBusinessFixture();
      const anotherBusiness = await createBusinessFixture();
      const email = await service.add(anotherBusiness.id, {
        email: 'another@example.com',
      });

      await expect(
        service.sendVerificationCode(business.id, email.id),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('should reject sending a code to an already verified email', async () => {
      const business = await createBusinessFixture();
      const email = await service.add(business.id, {
        email: 'verified@example.com',
      });

      await prisma.businessEmail.update({
        where: { id: email.id },
        data: { verifiedAt: new Date() },
      });

      await expect(
        service.sendVerificationCode(business.id, email.id),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('should reject requesting another code during the resend cooldown', async () => {
      const business = await createBusinessFixture();
      const email = await service.add(business.id, {
        email: 'cooldown@example.com',
      });

      await prisma.businessEmail.update({
        where: { id: email.id },
        data: { lastVerificationSentAt: new Date() },
      });

      await expect(
        service.sendVerificationCode(business.id, email.id),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(mailService.sendEmail).not.toHaveBeenCalled();
    });

    it('should reject sending a code when verification is not configured', async () => {
      const business = await createBusinessFixture();
      const email = await service.add(business.id, {
        email: 'configuration@example.com',
      });

      vi.stubEnv('BUSINESS_EMAIL_VERIFICATION_SECRET', 'short-secret');

      await expect(
        service.sendVerificationCode(business.id, email.id),
      ).rejects.toBeInstanceOf(InternalServerErrorException);

      const savedEmail = await prisma.businessEmail.findUnique({
        where: { id: email.id },
      });

      expect(savedEmail?.verificationCodeHash).toBeNull();
      expect(savedEmail?.verificationCodeExpiresAt).toBeNull();
      expect(mailService.sendEmail).not.toHaveBeenCalled();
    });

    it('should clear the verification code when email delivery fails', async () => {
      const business = await createBusinessFixture();
      const email = await service.add(business.id, {
        email: 'delivery@example.com',
      });

      enableVerificationSecret();
      mailService.sendEmail.mockRejectedValueOnce(
        new Error('Mail delivery failed'),
      );

      await expect(
        service.sendVerificationCode(business.id, email.id),
      ).rejects.toThrow('Mail delivery failed');

      const savedEmail = await prisma.businessEmail.findUnique({
        where: { id: email.id },
      });

      expect(savedEmail).toMatchObject({
        verificationCodeHash: null,
        verificationCodeExpiresAt: null,
        lastVerificationSentAt: null,
      });
    });
  });

  describe('getVerificationResendSeconds', () => {
    it('should reject an email belonging to another business', async () => {
      const business = await createBusinessFixture();
      const anotherBusiness = await createBusinessFixture();
      const email = await service.add(anotherBusiness.id, {
        email: 'another@example.com',
      });

      await expect(
        service.getVerificationResendSeconds(business.id, email.id),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('verification restrictions', () => {
    it('should reject a verification code that is not exactly six digits', async () => {
      await expect(
        service.verifyCode('business-id', 'email-id', '12345'),
      ).rejects.toBeInstanceOf(BadRequestException);

      await expect(
        service.verifyCode('business-id', 'email-id', 'abcdef'),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('should reject an email belonging to another business', async () => {
      const business = await createBusinessFixture();
      const anotherBusiness = await createBusinessFixture();
      const email = await service.add(anotherBusiness.id, {
        email: 'another@example.com',
      });

      await expect(
        service.verifyCode(business.id, email.id, '123456'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('should reject verifying an already verified email', async () => {
      const business = await createBusinessFixture();
      const email = await service.add(business.id, {
        email: 'verified@example.com',
      });

      await prisma.businessEmail.update({
        where: { id: email.id },
        data: { verifiedAt: new Date() },
      });

      await expect(
        service.verifyCode(business.id, email.id, '123456'),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('should reject verification when no active code exists', async () => {
      const business = await createBusinessFixture();
      const email = await service.add(business.id, {
        email: 'inactive@example.com',
      });

      await expect(
        service.verifyCode(business.id, email.id, '123456'),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('should reject an expired verification code and clear its state', async () => {
      const business = await createBusinessFixture();
      const email = await createEmailWithVerificationCode(business.id, {
        email: 'expired@example.com',
        expiresAt: new Date(Date.now() - 1000),
        attempts: 2,
      });

      await expect(
        service.verifyCode(business.id, email.id, '123456'),
      ).rejects.toBeInstanceOf(BadRequestException);

      const savedEmail = await prisma.businessEmail.findUnique({
        where: { id: email.id },
      });

      expect(savedEmail).toMatchObject({
        verificationCodeHash: null,
        verificationCodeExpiresAt: null,
        verificationAttempts: 0,
      });
    });

    it('should reject verification after the maximum attempts have been reached', async () => {
      const business = await createBusinessFixture();
      const email = await createEmailWithVerificationCode(business.id, {
        email: 'attempts@example.com',
        attempts: 5,
      });

      await expect(
        service.verifyCode(business.id, email.id, '123456'),
      ).rejects.toBeInstanceOf(BadRequestException);

      const savedEmail = await prisma.businessEmail.findUnique({
        where: { id: email.id },
      });

      expect(savedEmail?.verificationAttempts).toBe(5);
    });

    it('should reject an incorrect code and increment verification attempts', async () => {
      const business = await createBusinessFixture();
      const email = await createEmailWithVerificationCode(business.id, {
        email: 'incorrect@example.com',
      });

      enableVerificationSecret();

      await expect(
        service.verifyCode(business.id, email.id, '654321'),
      ).rejects.toBeInstanceOf(BadRequestException);

      const savedEmail = await prisma.businessEmail.findUnique({
        where: { id: email.id },
      });

      expect(savedEmail?.verificationAttempts).toBe(1);
    });

    it('should reject the incorrect code that reaches the maximum attempts', async () => {
      const business = await createBusinessFixture();
      const email = await createEmailWithVerificationCode(business.id, {
        email: 'maximum@example.com',
        attempts: 4,
      });

      enableVerificationSecret();

      await expect(
        service.verifyCode(business.id, email.id, '654321'),
      ).rejects.toBeInstanceOf(BadRequestException);

      const savedEmail = await prisma.businessEmail.findUnique({
        where: { id: email.id },
      });

      expect(savedEmail?.verificationAttempts).toBe(5);
    });

    it('should reject an email already verified by another business', async () => {
      const business = await createBusinessFixture();
      const anotherBusiness = await createBusinessFixture();

      const pendingEmail = await createEmailWithVerificationCode(business.id, {
        email: 'shared@example.com',
      });

      const verifiedEmail = await service.add(anotherBusiness.id, {
        email: 'shared@example.com',
      });

      await prisma.businessEmail.update({
        where: { id: verifiedEmail.id },
        data: { verifiedAt: new Date() },
      });

      enableVerificationSecret();

      await expect(
        service.verifyCode(business.id, pendingEmail.id, '123456'),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });

  describe('successful email flows', () => {
    it('should send a verification code and verify the email address', async () => {
      const business = await createBusinessFixture();
      const email = await service.add(business.id, {
        email: 'successful-verification@example.com',
      });

      enableVerificationSecret();

      await expect(
        service.sendVerificationCode(business.id, email.id),
      ).resolves.toBe(true);

      const payload = mailService.sendEmail.mock.calls[0]?.[0];

      expect(payload).toMatchObject({
        to: email.email,
        subject: 'Your IntelliSupport AI verification code',
      });

      expect(payload?.html).toContain('Verify your email address');

      const code = payload?.html.match(/>\s*(\d{6})\s*</)?.[1];

      if (!code) {
        throw new Error('Verification email did not contain a code');
      }

      const pendingEmail = await prisma.businessEmail.findUnique({
        where: { id: email.id },
      });

      expect(pendingEmail).toMatchObject({
        verificationAttempts: 0,
      });
      expect(pendingEmail?.verificationCodeHash).toMatch(/^[a-f0-9]{64}$/);
      expect(
        pendingEmail?.verificationCodeExpiresAt?.getTime(),
      ).toBeGreaterThan(Date.now());
      expect(pendingEmail?.lastVerificationSentAt).toBeInstanceOf(Date);

      const result = await service.verifyCode(business.id, email.id, code);

      expect(result).toMatchObject({
        id: email.id,
        email: email.email,
        isPrimary: true,
      });
      expect(result.verifiedAt).toBeInstanceOf(Date);

      const savedEmail = await prisma.businessEmail.findUnique({
        where: { id: email.id },
      });

      expect(savedEmail).toMatchObject({
        isPrimary: true,
        verificationCodeHash: null,
        verificationCodeExpiresAt: null,
        verificationAttempts: 0,
      });
      expect(savedEmail?.verifiedAt).toBeInstanceOf(Date);
    });

    it('should create and update an existing pending email replacement', async () => {
      const business = await createBusinessFixture();

      const original = await service.add(business.id, {
        email: 'original-replacement@example.com',
      });

      const replacement = await service.update(business.id, original.id, {
        email: 'replacement@example.com',
      });

      expect(replacement).toMatchObject({
        email: 'replacement@example.com',
        replacesEmailId: original.id,
        isPrimary: false,
        verifiedAt: null,
      });

      const updated = await service.update(business.id, original.id, {
        email: 'updated-replacement@example.com',
      });

      expect(updated).toMatchObject({
        id: replacement.id,
        email: 'updated-replacement@example.com',
        replacesEmailId: original.id,
        verifiedAt: null,
        isPrimary: false,
      });

      expect(
        await prisma.businessEmail.count({
          where: { userBusinessId: business.id },
        }),
      ).toBe(2);

      expect(
        await prisma.businessEmail.findUnique({
          where: { id: original.id },
        }),
      ).not.toBeNull();
    });

    it('should promote a verified replacement and remove the previous primary email', async () => {
      const business = await createBusinessFixture();

      const original = await service.add(business.id, {
        email: 'primary-original@example.com',
      });

      await prisma.businessEmail.update({
        where: { id: original.id },
        data: {
          verifiedAt: new Date(),
          isPrimary: true,
        },
      });

      const replacement = await service.update(business.id, original.id, {
        email: 'primary-replacement@example.com',
      });

      enableVerificationSecret();

      await prisma.businessEmail.update({
        where: { id: replacement.id },
        data: {
          verificationCodeHash: createHmac('sha256', verificationSecret)
            .update('123456')
            .digest('hex'),
          verificationCodeExpiresAt: new Date(Date.now() + 60_000),
        },
      });

      const result = await service.verifyCode(
        business.id,
        replacement.id,
        '123456',
      );

      expect(result).toMatchObject({
        id: replacement.id,
        email: 'primary-replacement@example.com',
        isPrimary: true,
      });
      expect(result.verifiedAt).toBeInstanceOf(Date);

      expect(
        await prisma.businessEmail.findUnique({
          where: { id: original.id },
        }),
      ).toBeNull();

      const savedEmails = await prisma.businessEmail.findMany({
        where: { userBusinessId: business.id },
      });

      expect(savedEmails).toHaveLength(1);
      expect(savedEmails[0]).toMatchObject({
        id: replacement.id,
        isPrimary: true,
      });
    });

    it('should return the remaining verification resend cooldown', async () => {
      const business = await createBusinessFixture();

      const email = await service.add(business.id, {
        email: 'resend-seconds@example.com',
      });

      await prisma.businessEmail.update({
        where: { id: email.id },
        data: {
          lastVerificationSentAt: new Date(Date.now() - 10_000),
        },
      });

      const result = await service.getVerificationResendSeconds(
        business.id,
        email.id,
      );

      expect(result).toBeGreaterThan(0);
      expect(result).toBeLessThanOrEqual(35);
    });
  });
});

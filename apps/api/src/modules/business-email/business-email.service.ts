import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { BusinessEmailModel } from './models/business-email.model.js';
import type { AddBusinessEmailInput } from './dto/add-business-email.input.js';
import type { UpdateBusinessEmailInput } from './dto/update-business-email.input.js';

const MAX_BUSINESS_EMAILS = 3;
const VERIFICATION_CODE_TTL_MS = 10 * 60 * 1000;
const VERIFICATION_RESEND_INTERVAL_MS = 45 * 1000;
const MAX_VERIFICATION_ATTEMPTS = 5;

function hashVerificationCode(code: string): string {
  const secret = process.env.BUSINESS_EMAIL_VERIFICATION_SECRET?.trim();

  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new InternalServerErrorException(
      'Email verification is not configured',
    );
  }

  return createHmac('sha256', secret).update(code).digest('hex');
}

const EMAIL_SELECT = {
  id: true,
  email: true,
  isPrimary: true,
  verifiedAt: true,
  createdAt: true,
  updatedAt: true,
  replacesEmailId: true,
} as const;

@Injectable()
export class BusinessEmailService {
  constructor(private readonly prisma: PrismaService) {}

  async findByOwner(userBusinessId: string): Promise<BusinessEmailModel[]> {
    const emails = await this.prisma.businessEmail.findMany({
      where: { userBusinessId },
      select: EMAIL_SELECT,
      orderBy: { createdAt: 'asc' },
    });

    return emails.sort(
      (a, b) =>
        Number(b.isPrimary) - Number(a.isPrimary) ||
        Number(Boolean(b.verifiedAt)) - Number(Boolean(a.verifiedAt)) ||
        a.createdAt.getTime() - b.createdAt.getTime(),
    );
  }

  async add(
    userBusinessId: string,
    input: AddBusinessEmailInput,
  ): Promise<BusinessEmailModel> {
    const email = input.email.trim();

    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new BadRequestException('Invalid email address');
    }

    const normalizedEmail = email.toLowerCase();

    try {
      return await this.prisma.$transaction(
        async (transaction) => {
          const count = await transaction.businessEmail.count({
            where: {
              userBusinessId,
              replacesEmailId: null,
            },
          });

          if (count >= MAX_BUSINESS_EMAILS) {
            throw new BadRequestException(
              'A business account can have at most three email addresses',
            );
          }

          return transaction.businessEmail.create({
            data: {
              userBusinessId,
              email,
              normalizedEmail,
            },
            select: EMAIL_SELECT,
          });
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        (error.code === 'P2002' || error.code === 'P2034')
      ) {
        throw new ConflictException(
          'The email address already exists or the account was updated concurrently',
        );
      }

      throw error;
    }
  }

  async update(
    userBusinessId: string,
    emailId: string,
    input: UpdateBusinessEmailInput,
  ): Promise<BusinessEmailModel> {
    const email = input.email.trim();

    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new BadRequestException('Invalid email address');
    }

    const normalizedEmail = email.toLowerCase();

    try {
      return await this.prisma.$transaction(
        async (transaction) => {
          const current = await transaction.businessEmail.findFirst({
            where: {
              id: emailId,
              userBusinessId,
            },
            select: {
              id: true,
              normalizedEmail: true,
              replacesEmailId: true,
            },
          });

          if (!current) {
            throw new NotFoundException('Email address not found');
          }

          if (current.normalizedEmail === normalizedEmail) {
            const unchanged = await transaction.businessEmail.findFirst({
              where: {
                id: emailId,
                userBusinessId,
              },
              select: EMAIL_SELECT,
            });

            if (!unchanged) {
              throw new NotFoundException('Email address not found');
            }

            return unchanged;
          }

          const originalEmailId = current.replacesEmailId ?? current.id;

          const existingReplacement = await transaction.businessEmail.findFirst(
            {
              where: {
                userBusinessId,
                replacesEmailId: originalEmailId,
              },
              select: {
                id: true,
              },
            },
          );

          if (existingReplacement) {
            const updated = await transaction.businessEmail.updateMany({
              where: {
                id: existingReplacement.id,
                userBusinessId,
                verifiedAt: null,
              },
              data: {
                email,
                normalizedEmail,
                isPrimary: false,
                verificationCodeHash: null,
                verificationCodeExpiresAt: null,
                verificationAttempts: 0,
                lastVerificationSentAt: null,
              },
            });

            if (!updated.count) {
              throw new ConflictException(
                'The pending replacement could not be updated',
              );
            }

            const result = await transaction.businessEmail.findFirst({
              where: {
                id: existingReplacement.id,
                userBusinessId,
              },
              select: EMAIL_SELECT,
            });

            if (!result) {
              throw new NotFoundException('Email address not found');
            }

            return result;
          }

          return transaction.businessEmail.create({
            data: {
              userBusinessId,
              email,
              normalizedEmail,
              replacesEmailId: originalEmailId,
            },
            select: EMAIL_SELECT,
          });
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        (error.code === 'P2002' || error.code === 'P2034')
      ) {
        throw new ConflictException(
          'The email address already exists or was updated concurrently',
        );
      }

      throw error;
    }
  }

  async setPrimary(
    userBusinessId: string,
    emailId: string,
  ): Promise<BusinessEmailModel> {
    try {
      return await this.prisma.$transaction(
        async (transaction) => {
          const selected = await transaction.businessEmail.findFirst({
            where: {
              id: emailId,
              userBusinessId,
            },
            select: {
              id: true,
              verifiedAt: true,
            },
          });

          if (!selected) {
            throw new NotFoundException('Email address not found');
          }

          if (!selected.verifiedAt) {
            throw new BadRequestException(
              'Only verified email addresses can be primary',
            );
          }

          await transaction.businessEmail.updateMany({
            where: {
              userBusinessId,
              isPrimary: true,
            },
            data: { isPrimary: false },
          });

          const updated = await transaction.businessEmail.updateMany({
            where: {
              id: emailId,
              userBusinessId,
              verifiedAt: { not: null },
            },
            data: { isPrimary: true },
          });

          if (!updated.count) {
            throw new ConflictException(
              'The email address could not be selected as primary',
            );
          }

          const result = await transaction.businessEmail.findUnique({
            where: { id: emailId },
            select: EMAIL_SELECT,
          });

          if (!result) {
            throw new NotFoundException('Email address not found');
          }

          return result;
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        (error.code === 'P2002' || error.code === 'P2034')
      ) {
        throw new ConflictException(
          'The primary email was updated concurrently. Please retry.',
        );
      }

      throw error;
    }
  }

  async sendVerificationCode(
    userBusinessId: string,
    emailId: string,
  ): Promise<boolean> {
    const email = await this.prisma.businessEmail.findFirst({
      where: {
        id: emailId,
        userBusinessId,
      },
      select: {
        id: true,
        email: true,
        verifiedAt: true,
        lastVerificationSentAt: true,
      },
    });

    if (!email) {
      throw new NotFoundException('Email address not found');
    }

    if (email.verifiedAt) {
      throw new BadRequestException('Email address is already verified');
    }

    const now = new Date();

    if (email.lastVerificationSentAt) {
      const elapsed = now.getTime() - email.lastVerificationSentAt.getTime();

      if (elapsed < VERIFICATION_RESEND_INTERVAL_MS) {
        const remainingSeconds = Math.ceil(
          (VERIFICATION_RESEND_INTERVAL_MS - elapsed) / 1000,
        );

        throw new BadRequestException(
          `Please wait ${remainingSeconds} seconds before requesting another verification code`,
        );
      }
    }

    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    const verificationCodeHash = hashVerificationCode(code);

    const result = await this.prisma.businessEmail.updateMany({
      where: {
        id: emailId,
        userBusinessId,
        verifiedAt: null,
        lastVerificationSentAt: email.lastVerificationSentAt,
      },
      data: {
        verificationCodeHash,
        verificationCodeExpiresAt: new Date(
          now.getTime() + VERIFICATION_CODE_TTL_MS,
        ),
        verificationAttempts: 0,
        lastVerificationSentAt: now,
      },
    });

    if (!result.count) {
      throw new ConflictException(
        'Unable to generate a verification code. Please try again.',
      );
    }

    console.log(`[Business email verification] ${email.email}: ${code}`);

    return true;
  }

  async verifyCode(
    userBusinessId: string,
    emailId: string,
    code: string,
  ): Promise<BusinessEmailModel> {
    const normalizedCode = code.trim();

    if (!/^\d{6}$/.test(normalizedCode)) {
      throw new BadRequestException(
        'Verification code must be exactly 6 digits',
      );
    }

    const email = await this.prisma.businessEmail.findFirst({
      where: {
        id: emailId,
        userBusinessId,
      },
      select: {
        id: true,
        verifiedAt: true,
        verificationCodeHash: true,
        verificationCodeExpiresAt: true,
        verificationAttempts: true,
      },
    });

    if (!email) {
      throw new NotFoundException('Email address not found');
    }

    if (email.verifiedAt) {
      throw new BadRequestException('Email address is already verified');
    }

    if (!email.verificationCodeHash || !email.verificationCodeExpiresAt) {
      throw new BadRequestException(
        'No active verification code. Request a new code.',
      );
    }

    const now = new Date();

    if (email.verificationCodeExpiresAt <= now) {
      await this.prisma.businessEmail.updateMany({
        where: {
          id: emailId,
          userBusinessId,
          verificationCodeHash: email.verificationCodeHash,
        },
        data: {
          verificationCodeHash: null,
          verificationCodeExpiresAt: null,
          verificationAttempts: 0,
        },
      });

      throw new BadRequestException(
        'Verification code has expired. Request a new code.',
      );
    }

    if (email.verificationAttempts >= MAX_VERIFICATION_ATTEMPTS) {
      throw new BadRequestException(
        'Too many incorrect attempts. Request a new verification code.',
      );
    }

    const expectedHash = Buffer.from(email.verificationCodeHash, 'hex');
    const providedHash = Buffer.from(
      hashVerificationCode(normalizedCode),
      'hex',
    );

    if (
      expectedHash.length !== providedHash.length ||
      !timingSafeEqual(expectedHash, providedHash)
    ) {
      const result = await this.prisma.businessEmail.updateMany({
        where: {
          id: emailId,
          userBusinessId,
          verifiedAt: null,
          verificationCodeHash: email.verificationCodeHash,
          verificationAttempts: email.verificationAttempts,
          verificationCodeExpiresAt: { gt: now },
        },
        data: {
          verificationAttempts: { increment: 1 },
        },
      });

      if (!result.count) {
        throw new ConflictException(
          'Verification code changed. Request a new code.',
        );
      }

      if (email.verificationAttempts + 1 >= MAX_VERIFICATION_ATTEMPTS) {
        throw new BadRequestException(
          'Too many incorrect attempts. Request a new verification code.',
        );
      }

      throw new BadRequestException('Incorrect verification code');
    }

    try {
      return await this.prisma.$transaction(
        async (transaction) => {
          const current = await transaction.businessEmail.findFirst({
            where: {
              id: emailId,
              userBusinessId,
            },
            select: {
              id: true,
              verifiedAt: true,
              verificationCodeHash: true,
              verificationCodeExpiresAt: true,
              verificationAttempts: true,
              replacesEmailId: true,
            },
          });

          if (!current) {
            throw new NotFoundException('Email address not found');
          }

          if (current.verifiedAt) {
            throw new BadRequestException('Email address is already verified');
          }

          if (
            current.verificationCodeHash !== email.verificationCodeHash ||
            !current.verificationCodeExpiresAt ||
            current.verificationCodeExpiresAt <= now
          ) {
            throw new ConflictException(
              'Verification code changed or expired. Request a new code.',
            );
          }

          if (current.verificationAttempts >= MAX_VERIFICATION_ATTEMPTS) {
            throw new BadRequestException(
              'Too many incorrect attempts. Request a new verification code.',
            );
          }

          const previousEmail = current.replacesEmailId
            ? await transaction.businessEmail.findFirst({
                where: {
                  id: current.replacesEmailId,
                  userBusinessId,
                },
                select: {
                  id: true,
                  isPrimary: true,
                },
              })
            : null;

          const existingPrimary = await transaction.businessEmail.findFirst({
            where: {
              userBusinessId,
              isPrimary: true,
            },
            select: {
              id: true,
            },
          });

          const shouldBePrimary = Boolean(
            previousEmail?.isPrimary || !existingPrimary,
          );

          if (previousEmail?.isPrimary) {
            await transaction.businessEmail.updateMany({
              where: {
                id: previousEmail.id,
                userBusinessId,
                isPrimary: true,
              },
              data: {
                isPrimary: false,
              },
            });
          }

          const verified = await transaction.businessEmail.updateMany({
            where: {
              id: emailId,
              userBusinessId,
              verifiedAt: null,
              verificationCodeHash: email.verificationCodeHash,
              verificationCodeExpiresAt: { gt: now },
              verificationAttempts: { lt: MAX_VERIFICATION_ATTEMPTS },
            },
            data: {
              verifiedAt: now,
              isPrimary: shouldBePrimary,
              verificationCodeHash: null,
              verificationCodeExpiresAt: null,
              verificationAttempts: 0,
            },
          });

          if (!verified.count) {
            throw new ConflictException(
              'Unable to verify this email address. Please try again.',
            );
          }

          if (previousEmail) {
            await transaction.businessEmail.deleteMany({
              where: {
                id: previousEmail.id,
                userBusinessId,
                isPrimary: false,
              },
            });
          }

          const verifiedEmail = await transaction.businessEmail.findFirst({
            where: {
              id: emailId,
              userBusinessId,
            },
            select: EMAIL_SELECT,
          });

          if (!verifiedEmail) {
            throw new NotFoundException('Email address not found');
          }

          return verifiedEmail;
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        (error.code === 'P2002' || error.code === 'P2034')
      ) {
        throw new ConflictException(
          'Email verification conflicted with another account update. Please retry.',
        );
      }

      throw error;
    }
  }

  async delete(userBusinessId: string, emailId: string): Promise<boolean> {
    return this.prisma.$transaction(
      async (transaction) => {
        const email = await transaction.businessEmail.findFirst({
          where: {
            id: emailId,
            userBusinessId,
          },
          select: {
            id: true,
            isPrimary: true,
          },
        });

        if (!email) {
          throw new NotFoundException('Email address not found');
        }

        if (email.isPrimary) {
          throw new BadRequestException(
            'Set another verified email as primary before deleting this address',
          );
        }

        const result = await transaction.businessEmail.deleteMany({
          where: {
            id: emailId,
            userBusinessId,
            isPrimary: false,
          },
        });

        if (!result.count) {
          throw new ConflictException('The email address could not be deleted');
        }

        return true;
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );
  }
}

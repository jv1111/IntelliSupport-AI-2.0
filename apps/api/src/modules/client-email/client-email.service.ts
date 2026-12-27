import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  VERIFICATION_CODE_TTL_MS,
  MAX_VERIFICATION_ATTEMPTS,
  generateVerificationCode,
  getRemainingVerificationResendSeconds,
  hashVerificationCode,
  isVerificationCodeMatch,
} from '../../common/verification-code.js';
import { MailService } from '../mail/mail.service.js';
import { verificationCodeTemplate } from '../mail/templates/verification-code.template.js';
import { AddClientEmailInput } from './dto/add-client-email.input.js';
import { UpdateClientEmailInput } from './dto/update-client-email.input.js';
import type { ClientEmailModel } from './models/client-email.model.js';

const MAX_CLIENT_EMAILS = 3;
const VERIFICATION_EMAIL_SUBJECT = 'Your IntelliSupport AI verification code';

const EMAIL_SELECT = {
  id: true,
  email: true,
  isPrimary: true,
  verifiedAt: true,
  replacesEmailId: true,
  createdAt: true,
  updatedAt: true,
} as const;

function normalizeEmail(value: string) {
  const email = value.trim();

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new BadRequestException('Invalid email address');
  }

  return {
    email,
    normalizedEmail: email.toLowerCase(),
  };
}

@Injectable()
export class ClientEmailService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
  ) {}

  async findByOwner(userClientId: string): Promise<ClientEmailModel[]> {
    const emails = await this.prisma.clientEmail.findMany({
      where: { userClientId },
      select: EMAIL_SELECT,
      orderBy: { createdAt: 'asc' },
    });

    return emails.sort(
      (first, second) =>
        Number(second.isPrimary) - Number(first.isPrimary) ||
        Number(Boolean(second.verifiedAt)) -
          Number(Boolean(first.verifiedAt)) ||
        first.createdAt.getTime() - second.createdAt.getTime(),
    );
  }

  async add(
    userClientId: string,
    input: AddClientEmailInput,
  ): Promise<ClientEmailModel> {
    const { email, normalizedEmail } = normalizeEmail(input.email);

    try {
      return await this.prisma.$transaction(
        async (transaction) => {
          const verifiedEmail = await transaction.clientEmail.findFirst({
            where: {
              normalizedEmail,
              verifiedAt: { not: null },
              userClientId: { not: userClientId },
            },
            select: { id: true },
          });

          if (verifiedEmail) {
            throw new ConflictException(
              'This email address has already been verified by another client account.',
            );
          }

          const existingEmail = await transaction.clientEmail.findFirst({
            where: { userClientId, normalizedEmail },
            select: { id: true },
          });

          if (existingEmail) {
            throw new ConflictException(
              'This email address has already been added to this account.',
            );
          }

          const count = await transaction.clientEmail.count({
            where: {
              userClientId,
              replacesEmailId: null,
            },
          });

          if (count >= MAX_CLIENT_EMAILS) {
            throw new BadRequestException(
              'A client account can have at most three email addresses.',
            );
          }

          return transaction.clientEmail.create({
            data: {
              userClientId,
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
          'The email address already exists or the account was updated concurrently.',
        );
      }

      throw error;
    }
  }

  async update(
    userClientId: string,
    emailId: string,
    input: UpdateClientEmailInput,
  ): Promise<ClientEmailModel> {
    const { email, normalizedEmail } = normalizeEmail(input.email);

    try {
      return await this.prisma.$transaction(
        async (transaction) => {
          const current = await transaction.clientEmail.findFirst({
            where: { id: emailId, userClientId },
            select: {
              id: true,
              normalizedEmail: true,
              isPrimary: true,
              replacesEmailId: true,
            },
          });

          if (!current) {
            throw new NotFoundException('Email address not found.');
          }

          if (current.normalizedEmail === normalizedEmail) {
            return transaction.clientEmail.findUniqueOrThrow({
              where: { id: emailId },
              select: EMAIL_SELECT,
            });
          }

          const verifiedEmail = await transaction.clientEmail.findFirst({
            where: {
              normalizedEmail,
              verifiedAt: { not: null },
              userClientId: { not: userClientId },
            },
            select: { id: true },
          });

          if (verifiedEmail) {
            throw new ConflictException(
              'This email address has already been verified by another client account.',
            );
          }

          const duplicate = await transaction.clientEmail.findFirst({
            where: {
              userClientId,
              normalizedEmail,
              id: { not: emailId },
            },
            select: { id: true },
          });

          if (duplicate) {
            throw new ConflictException(
              'This email address has already been added to this account.',
            );
          }

          const updatedData = {
            email,
            normalizedEmail,
            isPrimary: false,
            verifiedAt: null,
            verificationCodeHash: null,
            verificationCodeExpiresAt: null,
            verificationAttempts: 0,
            lastVerificationSentAt: null,
          };

          if (current.replacesEmailId) {
            return transaction.clientEmail.update({
              where: { id: emailId },
              data: updatedData,
              select: EMAIL_SELECT,
            });
          }

          if (current.isPrimary) {
            const existingReplacement = await transaction.clientEmail.findFirst(
              {
                where: {
                  userClientId,
                  replacesEmailId: current.id,
                },
                select: { id: true },
              },
            );

            if (existingReplacement) {
              return transaction.clientEmail.update({
                where: { id: existingReplacement.id },
                data: updatedData,
                select: EMAIL_SELECT,
              });
            }

            return transaction.clientEmail.create({
              data: {
                userClientId,
                ...updatedData,
                replacesEmailId: current.id,
              },
              select: EMAIL_SELECT,
            });
          }

          return transaction.clientEmail.update({
            where: { id: emailId },
            data: updatedData,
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
          'The email address already exists or was updated concurrently.',
        );
      }

      throw error;
    }
  }

  async setPrimary(
    userClientId: string,
    emailId: string,
  ): Promise<ClientEmailModel> {
    try {
      return await this.prisma.$transaction(
        async (transaction) => {
          const selected = await transaction.clientEmail.findFirst({
            where: { id: emailId, userClientId },
            select: { id: true, verifiedAt: true },
          });

          if (!selected) {
            throw new NotFoundException('Email address not found.');
          }

          if (!selected.verifiedAt) {
            throw new BadRequestException(
              'Only verified email addresses can be set as primary.',
            );
          }

          await transaction.clientEmail.updateMany({
            where: { userClientId, isPrimary: true },
            data: { isPrimary: false },
          });

          return transaction.clientEmail.update({
            where: { id: emailId },
            data: { isPrimary: true },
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
          'The primary email was updated concurrently. Please retry.',
        );
      }

      throw error;
    }
  }

  async sendVerificationCode(
    userClientId: string,
    emailId: string,
  ): Promise<boolean> {
    const email = await this.prisma.clientEmail.findFirst({
      where: { id: emailId, userClientId },
      select: {
        id: true,
        email: true,
        verifiedAt: true,
        lastVerificationSentAt: true,
      },
    });

    if (!email) {
      throw new NotFoundException('Email address not found.');
    }

    if (email.verifiedAt) {
      throw new BadRequestException('Email address is already verified.');
    }

    const now = new Date();
    const remainingSeconds = getRemainingVerificationResendSeconds(
      email.lastVerificationSentAt,
      now,
    );

    if (remainingSeconds > 0) {
      throw new BadRequestException(
        `Please wait ${remainingSeconds} seconds before requesting another verification code.`,
      );
    }

    const code = generateVerificationCode();
    const verificationCodeHash = hashVerificationCode(code, 'client-email');

    const result = await this.prisma.clientEmail.updateMany({
      where: {
        id: emailId,
        userClientId,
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

    try {
      const html = verificationCodeTemplate({
        title: 'Verify your email address',
        heading: 'Verify your email address',
        description:
          'Use the code below to verify this email address for your client account.',
        code,
        expiresInMinutes: VERIFICATION_CODE_TTL_MS / 60_000,
        footerMessage:
          'If you did not request this code, you can safely ignore this email.',
      });

      await this.mailService.sendEmail({
        to: email.email,
        subject: VERIFICATION_EMAIL_SUBJECT,
        html,
      });
    } catch (error) {
      await this.prisma.clientEmail.updateMany({
        where: {
          id: emailId,
          userClientId,
          verificationCodeHash,
        },
        data: {
          verificationCodeHash: null,
          verificationCodeExpiresAt: null,
          lastVerificationSentAt: email.lastVerificationSentAt,
        },
      });

      throw error;
    }

    return true;
  }

  async getVerificationResendSeconds(
    userClientId: string,
    emailId: string,
  ): Promise<number> {
    const email = await this.prisma.clientEmail.findFirst({
      where: { id: emailId, userClientId },
      select: { lastVerificationSentAt: true },
    });

    if (!email) {
      throw new NotFoundException('Email address not found.');
    }

    return getRemainingVerificationResendSeconds(
      email.lastVerificationSentAt,
      new Date(),
    );
  }

  async verifyCode(
    userClientId: string,
    emailId: string,
    code: string,
  ): Promise<ClientEmailModel> {
    const normalizedCode = code.trim();

    if (!/^\d{6}$/.test(normalizedCode)) {
      throw new BadRequestException(
        'Verification code must be exactly 6 digits.',
      );
    }

    const email = await this.prisma.clientEmail.findFirst({
      where: { id: emailId, userClientId },
      select: {
        id: true,
        email: true,
        normalizedEmail: true,
        verifiedAt: true,
        verificationCodeHash: true,
        verificationCodeExpiresAt: true,
        verificationAttempts: true,
      },
    });

    if (!email) {
      throw new NotFoundException('Email address not found.');
    }

    if (email.verifiedAt) {
      throw new BadRequestException('Email address is already verified.');
    }

    if (!email.verificationCodeHash || !email.verificationCodeExpiresAt) {
      throw new BadRequestException(
        'No active verification code. Request a new code.',
      );
    }

    const now = new Date();

    if (email.verificationCodeExpiresAt <= now) {
      await this.prisma.clientEmail.updateMany({
        where: {
          id: emailId,
          userClientId,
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

    if (
      !isVerificationCodeMatch(
        email.verificationCodeHash,
        normalizedCode,
        'client-email',
      )
    ) {
      const result = await this.prisma.clientEmail.updateMany({
        where: {
          id: emailId,
          userClientId,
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

      throw new BadRequestException('Incorrect verification code.');
    }

    try {
      return await this.prisma.$transaction(
        async (transaction) => {
          const current = await transaction.clientEmail.findFirst({
            where: {
              id: emailId,
              userClientId,
              verifiedAt: null,
            },
            select: {
              id: true,
              email: true,
              normalizedEmail: true,
              verifiedAt: true,
              verificationCodeHash: true,
              verificationCodeExpiresAt: true,
              verificationAttempts: true,
              replacesEmailId: true,
            },
          });

          if (
            !current ||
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

          const verifiedByAnotherClient =
            await transaction.clientEmail.findFirst({
              where: {
                normalizedEmail: current.normalizedEmail,
                verifiedAt: { not: null },
                userClientId: { not: userClientId },
              },
              select: { id: true },
            });

          if (verifiedByAnotherClient) {
            throw new ConflictException(
              'This email address has already been verified by another client account.',
            );
          }

          const previousEmail = current.replacesEmailId
            ? await transaction.clientEmail.findFirst({
                where: {
                  id: current.replacesEmailId,
                  userClientId,
                },
                select: {
                  id: true,
                  isPrimary: true,
                },
              })
            : null;

          const existingPrimary = await transaction.clientEmail.findFirst({
            where: { userClientId, isPrimary: true },
            select: { id: true },
          });

          const shouldBePrimary = Boolean(
            previousEmail?.isPrimary || !existingPrimary,
          );

          if (previousEmail?.isPrimary) {
            await transaction.clientEmail.updateMany({
              where: {
                id: previousEmail.id,
                userClientId,
                isPrimary: true,
              },
              data: { isPrimary: false },
            });
          }

          const verified = await transaction.clientEmail.updateMany({
            where: {
              id: emailId,
              userClientId,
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

          await transaction.clientEmail.deleteMany({
            where: {
              normalizedEmail: current.normalizedEmail,
              userClientId: { not: userClientId },
              verifiedAt: null,
            },
          });

          if (previousEmail) {
            await transaction.clientEmail.deleteMany({
              where: {
                id: previousEmail.id,
                userClientId,
                isPrimary: false,
              },
            });
          }

          const verifiedEmail = await transaction.clientEmail.findFirst({
            where: { id: emailId, userClientId },
            select: EMAIL_SELECT,
          });

          if (!verifiedEmail) {
            throw new NotFoundException('Email address not found.');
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

  async delete(userClientId: string, emailId: string): Promise<boolean> {
    return this.prisma.$transaction(
      async (transaction) => {
        const email = await transaction.clientEmail.findFirst({
          where: { id: emailId, userClientId },
          select: { id: true, isPrimary: true },
        });

        if (!email) {
          throw new NotFoundException('Email address not found.');
        }

        if (email.isPrimary) {
          throw new BadRequestException(
            'Set another verified email address as primary before deleting this one.',
          );
        }

        const result = await transaction.clientEmail.deleteMany({
          where: {
            id: emailId,
            userClientId,
            isPrimary: false,
          },
        });

        if (!result.count) {
          throw new ConflictException(
            'The email address could not be deleted.',
          );
        }

        return true;
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );
  }
}

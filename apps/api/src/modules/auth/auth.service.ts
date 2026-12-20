import { createHash, randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import {
  changePasswordSchema,
  resetPasswordSchema,
  signUpSchema,
} from '@intellisupport/validations/auth';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  VERIFICATION_CODE_TTL_MS,
  VERIFICATION_RESEND_INTERVAL_MS,
  MAX_VERIFICATION_ATTEMPTS,
  assertVerificationCodeConfigured,
  generateVerificationCode,
  getRemainingVerificationResendSeconds,
  hashVerificationCode,
  isVerificationCodeMatch,
} from '../../common/verification-code.js';
import type { AuthUser } from './models/auth-user.model.js';
import type { RegisterInput } from './dto/register.input.js';
import type { UpdatePasswordInput } from './dto/update-password.input.js';
import type { LoginInput } from './dto/login.input.js';
import { PasswordService } from './password.service.js';
import { SessionsService } from '../sessions/sessions.service.js';
import { StoreService } from '../store/store.service.js';
import { MailService } from '../mail/mail.service.js';
import { verificationCodeTemplate } from '../mail/templates/verification-code.template.js';
import type { CompleteGoogleOnboardingInput } from './dto/complete-google-onboarding.input.js';
import { GoogleAuthService } from './google-auth.service.js';

const PASSWORD_RESET_TOKEN_TTL_MS = 15 * 60 * 1000;
const PASSWORD_RESET_EMAIL_SUBJECT =
  'Your IntelliSupport AI password reset code';
const PASSWORD_RESET_MESSAGE =
  'If the email address is associated with a verified business account, a verification code will be sent.';

const INVALID_PASSWORD_RESET_CODE = 'Invalid or expired verification code.';
const INVALID_PASSWORD_RESET_TOKEN =
  'This password reset link is invalid or has expired.';

function hashPasswordResetToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export interface AuthenticatedLogin {
  user: AuthUser;
  sessionToken: string;
  expiresAt: Date;
}

export interface AuthenticatedGoogleLogin {
  requiresOnboarding: boolean;
  sessionToken: string;
  expiresAt: Date;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sessionsService: SessionsService,
    private readonly passwordService: PasswordService,
    private readonly storeService: StoreService,
    private readonly mailService: MailService,
    private readonly googleAuthService: GoogleAuthService,
  ) {}

  async register(input: RegisterInput): Promise<AuthUser> {
    const validation = signUpSchema.safeParse(input);

    if (!validation.success) {
      throw new BadRequestException(
        validation.error.issues.map((issue) => issue.message),
      );
    }

    const { username, password, storeName } = validation.data;
    const passwordHash = await this.passwordService.hashPassword(password);

    try {
      const user = await this.prisma.$transaction(async (transaction) => {
        const createdUser = await transaction.userBusiness.create({
          data: {
            username,
            passwordHash,
          },
        });

        await this.storeService.createForBusiness(
          createdUser.id,
          storeName,
          transaction,
        );

        return createdUser;
      });

      return {
        id: user.id,
        username,
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const target = error.meta?.target;
        const targets = Array.isArray(target) ? target : [target];
        const isStoreNameConflict = targets.some((field) => {
          const value = String(field).toLowerCase();
          return (
            value === 'name' || value === 'slug' || value.includes('store_name')
          );
        });

        throw new ConflictException(
          isStoreNameConflict
            ? 'Store name already exists'
            : 'Username already exists',
        );
      }

      throw error;
    }
  }

  async login(input: LoginInput): Promise<AuthenticatedLogin> {
    const username =
      typeof input.username === 'string' ? input.username.trim() : '';
    const password = typeof input.password === 'string' ? input.password : '';

    if (!username) {
      throw new BadRequestException('Username is required');
    }

    if (!password) {
      throw new BadRequestException('Password is required');
    }

    const user = await this.prisma.userBusiness.findUnique({
      where: { username },
      select: { id: true, username: true, passwordHash: true },
    });

    if (
      !user?.passwordHash ||
      !(await this.passwordService.verifyPassword(password, user.passwordHash))
    ) {
      throw new UnauthorizedException('Invalid username or password');
    }

    const { sessionToken, expiresAt } = await this.sessionsService.create({
      type: 'business',
      userId: user.id,
    });

    return {
      user: {
        id: user.id,
        username: user.username ?? username,
      },
      sessionToken,
      expiresAt,
    };
  }

  async googleLogin(
    code: string,
    origin: string,
  ): Promise<AuthenticatedGoogleLogin> {
    const identity = await this.googleAuthService.verifyAuthorizationCode(
      code,
      origin,
    );

    const linkedAccount = await this.prisma.oAuthAccount.findUnique({
      where: {
        provider_providerSubject: {
          provider: 'google',
          providerSubject: identity.subject,
        },
      },
      select: { userBusinessId: true },
    });

    if (linkedAccount) {
      return this.createGoogleSession(linkedAccount.userBusinessId);
    }

    const verifiedEmail = await this.prisma.businessEmail.findFirst({
      where: {
        normalizedEmail: identity.email,
        verifiedAt: { not: null },
      },
      select: { userBusinessId: true },
    });

    if (verifiedEmail) {
      return this.linkGoogleAccount(
        verifiedEmail.userBusinessId,
        identity.subject,
      );
    }

    try {
      return await this.prisma.$transaction(async (transaction) => {
        await transaction.businessEmail.deleteMany({
          where: {
            normalizedEmail: identity.email,
            verifiedAt: null,
          },
        });

        const user = await transaction.userBusiness.create({
          data: {},
        });

        await transaction.businessEmail.create({
          data: {
            userBusinessId: user.id,
            email: identity.email,
            normalizedEmail: identity.email,
            isPrimary: true,
            verifiedAt: new Date(),
          },
        });

        await transaction.oAuthAccount.create({
          data: {
            userBusinessId: user.id,
            provider: 'google',
            providerSubject: identity.subject,
          },
        });

        const session = await this.sessionsService.createOnboarding(
          user.id,
          transaction,
        );

        return {
          requiresOnboarding: true,
          ...session,
        };
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const duplicateAccount = await this.prisma.oAuthAccount.findUnique({
          where: {
            provider_providerSubject: {
              provider: 'google',
              providerSubject: identity.subject,
            },
          },
          select: { userBusinessId: true },
        });

        if (duplicateAccount) {
          return this.createGoogleSession(duplicateAccount.userBusinessId);
        }

        const duplicateVerifiedEmail =
          await this.prisma.businessEmail.findFirst({
            where: {
              normalizedEmail: identity.email,
              verifiedAt: { not: null },
            },
            select: { userBusinessId: true },
          });

        if (duplicateVerifiedEmail) {
          return this.linkGoogleAccount(
            duplicateVerifiedEmail.userBusinessId,
            identity.subject,
          );
        }

        throw new ConflictException(
          'This Google account is already registered.',
        );
      }

      throw error;
    }
  }

  async completeGoogleOnboarding(
    userBusinessId: string,
    onboardingToken: string,
    input: CompleteGoogleOnboardingInput,
  ): Promise<AuthenticatedLogin> {
    const validation = signUpSchema
      .pick({ username: true, storeName: true })
      .safeParse(input);

    if (!validation.success) {
      throw new BadRequestException(
        validation.error.issues.map((issue) => issue.message),
      );
    }

    const { username, storeName } = validation.data;

    try {
      return await this.prisma.$transaction(async (transaction) => {
        const account = await transaction.userBusiness.findUnique({
          where: { id: userBusinessId },
          select: {
            username: true,
            store: { select: { id: true } },
          },
        });

        if (!account || account.username || account.store) {
          throw new ConflictException(
            'This business account has already completed onboarding.',
          );
        }

        const updated = await transaction.userBusiness.updateMany({
          where: {
            id: userBusinessId,
            username: null,
          },
          data: { username },
        });

        if (updated.count !== 1) {
          throw new ConflictException(
            'This business account has already completed onboarding.',
          );
        }

        await this.storeService.createForBusiness(
          userBusinessId,
          storeName,
          transaction,
        );

        const session = await this.sessionsService.rotateOnboarding(
          userBusinessId,
          onboardingToken,
          transaction,
        );

        return {
          user: { id: userBusinessId, username },
          ...session,
        };
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const target = error.meta?.target;
        const targets = Array.isArray(target) ? target : [target];
        const isStoreNameConflict = targets.some((field) => {
          const value = String(field).toLowerCase();
          return (
            value === 'name' || value === 'slug' || value.includes('store_name')
          );
        });

        throw new ConflictException(
          isStoreNameConflict
            ? 'Store name already exists'
            : 'Username already exists',
        );
      }

      throw error;
    }
  }

  async updatePassword(
    userBusinessId: string,
    input: UpdatePasswordInput,
  ): Promise<boolean> {
    const validation = changePasswordSchema.safeParse({
      currentPassword: input.currentPassword,
      newPassword: input.newPassword,
      confirmPassword: input.newPassword,
    });

    if (!validation.success) {
      throw new BadRequestException(
        validation.error.issues.map((issue) => issue.message),
      );
    }

    const { currentPassword, newPassword } = validation.data;

    const user = await this.prisma.userBusiness.findUnique({
      where: { id: userBusinessId },
      select: { passwordHash: true },
    });

    if (
      !user?.passwordHash ||
      !(await this.passwordService.verifyPassword(
        currentPassword,
        user.passwordHash,
      ))
    ) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const passwordHash = await this.passwordService.hashPassword(newPassword);

    await this.prisma.userBusiness.update({
      where: { id: userBusinessId },
      data: { passwordHash },
    });

    return true;
  }

  async requestPasswordReset(
    emailInput: string,
  ): Promise<{ challengeId: string; message: string; resendSeconds: number }> {
    const email =
      typeof emailInput === 'string' ? emailInput.trim().toLowerCase() : '';

    if (
      !email ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      throw new BadRequestException('Enter a valid email address');
    }

    assertVerificationCodeConfigured('password-reset');

    const businessEmail = await this.prisma.businessEmail.findFirst({
      where: {
        normalizedEmail: email,
        verifiedAt: { not: null },
      },
      select: {
        id: true,
        email: true,
        userBusinessId: true,
      },
    });

    if (!businessEmail) {
      const existingBusinessEmail = await this.prisma.businessEmail.findFirst({
        where: { normalizedEmail: email },
        select: { id: true },
      });

      if (existingBusinessEmail) {
        throw new BadRequestException(
          'This email address has not been verified. Verify it in your business account before requesting a password reset.',
        );
      }

      throw new BadRequestException(
        'This email address is not associated with a business account.',
      );
    }

    const now = new Date();
    const recentChallenge = await this.prisma.passwordResetChallenge.findFirst({
      where: {
        userBusinessId: businessEmail.userBusinessId,
        businessEmailId: businessEmail.id,
        createdAt: {
          gt: new Date(now.getTime() - VERIFICATION_RESEND_INTERVAL_MS),
        },
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        attempts: true,
        expiresAt: true,
        consumedAt: true,
        createdAt: true,
      },
    });

    if (recentChallenge) {
      const canVerify =
        !recentChallenge.consumedAt &&
        recentChallenge.expiresAt > now &&
        recentChallenge.attempts < MAX_VERIFICATION_ATTEMPTS;

      return {
        challengeId: canVerify
          ? recentChallenge.id
          : randomBytes(32).toString('hex'),
        message: PASSWORD_RESET_MESSAGE,
        resendSeconds: getRemainingVerificationResendSeconds(
          recentChallenge.createdAt,
          now,
        ),
      };
    }

    const challengeId = randomBytes(32).toString('hex');
    const code = generateVerificationCode();
    const codeHash = hashVerificationCode(code, 'password-reset');

    await this.prisma.$transaction(async (transaction) => {
      await transaction.passwordResetChallenge.updateMany({
        where: {
          userBusinessId: businessEmail.userBusinessId,
          businessEmailId: businessEmail.id,
          consumedAt: null,
        },
        data: { consumedAt: now },
      });

      await transaction.passwordResetChallenge.create({
        data: {
          id: challengeId,
          userBusinessId: businessEmail.userBusinessId,
          businessEmailId: businessEmail.id,
          codeHash,
          expiresAt: new Date(now.getTime() + VERIFICATION_CODE_TTL_MS),
        },
      });
    });

    try {
      await this.mailService.sendEmail({
        to: businessEmail.email,
        subject: PASSWORD_RESET_EMAIL_SUBJECT,
        html: verificationCodeTemplate({
          title: 'Password reset code',
          heading: 'Reset your password',
          description:
            'Use the verification code below to continue resetting your business account password.',
          code,
          expiresInMinutes: VERIFICATION_CODE_TTL_MS / 60_000,
          footerMessage:
            'If you did not request a password reset, you can safely ignore this email.',
        }),
      });
    } catch {
      await this.prisma.passwordResetChallenge.deleteMany({
        where: { id: challengeId, codeHash },
      });

      return {
        challengeId: randomBytes(32).toString('hex'),
        message: PASSWORD_RESET_MESSAGE,
        resendSeconds: 0,
      };
    }

    return {
      challengeId,
      message: PASSWORD_RESET_MESSAGE,
      resendSeconds: getRemainingVerificationResendSeconds(now, now),
    };
  }

  async verifyPasswordResetCode(
    challengeIdInput: string,
    codeInput: string,
  ): Promise<{ token: string; expiresAt: Date }> {
    const challengeId =
      typeof challengeIdInput === 'string' ? challengeIdInput.trim() : '';
    const code = typeof codeInput === 'string' ? codeInput.trim() : '';

    if (!/^[a-f0-9]{64}$/.test(challengeId) || !/^\d{6}$/.test(code)) {
      throw new BadRequestException(INVALID_PASSWORD_RESET_CODE);
    }

    const challenge = await this.prisma.passwordResetChallenge.findUnique({
      where: { id: challengeId },
      select: {
        id: true,
        userBusinessId: true,
        codeHash: true,
        expiresAt: true,
        attempts: true,
        consumedAt: true,
      },
    });

    if (!challenge || challenge.consumedAt) {
      throw new BadRequestException(INVALID_PASSWORD_RESET_CODE);
    }

    const now = new Date();

    if (challenge.expiresAt <= now) {
      await this.prisma.passwordResetChallenge.updateMany({
        where: {
          id: challenge.id,
          consumedAt: null,
        },
        data: { consumedAt: now },
      });

      throw new BadRequestException(INVALID_PASSWORD_RESET_CODE);
    }

    if (challenge.attempts >= MAX_VERIFICATION_ATTEMPTS) {
      throw new BadRequestException(
        'Maximum verification attempts reached. Request a new code.',
      );
    }

    if (!isVerificationCodeMatch(challenge.codeHash, code, 'password-reset')) {
      const result = await this.prisma.passwordResetChallenge.updateMany({
        where: {
          id: challenge.id,
          codeHash: challenge.codeHash,
          consumedAt: null,
          expiresAt: { gt: now },
          attempts: challenge.attempts,
        },
        data: {
          attempts: { increment: 1 },
        },
      });

      if (!result.count) {
        throw new BadRequestException(INVALID_PASSWORD_RESET_CODE);
      }

      if (challenge.attempts + 1 >= MAX_VERIFICATION_ATTEMPTS) {
        throw new BadRequestException(
          'Maximum verification attempts reached. Request a new code.',
        );
      }

      throw new BadRequestException(INVALID_PASSWORD_RESET_CODE);
    }

    const token = randomBytes(32).toString('base64url');
    const tokenHash = hashPasswordResetToken(token);
    const expiresAt = new Date(now.getTime() + PASSWORD_RESET_TOKEN_TTL_MS);

    await this.prisma.$transaction(async (transaction) => {
      const consumed = await transaction.passwordResetChallenge.updateMany({
        where: {
          id: challenge.id,
          codeHash: challenge.codeHash,
          consumedAt: null,
          expiresAt: { gt: now },
          attempts: challenge.attempts,
        },
        data: { consumedAt: now },
      });

      if (!consumed.count) {
        throw new BadRequestException(INVALID_PASSWORD_RESET_CODE);
      }

      await transaction.passwordResetToken.updateMany({
        where: {
          userBusinessId: challenge.userBusinessId,
          consumedAt: null,
        },
        data: { consumedAt: now },
      });

      await transaction.passwordResetToken.create({
        data: {
          userBusinessId: challenge.userBusinessId,
          tokenHash,
          expiresAt,
        },
      });
    });

    return { token, expiresAt };
  }

  async resetPassword(input: {
    token: string;
    newPassword: string;
    confirmPassword: string;
  }): Promise<{ success: true }> {
    const validation = resetPasswordSchema.safeParse({
      newPassword: input?.newPassword,
      confirmPassword: input?.confirmPassword,
    });

    if (!validation.success) {
      throw new BadRequestException(
        validation.error.issues.map((issue) => issue.message),
      );
    }

    const token = typeof input?.token === 'string' ? input.token.trim() : '';

    if (!token) {
      throw new BadRequestException(INVALID_PASSWORD_RESET_TOKEN);
    }

    const tokenHash = hashPasswordResetToken(token);
    const resetToken = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        userBusinessId: true,
        expiresAt: true,
        consumedAt: true,
      },
    });

    if (!resetToken || resetToken.consumedAt) {
      throw new BadRequestException(INVALID_PASSWORD_RESET_TOKEN);
    }

    const now = new Date();

    if (resetToken.expiresAt <= now) {
      await this.prisma.passwordResetToken.updateMany({
        where: {
          id: resetToken.id,
          consumedAt: null,
        },
        data: { consumedAt: now },
      });

      throw new BadRequestException(INVALID_PASSWORD_RESET_TOKEN);
    }

    const passwordHash = await this.passwordService.hashPassword(
      validation.data.newPassword,
    );

    await this.prisma.$transaction(async (transaction) => {
      const consumed = await transaction.passwordResetToken.updateMany({
        where: {
          id: resetToken.id,
          consumedAt: null,
          expiresAt: { gt: now },
        },
        data: { consumedAt: now },
      });

      if (!consumed.count) {
        throw new BadRequestException(INVALID_PASSWORD_RESET_TOKEN);
      }

      await transaction.userBusiness.update({
        where: { id: resetToken.userBusinessId },
        data: { passwordHash },
      });
    });

    return { success: true };
  }

  private async linkGoogleAccount(
    userBusinessId: string,
    providerSubject: string,
  ): Promise<AuthenticatedGoogleLogin> {
    try {
      await this.prisma.oAuthAccount.create({
        data: {
          userBusinessId,
          provider: 'google',
          providerSubject,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const linkedAccount = await this.prisma.oAuthAccount.findUnique({
          where: {
            provider_providerSubject: {
              provider: 'google',
              providerSubject,
            },
          },
          select: { userBusinessId: true },
        });

        if (linkedAccount) {
          return this.createGoogleSession(linkedAccount.userBusinessId);
        }
      }

      throw error;
    }

    return this.createGoogleSession(userBusinessId);
  }

  private async createGoogleSession(
    userBusinessId: string,
  ): Promise<AuthenticatedGoogleLogin> {
    const account = await this.prisma.userBusiness.findUnique({
      where: { id: userBusinessId },
      select: {
        username: true,
        store: { select: { id: true } },
      },
    });

    if (!account) {
      throw new UnauthorizedException('Google account is not available');
    }

    if (!account.username && !account.store) {
      const session =
        await this.sessionsService.createOnboarding(userBusinessId);

      return {
        requiresOnboarding: true,
        ...session,
      };
    }

    if (account.username && account.store) {
      const session = await this.sessionsService.create({
        type: 'business',
        userId: userBusinessId,
      });

      return {
        requiresOnboarding: false,
        ...session,
      };
    }

    throw new ConflictException(
      'This business account requires administrative assistance.',
    );
  }
}

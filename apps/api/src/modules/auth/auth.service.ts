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
import type { AuthUser } from './models/auth-user.model.js';
import type { RegisterInput } from './dto/register.input.js';
import type { UpdatePasswordInput } from './dto/update-password.input.js';
import type { LoginInput } from './dto/login.input.js';
import { PasswordService } from '../security/password.service.js';
import { SessionsService } from '../sessions/sessions.service.js';
import { StoreService } from '../store/store.service.js';
import type { CompleteGoogleOnboardingInput } from './dto/complete-google-onboarding.input.js';
import { GoogleAuthService } from './google-auth.service.js';
import { getBusinessAccountConflict } from './auth-errors.js';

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
      const conflict = getBusinessAccountConflict(error);

      if (conflict) {
        throw conflict;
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
        provider_providerSubject_accountType: {
          provider: 'google',
          providerSubject: identity.subject,
          accountType: 'business',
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
            accountType: 'business',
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
            provider_providerSubject_accountType: {
              provider: 'google',
              providerSubject: identity.subject,
              accountType: 'business',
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
      const conflict = getBusinessAccountConflict(error);

      if (conflict) {
        throw conflict;
      }

      throw error;
    }
  }

  async hasPassword(userBusinessId: string): Promise<boolean> {
    const user = await this.prisma.userBusiness.findUnique({
      where: { id: userBusinessId },
      select: { passwordHash: true },
    });

    if (!user) {
      throw new UnauthorizedException('Business account is unavailable');
    }

    return user.passwordHash !== null;
  }

  async updatePassword(
    userBusinessId: string,
    input: UpdatePasswordInput,
  ): Promise<boolean> {
    const user = await this.prisma.userBusiness.findUnique({
      where: { id: userBusinessId },
      select: { passwordHash: true },
    });

    if (!user) {
      throw new UnauthorizedException('Business account is unavailable');
    }

    const validation = user.passwordHash
      ? changePasswordSchema.safeParse({
          currentPassword: input.currentPassword ?? '',
          newPassword: input.newPassword,
          confirmPassword: input.confirmPassword,
        })
      : resetPasswordSchema.safeParse({
          newPassword: input.newPassword,
          confirmPassword: input.confirmPassword,
        });

    if (!validation.success) {
      throw new BadRequestException(
        validation.error.issues.map((issue) => issue.message),
      );
    }

    if (
      user.passwordHash &&
      !(await this.passwordService.verifyPassword(
        input.currentPassword ?? '',
        user.passwordHash,
      ))
    ) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const passwordHash = await this.passwordService.hashPassword(
      input.newPassword,
    );

    const updated = await this.prisma.userBusiness.updateMany({
      where: {
        id: userBusinessId,
        passwordHash: user.passwordHash,
      },
      data: { passwordHash },
    });

    if (updated.count !== 1) {
      throw new ConflictException('Password has changed. Please try again.');
    }

    return true;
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
          accountType: 'business',
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const linkedAccount = await this.prisma.oAuthAccount.findUnique({
          where: {
            provider_providerSubject_accountType: {
              provider: 'google',
              providerSubject,
              accountType: 'business',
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
    userBusinessId: string | null,
  ): Promise<AuthenticatedGoogleLogin> {
    if (!userBusinessId) {
      throw new ConflictException(
        'This Google account is already registered as a client account.',
      );
    }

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

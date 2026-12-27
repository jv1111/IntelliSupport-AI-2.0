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
import { PasswordService } from '../security/password.service.js';
import { SessionsService } from '../sessions/sessions.service.js';
import { GoogleAuthService } from '../auth/google-auth.service.js';
import type { ClientAuthInput } from './dto/client-auth.input.js';
import type { CompleteGoogleClientOnboardingInput } from './dto/complete-google-client-onboarding.input.js';
import type { UpdatePasswordInput } from '../auth/dto/update-password.input.js';
import type { ClientAuthUser } from './models/client-auth-user.model.js';

const clientSignUpSchema = signUpSchema.omit({ storeName: true });

export interface AuthenticatedClientLogin {
  user: ClientAuthUser;
  sessionToken: string;
  expiresAt: Date;
}

export interface AuthenticatedClientGoogleLogin {
  requiresOnboarding: boolean;
  sessionToken: string;
  expiresAt: Date;
}

@Injectable()
export class ClientAuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordService: PasswordService,
    private readonly sessionsService: SessionsService,
    private readonly googleAuthService: GoogleAuthService,
  ) {}

  async googleLogin(
    code: string,
    origin: string,
  ): Promise<AuthenticatedClientGoogleLogin> {
    const identity = await this.googleAuthService.verifyAuthorizationCode(
      code,
      origin,
    );

    const linkedAccount = await this.prisma.oAuthAccount.findUnique({
      where: {
        provider_providerSubject_accountType: {
          provider: 'google',
          providerSubject: identity.subject,
          accountType: 'client',
        },
      },
      select: { userClientId: true },
    });

    if (linkedAccount?.userClientId) {
      return this.createGoogleSession(
        linkedAccount.userClientId,
        identity.email,
      );
    }

    const existingClientEmail = await this.prisma.userClient.findUnique({
      where: { verifiedEmail: identity.email },
      select: { id: true },
    });

    if (existingClientEmail) {
      throw new ConflictException(
        `The email address ${identity.email} has already been verified by another client account.`,
      );
    }

    try {
      return await this.prisma.$transaction(async (transaction) => {
        const user = await transaction.userClient.create({
          data: {
            verifiedEmail: identity.email,
          },
          select: { id: true },
        });

        await transaction.oAuthAccount.create({
          data: {
            userClientId: user.id,
            provider: 'google',
            providerSubject: identity.subject,
            accountType: 'client',
          },
        });

        await transaction.clientEmail.create({
          data: {
            userClientId: user.id,
            email: identity.email,
            normalizedEmail: identity.email.toLowerCase(),
            isPrimary: true,
            verifiedAt: new Date(),
          },
        });

        const session = await this.sessionsService.createClientOnboarding(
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
              accountType: 'client',
            },
          },
          select: { userClientId: true },
        });

        if (duplicateAccount?.userClientId) {
          return this.createGoogleSession(
            duplicateAccount.userClientId,
            identity.email,
          );
        }

        const duplicateEmail = await this.prisma.userClient.findUnique({
          where: { verifiedEmail: identity.email },
          select: { id: true },
        });

        if (duplicateEmail) {
          throw new ConflictException(
            `The email address ${identity.email} has already been verified by another client account.`,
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
    userClientId: string,
    onboardingToken: string,
    input: CompleteGoogleClientOnboardingInput,
  ): Promise<AuthenticatedClientLogin> {
    const validation = signUpSchema.pick({ username: true }).safeParse(input);

    if (!validation.success) {
      throw new BadRequestException(
        validation.error.issues.map((issue) => issue.message),
      );
    }

    const { username } = validation.data;

    try {
      return await this.prisma.$transaction(async (transaction) => {
        const account = await transaction.userClient.findUnique({
          where: { id: userClientId },
          select: { username: true },
        });

        if (!account || account.username) {
          throw new ConflictException(
            'This client account has already completed onboarding.',
          );
        }

        const updated = await transaction.userClient.updateMany({
          where: {
            id: userClientId,
            username: null,
          },
          data: { username },
        });

        if (updated.count !== 1) {
          throw new ConflictException(
            'This client account has already completed onboarding.',
          );
        }

        const session = await this.sessionsService.rotateClientOnboarding(
          userClientId,
          onboardingToken,
          transaction,
        );

        return {
          user: {
            id: userClientId,
            username,
          },
          ...session,
        };
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('This username is already taken.');
      }

      throw error;
    }
  }

  async register(input: ClientAuthInput): Promise<ClientAuthUser> {
    const validation = clientSignUpSchema.safeParse(input);

    if (!validation.success) {
      throw new BadRequestException(
        validation.error.issues.map((issue) => issue.message),
      );
    }

    const { username, password } = validation.data;
    const passwordHash = await this.passwordService.hashPassword(password);

    try {
      const user = await this.prisma.userClient.create({
        data: {
          username,
          passwordHash,
        },
        select: {
          id: true,
          username: true,
        },
      });

      return {
        id: user.id,
        username: user.username ?? username,
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('This username is already taken.');
      }

      throw error;
    }
  }

  async login(input: ClientAuthInput): Promise<AuthenticatedClientLogin> {
    const username =
      typeof input.username === 'string' ? input.username.trim() : '';
    const password = typeof input.password === 'string' ? input.password : '';

    if (!username) {
      throw new BadRequestException('Username is required');
    }

    if (!password) {
      throw new BadRequestException('Password is required');
    }

    const user = await this.prisma.userClient.findUnique({
      where: { username },
      select: {
        id: true,
        username: true,
        passwordHash: true,
      },
    });

    if (
      !user?.username ||
      !user.passwordHash ||
      !(await this.passwordService.verifyPassword(password, user.passwordHash))
    ) {
      throw new UnauthorizedException('Invalid username or password');
    }

    const { sessionToken, expiresAt } = await this.sessionsService.create({
      type: 'client',
      userId: user.id,
    });

    return {
      user: {
        id: user.id,
        username: user.username,
      },
      sessionToken,
      expiresAt,
    };
  }

  async hasPassword(userClientId: string): Promise<boolean> {
    const user = await this.prisma.userClient.findUnique({
      where: { id: userClientId },
      select: { passwordHash: true },
    });

    if (!user) {
      throw new UnauthorizedException('Client account is unavailable');
    }

    return user.passwordHash !== null;
  }

  async updatePassword(
    userClientId: string,
    input: UpdatePasswordInput,
  ): Promise<boolean> {
    const user = await this.prisma.userClient.findUnique({
      where: { id: userClientId },
      select: { passwordHash: true },
    });

    if (!user) {
      throw new UnauthorizedException('Client account is unavailable');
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

    const updated = await this.prisma.userClient.updateMany({
      where: {
        id: userClientId,
        passwordHash: user.passwordHash,
      },
      data: { passwordHash },
    });

    if (updated.count !== 1) {
      throw new ConflictException('Password has changed. Please try again.');
    }

    return true;
  }

  private async createGoogleSession(
    userClientId: string,
    verifiedEmail: string,
  ): Promise<AuthenticatedClientGoogleLogin> {
    const account = await this.prisma.userClient.findUnique({
      where: { id: userClientId },
      select: {
        username: true,
        verifiedEmail: true,
      },
    });

    if (!account) {
      throw new UnauthorizedException('Google account is not available');
    }

    if (account.verifiedEmail !== verifiedEmail) {
      try {
        await this.prisma.userClient.update({
          where: { id: userClientId },
          data: { verifiedEmail },
        });
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2002'
        ) {
          throw new ConflictException(
            `The email address ${verifiedEmail} has already been verified by another client account.`,
          );
        }

        throw error;
      }
    }

    if (!account.username) {
      const session =
        await this.sessionsService.createClientOnboarding(userClientId);

      return {
        requiresOnboarding: true,
        ...session,
      };
    }

    const session = await this.sessionsService.create({
      type: 'client',
      userId: userClientId,
    });

    return {
      requiresOnboarding: false,
      ...session,
    };
  }
}

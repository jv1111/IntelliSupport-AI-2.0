import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import {
  changePasswordSchema,
  signUpSchema,
} from '@intellisupport/validations/auth';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { AuthUser } from './models/auth-user.model.js';
import type { RegisterInput } from './dto/register.input.js';
import type { UpdatePasswordInput } from './dto/update-password.input.js';
import type { LoginInput } from './dto/login.input.js';
import { PasswordService } from './services/password.service.js';
import { SessionsService } from '../sessions/sessions.service.js';
import { StoreService } from '../store/store.service.js';

export interface AuthenticatedLogin {
  user: AuthUser;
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
}

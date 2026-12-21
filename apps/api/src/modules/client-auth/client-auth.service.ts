import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { signUpSchema } from '@intellisupport/validations/auth';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { PasswordService } from '../security/password.service.js';
import { SessionsService } from '../sessions/sessions.service.js';
import type { ClientAuthInput } from './dto/client-auth.input.js';
import type { ClientAuthUser } from './models/client-auth-user.model.js';

const clientSignUpSchema = signUpSchema.omit({ storeName: true });

export interface AuthenticatedClientLogin {
  user: ClientAuthUser;
  sessionToken: string;
  expiresAt: Date;
}

@Injectable()
export class ClientAuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordService: PasswordService,
    private readonly sessionsService: SessionsService,
  ) {}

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

      return user;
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
      !user?.passwordHash ||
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
}

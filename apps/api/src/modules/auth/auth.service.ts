import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { signUpSchema } from '@intellisupport/validations/auth';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { AuthUser } from './models/auth-user.model.js';
import type { RegisterInput } from './dto/register.input.js';
import { PasswordService } from './services/password.service.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordService: PasswordService,
  ) {}

  async register(input: RegisterInput): Promise<AuthUser> {
    const validation = signUpSchema.safeParse(input);

    if (!validation.success) {
      throw new BadRequestException(
        validation.error.issues.map((issue) => issue.message),
      );
    }

    const { username, password } = validation.data;
    const passwordHash = await this.passwordService.hashPassword(password);

    try {
      const user = await this.prisma.userBusiness.create({
        data: {
          username,
          passwordHash,
        },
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
        throw new ConflictException('Username already exists');
      }

      throw error;
    }
  }
}

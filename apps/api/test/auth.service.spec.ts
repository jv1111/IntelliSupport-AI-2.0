import { BadRequestException, ConflictException } from '@nestjs/common';
import { Prisma } from '../src/generated/prisma/client.js';
import { compare } from 'bcryptjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { PasswordService } from '../src/modules/auth/services/password.service.js';

type CreateUser = (args: {
  data: {
    username: string;
    passwordHash: string;
  };
}) => Promise<{
  id: string;
  username: string;
  passwordHash: string;
}>;

describe('AuthService', () => {
  const create = vi.fn<CreateUser>();

  const service = new AuthService(
    {
      userBusiness: { create },
    } as unknown as PrismaService,
    new PasswordService(),
  );

  beforeEach(() => {
    create.mockReset();
  });

  describe('register', () => {
    it('should register a user and hash the password', async () => {
      create.mockResolvedValue({
        id: 'user-id',
        username: 'jeremy',
        passwordHash: 'stored-hash',
      });

      const result = await service.register({
        username: '  jeremy  ',
        password: 'Password123',
      });

      expect(result).toEqual({
        id: 'user-id',
        username: 'jeremy',
      });

      expect(create).toHaveBeenCalledTimes(1);

      const savedData = create.mock.calls[0]![0].data;

      expect(savedData.username).toBe('jeremy');
      expect(savedData.passwordHash).not.toBe('Password123');
      expect(await compare('Password123', savedData.passwordHash)).toBe(true);

      expect(result).not.toHaveProperty('passwordHash');
    });

    it('should reject usernames shorter than three characters', async () => {
      await expect(
        service.register({
          username: 'ab',
          password: 'Password123',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(create).not.toHaveBeenCalled();
    });

    it('should reject passwords without a letter and number', async () => {
      await expect(
        service.register({
          username: 'jeremy',
          password: 'passwordonly',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(create).not.toHaveBeenCalled();
    });

    it('should reject duplicate usernames', async () => {
      create.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
          code: 'P2002',
          clientVersion: '7.10.1',
        }),
      );

      await expect(
        service.register({
          username: 'jeremy',
          password: 'Password123',
        }),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });
});

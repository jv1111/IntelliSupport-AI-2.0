import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { Prisma } from '../src/generated/prisma/client.js';
import { compare } from 'bcryptjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { PasswordService } from '../src/modules/auth/services/password.service.js';
import type {
  SessionOwner,
  SessionsService,
} from '../src/modules/sessions/sessions.service.js';

type CreateUser = (args: {
  data: {
    username: string;
    passwordHash: string;
    store: {
      create: {
        name: string;
      };
    };
  };
}) => Promise<{
  id: string;
  username: string;
  passwordHash: string;
}>;

type FindUser = (args: {
  where: { username: string };
  select: { id: true; username: true; passwordHash: true };
}) => Promise<{
  id: string;
  username: string | null;
  passwordHash: string | null;
} | null>;

type CreateSession = (owner: SessionOwner) => Promise<{
  sessionToken: string;
  expiresAt: Date;
}>;

describe('AuthService', () => {
  const create = vi.fn<CreateUser>();
  const findUnique = vi.fn<FindUser>();
  const createSession = vi.fn<CreateSession>();
  const passwordService = new PasswordService();

  const service = new AuthService(
    {
      userBusiness: { create, findUnique },
    } as unknown as PrismaService,
    { create: createSession } as unknown as SessionsService,
    passwordService,
  );

  beforeEach(() => {
    create.mockReset();
    findUnique.mockReset();
    createSession.mockReset();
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
        storeName: '  Jeremy Store  ',
        password: 'Password123',
      });

      expect(result).toEqual({
        id: 'user-id',
        username: 'jeremy',
      });

      expect(create).toHaveBeenCalledTimes(1);

      const savedData = create.mock.calls[0]![0].data;

      expect(savedData.username).toBe('jeremy');
      expect(savedData.store.create.name).toBe('Jeremy Store');
      expect(savedData.passwordHash).not.toBe('Password123');
      expect(await compare('Password123', savedData.passwordHash)).toBe(true);

      expect(result).not.toHaveProperty('passwordHash');
    });

    it('should reject usernames shorter than three characters', async () => {
      await expect(
        service.register({
          username: 'ab',
          storeName: 'Test Store',
          password: 'Password123',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(create).not.toHaveBeenCalled();
    });

    it('should reject an empty store name', async () => {
      await expect(
        service.register({
          username: 'jeremy',
          storeName: '   ',
          password: 'Password123',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(create).not.toHaveBeenCalled();
    });

    it('should reject passwords without a letter and number', async () => {
      await expect(
        service.register({
          username: 'jeremy',
          storeName: 'Test Store',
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
          meta: { target: ['username'] },
        }),
      );

      await expect(
        service.register({
          username: 'jeremy',
          storeName: 'Test Store',
          password: 'Password123',
        }),
      ).rejects.toThrow('Username already exists');
    });

    it('should reject duplicate store names', async () => {
      create.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
          code: 'P2002',
          clientVersion: '7.10.1',
          meta: { target: ['name'] },
        }),
      );

      await expect(
        service.register({
          username: 'another-user',
          storeName: 'Existing Store',
          password: 'Password123',
        }),
      ).rejects.toThrow('Store name already exists');
    });
  });

  describe('login', () => {
    it('should authenticate a user and create an expiring session', async () => {
      const passwordHash = await passwordService.hashPassword('Password123');
      findUnique.mockResolvedValue({
        id: 'user-id',
        username: 'jeremy',
        passwordHash,
      });
      const lifetimeMs = 30 * 24 * 60 * 60 * 1000;
      const startedAt = Date.now();
      const expiresAt = new Date(startedAt + lifetimeMs);

      createSession.mockResolvedValue({
        sessionToken: 'session-token',
        expiresAt,
      });

      const result = await service.login({
        username: '  jeremy  ',
        password: 'Password123',
      });
      const endedAt = Date.now();

      expect(result.user).toEqual({ id: 'user-id', username: 'jeremy' });
      expect(result.sessionToken).toBe('session-token');
      expect(result.expiresAt.getTime()).toBeGreaterThanOrEqual(
        startedAt + lifetimeMs,
      );
      expect(result.expiresAt.getTime()).toBeLessThanOrEqual(
        endedAt + lifetimeMs,
      );
      expect(findUnique).toHaveBeenCalledWith({
        where: { username: 'jeremy' },
        select: { id: true, username: true, passwordHash: true },
      });
      expect(createSession).toHaveBeenCalledTimes(1);
      expect(createSession).toHaveBeenCalledWith({
        type: 'business',
        userId: 'user-id',
      });
    });

    it('should reject invalid credentials without creating a session', async () => {
      findUnique.mockResolvedValue(null);

      await expect(
        service.login({ username: 'jeremy', password: 'Password123' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(createSession).not.toHaveBeenCalled();
    });

    it('should reject an incorrect password without creating a session', async () => {
      findUnique.mockResolvedValue({
        id: 'user-id',
        username: 'jeremy',
        passwordHash: await passwordService.hashPassword('Password123'),
      });

      await expect(
        service.login({ username: 'jeremy', password: 'Password456' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(createSession).not.toHaveBeenCalled();
    });

    it('should reject a blank username before querying users', async () => {
      await expect(
        service.login({ username: '   ', password: 'Password123' }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(findUnique).not.toHaveBeenCalled();
      expect(createSession).not.toHaveBeenCalled();
    });

    it('should reject an empty password before querying users', async () => {
      await expect(
        service.login({ username: 'jeremy', password: '' }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(findUnique).not.toHaveBeenCalled();
      expect(createSession).not.toHaveBeenCalled();
    });

    it('should reject users without a stored password hash', async () => {
      findUnique.mockResolvedValue({
        id: 'user-id',
        username: 'jeremy',
        passwordHash: null,
      });

      await expect(
        service.login({ username: 'jeremy', password: 'Password123' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(createSession).not.toHaveBeenCalled();
    });
  });
});

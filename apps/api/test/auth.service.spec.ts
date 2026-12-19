import { createHash } from 'node:crypto';
import { ConflictException } from '@nestjs/common';
import { compare } from 'bcryptjs';
import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { prisma } from './infrastructure/test-database.js';
import { createBusinessFixture } from './infrastructure/test-fixtures.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { PasswordService } from '../src/modules/auth/password.service.js';
import { SessionsService } from '../src/modules/sessions/sessions.service.js';
import { StoreService } from '../src/modules/store/store.service.js';
import { MailService } from '../src/modules/mail/mail.service.js';

describe('AuthService', () => {
  const passwordService = new PasswordService();
  const sessionsService = new SessionsService(prisma);
  const storeService = new StoreService(prisma);
  const mailService = new MailService();
  const service = new AuthService(
    prisma,
    sessionsService,
    passwordService,
    storeService,
    mailService,
  );

  describe('register', () => {
    it('should register a user, create a store, and hash the password', async () => {
      const result = await service.register({
        username: 'jeremy',
        storeName: 'Jeremy Store',
        password: 'Password123',
      });

      expect(result).toEqual({
        id: expect.any(String),
        username: 'jeremy',
      });
      expect(result).not.toHaveProperty('passwordHash');

      const savedUser = await prisma.userBusiness.findUnique({
        where: { username: 'jeremy' },
        include: { store: true },
      });

      expect(savedUser).not.toBeNull();
      expect(savedUser?.store?.name).toBe('Jeremy Store');
      expect(savedUser?.passwordHash).not.toBe('Password123');
      expect(await compare('Password123', savedUser!.passwordHash!)).toBe(true);
    });

    it('should reject usernames shorter than three characters', async () => {
      await expect(
        service.register({
          username: 'ab',
          storeName: 'Test Store',
          password: 'Password123',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(await prisma.userBusiness.count()).toBe(0);
    });

    it('should reject an empty store name', async () => {
      await expect(
        service.register({
          username: 'jeremy',
          storeName: '   ',
          password: 'Password123',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(await prisma.userBusiness.count()).toBe(0);
    });

    it('should reject passwords without a letter and number', async () => {
      await expect(
        service.register({
          username: 'jeremy',
          storeName: 'Test Store',
          password: 'passwordonly',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(await prisma.userBusiness.count()).toBe(0);
    });

    it('should reject duplicate usernames using the database unique constraint', async () => {
      await createBusinessFixture({ username: 'jeremy' });

      await expect(
        service.register({
          username: 'jeremy',
          storeName: 'Another Store',
          password: 'Password123',
        }),
      ).rejects.toThrow('Username already exists');

      expect(await prisma.userBusiness.count()).toBe(1);
    });

    it('should reject duplicate store names using the database unique constraint', async () => {
      await createBusinessFixture({ storeName: 'Existing Store' });

      await expect(
        service.register({
          username: 'another-user',
          storeName: 'Existing Store',
          password: 'Password123',
        }),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(await prisma.userBusiness.count()).toBe(1);
    });
  });

  describe('login', () => {
    it('should authenticate a user and persist an expiring hashed session', async () => {
      const passwordHash = await passwordService.hashPassword('Password123');

      const user = await createBusinessFixture({
        username: 'jeremy',
        passwordHash,
      });

      const lifetimeMs = 30 * 24 * 60 * 60 * 1000;
      const startedAt = Date.now();

      const result = await service.login({
        username: '  jeremy  ',
        password: 'Password123',
      });

      const endedAt = Date.now();
      const tokenHash = createHash('sha256')
        .update(result.sessionToken)
        .digest('hex');

      expect(result.user).toEqual({
        id: user.id,
        username: 'jeremy',
      });

      expect(result.sessionToken).toBeTruthy();
      expect(result.expiresAt.getTime()).toBeGreaterThanOrEqual(
        startedAt + lifetimeMs,
      );
      expect(result.expiresAt.getTime()).toBeLessThanOrEqual(
        endedAt + lifetimeMs,
      );

      const savedSession = await prisma.session.findUnique({
        where: { tokenHash },
      });

      expect(savedSession).not.toBeNull();
      expect(savedSession?.userBusinessId).toBe(user.id);
      expect(savedSession?.tokenHash).not.toBe(result.sessionToken);
      expect(savedSession?.expiresAt).toEqual(result.expiresAt);
    });

    it('should reject invalid credentials without creating a session', async () => {
      await expect(
        service.login({
          username: 'unknown-user',
          password: 'Password123',
        }),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(await prisma.session.count()).toBe(0);
    });

    it('should reject an incorrect password without creating a session', async () => {
      await createBusinessFixture({
        username: 'jeremy',
        passwordHash: await passwordService.hashPassword('Password123'),
      });

      await expect(
        service.login({
          username: 'jeremy',
          password: 'Password456',
        }),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(await prisma.session.count()).toBe(0);
    });

    it('should reject a blank username', async () => {
      await expect(
        service.login({
          username: '   ',
          password: 'Password123',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(await prisma.session.count()).toBe(0);
    });

    it('should reject an empty password', async () => {
      await expect(
        service.login({
          username: 'jeremy',
          password: '',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(await prisma.session.count()).toBe(0);
    });

    it('should reject users without a stored password hash', async () => {
      await prisma.userBusiness.create({
        data: {
          username: 'jeremy',
          passwordHash: null,
        },
      });

      await expect(
        service.login({
          username: 'jeremy',
          password: 'Password123',
        }),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(await prisma.session.count()).toBe(0);
    });
  });
});

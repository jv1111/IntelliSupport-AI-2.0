import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { prisma } from './infrastructure/test-database.js';
import { createBusinessFixture } from './infrastructure/test-fixtures.js';
import { SessionsService } from '../src/modules/sessions/sessions.service.js';

describe('SessionsService', () => {
  const service = new SessionsService(prisma);

  it('should create a hashed expiring business session', async () => {
    const user = await createBusinessFixture();
    const lifetimeMs = 30 * 24 * 60 * 60 * 1000;
    const startedAt = Date.now();

    const result = await service.create({
      type: 'business',
      userId: user.id,
    });

    const endedAt = Date.now();
    const tokenHash = createHash('sha256')
      .update(result.sessionToken)
      .digest('hex');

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
    expect(savedSession?.userClientId).toBeNull();
    expect(savedSession?.tokenHash).not.toBe(result.sessionToken);
    expect(savedSession?.expiresAt).toEqual(result.expiresAt);
  });

  it('should create a session for a client owner', async () => {
    const result = await service.create({
      type: 'client',
      userId: 'test-client-id',
    });

    const tokenHash = createHash('sha256')
      .update(result.sessionToken)
      .digest('hex');

    const savedSession = await prisma.session.findUnique({
      where: { tokenHash },
    });

    expect(savedSession).not.toBeNull();
    expect(savedSession?.userClientId).toBe('test-client-id');
    expect(savedSession?.userBusinessId).toBeNull();
  });

  it('should validate an active business session', async () => {
    const user = await createBusinessFixture({ username: 'jeremy' });

    const { sessionToken } = await service.create({
      type: 'business',
      userId: user.id,
    });

    const result = await service.validate(sessionToken);

    expect(result).toEqual({
      id: user.id,
      username: 'jeremy',
    });
  });

  it('should reject and delete an expired session', async () => {
    const user = await createBusinessFixture();

    const sessionToken = 'expired-test-session-token';
    const tokenHash = createHash('sha256').update(sessionToken).digest('hex');

    const expiredSession = await prisma.session.create({
      data: {
        userBusinessId: user.id,
        tokenHash,
        expiresAt: new Date(Date.now() - 60_000),
      },
    });

    const result = await service.validate(sessionToken);

    expect(result).toBeNull();

    const savedSession = await prisma.session.findUnique({
      where: { id: expiredSession.id },
    });

    expect(savedSession).toBeNull();
  });

  it('should return null when the session does not exist', async () => {
    const result = await service.validate('invalid-session-token');

    expect(result).toBeNull();
  });

  it('should revoke a session using its token hash', async () => {
    const user = await createBusinessFixture();

    const { sessionToken } = await service.create({
      type: 'business',
      userId: user.id,
    });

    const tokenHash = createHash('sha256').update(sessionToken).digest('hex');

    expect(
      await prisma.session.findUnique({ where: { tokenHash } }),
    ).not.toBeNull();

    await service.revoke(sessionToken);

    expect(
      await prisma.session.findUnique({ where: { tokenHash } }),
    ).toBeNull();
  });
});

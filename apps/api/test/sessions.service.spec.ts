import { createHash } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { SessionsService } from '../src/modules/sessions/sessions.service.js';

type SessionData = {
  id: string;
  expiresAt: Date;
  userBusiness: {
    id: string;
    username: string | null;
  } | null;
};

type CreateSession = (args: {
  data: {
    userBusinessId?: string;
    userClientId?: string;
    tokenHash: string;
    expiresAt: Date;
  };
}) => Promise<void>;

type FindSession = (args: {
  where: { tokenHash: string };
  select: {
    id: true;
    expiresAt: true;
    userBusiness: {
      select: {
        id: true;
        username: true;
      };
    };
  };
}) => Promise<SessionData | null>;

type DeleteSessions = (args: {
  where: {
    id?: string;
    tokenHash?: string;
  };
}) => Promise<{ count: number }>;

describe('SessionsService', () => {
  const create = vi.fn<CreateSession>();
  const findUnique = vi.fn<FindSession>();
  const deleteMany = vi.fn<DeleteSessions>();

  const service = new SessionsService(
    {
      session: { create, findUnique, deleteMany },
    } as unknown as PrismaService,
  );

  beforeEach(() => {
    create.mockReset();
    findUnique.mockReset();
    deleteMany.mockReset();
  });

  it('should create a hashed expiring business session', async () => {
    const lifetimeMs = 30 * 24 * 60 * 60 * 1000;
    const startedAt = Date.now();

    const result = await service.create({
      type: 'business',
      userId: 'business-id',
    });

    const endedAt = Date.now();

    expect(result.sessionToken).toBeTruthy();
    expect(result.expiresAt.getTime()).toBeGreaterThanOrEqual(
      startedAt + lifetimeMs,
    );
    expect(result.expiresAt.getTime()).toBeLessThanOrEqual(
      endedAt + lifetimeMs,
    );
    expect(create).toHaveBeenCalledTimes(1);

    const savedData = create.mock.calls[0]![0].data;

    expect(savedData.userBusinessId).toBe('business-id');
    expect(savedData.userClientId).toBeUndefined();
    expect(savedData.tokenHash).toBe(
      createHash('sha256').update(result.sessionToken).digest('hex'),
    );
    expect(savedData.tokenHash).not.toBe(result.sessionToken);
    expect(savedData.expiresAt).toEqual(result.expiresAt);
  });

  it('should create a session for a client owner', async () => {
    await service.create({
      type: 'client',
      userId: 'client-id',
    });

    expect(create).toHaveBeenCalledTimes(1);

    const savedData = create.mock.calls[0]![0].data;

    expect(savedData.userClientId).toBe('client-id');
    expect(savedData.userBusinessId).toBeUndefined();
  });

  it('should validate an active business session', async () => {
    const sessionToken = 'session-token';

    findUnique.mockResolvedValue({
      id: 'session-id',
      expiresAt: new Date(Date.now() + 60_000),
      userBusiness: {
        id: 'business-id',
        username: 'jeremy',
      },
    });

    const result = await service.validate(sessionToken);

    expect(result).toEqual({
      id: 'business-id',
      username: 'jeremy',
    });

    expect(findUnique).toHaveBeenCalledWith({
      where: {
        tokenHash: createHash('sha256')
          .update(sessionToken)
          .digest('hex'),
      },
      select: {
        id: true,
        expiresAt: true,
        userBusiness: {
          select: {
            id: true,
            username: true,
          },
        },
      },
    });

    expect(deleteMany).not.toHaveBeenCalled();
  });

  it('should reject and delete an expired session', async () => {
    findUnique.mockResolvedValue({
      id: 'session-id',
      expiresAt: new Date(Date.now() - 60_000),
      userBusiness: {
        id: 'business-id',
        username: 'jeremy',
      },
    });

    deleteMany.mockResolvedValue({ count: 1 });

    const result = await service.validate('session-token');

    expect(result).toBeNull();
    expect(deleteMany).toHaveBeenCalledWith({
      where: { id: 'session-id' },
    });
  });

  it('should return null when the session does not exist', async () => {
    findUnique.mockResolvedValue(null);

    const result = await service.validate('invalid-token');

    expect(result).toBeNull();
    expect(deleteMany).not.toHaveBeenCalled();
  });

  it('should revoke a session using its token hash', async () => {
    const sessionToken = 'session-token';

    deleteMany.mockResolvedValue({ count: 1 });

    await service.revoke(sessionToken);

    expect(deleteMany).toHaveBeenCalledWith({
      where: {
        tokenHash: createHash('sha256')
          .update(sessionToken)
          .digest('hex'),
      },
    });
  });
});

import { describe, expect, it } from 'vitest';
import { prisma } from './infrastructure/test-database.js';
import { createBusinessFixture } from './infrastructure/test-fixtures.js';

describe('PostgreSQL test infrastructure', () => {
  it('should persist and retrieve records using the real Prisma client', async () => {
    const created = await createBusinessFixture();

    const retrieved = await prisma.userBusiness.findUnique({
      where: {
        id: created.id,
      },
      include: {
        store: true,
      },
    });

    expect(retrieved).not.toBeNull();
    expect(retrieved?.id).toBe(created.id);
    expect(retrieved?.store?.id).toBe(created.store.id);

    expect(
      await prisma.userBusiness.count({
        where: { id: created.id },
      }),
    ).toBe(1);
  });

  it('should enforce actual PostgreSQL unique constraints', async () => {
    const created = await createBusinessFixture();

    await expect(
      prisma.userBusiness.create({
        data: {
          username: created.username,
          passwordHash: 'another-test-hash',
        },
      }),
    ).rejects.toMatchObject({
      code: 'P2002',
    });
  });
});

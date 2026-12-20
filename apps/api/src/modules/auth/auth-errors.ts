import { ConflictException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';

export function getBusinessAccountConflict(
  error: unknown,
): ConflictException | null {
  if (
    !(error instanceof Prisma.PrismaClientKnownRequestError) ||
    error.code !== 'P2002'
  ) {
    return null;
  }

  const target = error.meta?.target;
  const targets = Array.isArray(target) ? target : [target];

  const isStoreNameConflict = targets.some((field) => {
    const value = String(field).toLowerCase();

    return value === 'name' || value === 'slug' || value.includes('store_name');
  });

  return new ConflictException(
    isStoreNameConflict
      ? 'Store name already exists'
      : 'Username already exists',
  );
}

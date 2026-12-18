import { Injectable } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service.js';

const SESSION_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

export type SessionOwner =
  { type: 'business'; userId: string } | { type: 'client'; userId: string };

export interface CreatedSession {
  sessionToken: string;
  expiresAt: Date;
}

export interface SessionUser {
  id: string;
  username: string;
}

@Injectable()
export class SessionsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(owner: SessionOwner): Promise<CreatedSession> {
    const sessionToken = randomBytes(32).toString('base64url');
    const tokenHash = this.hashToken(sessionToken);
    const expiresAt = new Date(Date.now() + SESSION_LIFETIME_MS);

    await this.prisma.session.create({
      data: {
        ...(owner.type === 'business'
          ? { userBusinessId: owner.userId }
          : { userClientId: owner.userId }),
        tokenHash,
        expiresAt,
      },
    });

    return {
      sessionToken,
      expiresAt,
    };
  }

  async validate(sessionToken: string): Promise<SessionUser | null> {
    if (!sessionToken) {
      return null;
    }

    const session = await this.prisma.session.findUnique({
      where: {
        tokenHash: this.hashToken(sessionToken),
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

    if (!session) {
      return null;
    }

    if (session.expiresAt.getTime() <= Date.now()) {
      await this.prisma.session.deleteMany({
        where: { id: session.id },
      });

      return null;
    }

    if (!session.userBusiness?.username) {
      return null;
    }

    return {
      id: session.userBusiness.id,
      username: session.userBusiness.username,
    };
  }

  async revoke(sessionToken: string): Promise<void> {
    if (!sessionToken) {
      return;
    }

    await this.prisma.session.deleteMany({
      where: {
        tokenHash: this.hashToken(sessionToken),
      },
    });
  }

  async revokeAllForBusiness(userBusinessId: string): Promise<void> {
    await this.prisma.session.deleteMany({
      where: { userBusinessId },
    });
  }

  private hashToken(sessionToken: string): string {
    return createHash('sha256').update(sessionToken).digest('hex');
  }
}

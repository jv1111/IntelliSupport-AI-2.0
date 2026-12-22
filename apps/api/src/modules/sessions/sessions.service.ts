import { Injectable, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { Prisma } from '../../generated/prisma/client.js';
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

export interface OnboardingSessionUser {
  id: string;
}

@Injectable()
export class SessionsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    owner: SessionOwner,
    transaction?: Prisma.TransactionClient,
  ): Promise<CreatedSession> {
    return this.createSession(owner, false, transaction);
  }

  async createOnboarding(
    userId: string,
    transaction?: Prisma.TransactionClient,
  ): Promise<CreatedSession> {
    return this.createSession({ type: 'business', userId }, true, transaction);
  }

  async createClientOnboarding(
    userId: string,
    transaction?: Prisma.TransactionClient,
  ): Promise<CreatedSession> {
    return this.createSession({ type: 'client', userId }, true, transaction);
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
        isOnboarding: true,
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

    if (await this.deleteIfExpired(session.id, session.expiresAt)) {
      return null;
    }

    if (session.isOnboarding || !session.userBusiness?.username) {
      return null;
    }

    return {
      id: session.userBusiness.id,
      username: session.userBusiness.username,
    };
  }

  async validateClient(sessionToken: string): Promise<SessionUser | null> {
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
        isOnboarding: true,
        userClient: {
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

    if (await this.deleteIfExpired(session.id, session.expiresAt)) {
      return null;
    }

    if (session.isOnboarding || !session.userClient?.username) {
      return null;
    }

    return {
      id: session.userClient.id,
      username: session.userClient.username,
    };
  }

  async validateOnboarding(
    sessionToken: string,
  ): Promise<OnboardingSessionUser | null> {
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
        isOnboarding: true,
        userBusiness: {
          select: {
            id: true,
            username: true,
            store: {
              select: { id: true },
            },
          },
        },
      },
    });

    if (!session) {
      return null;
    }

    if (await this.deleteIfExpired(session.id, session.expiresAt)) {
      return null;
    }

    if (
      !session.isOnboarding ||
      !session.userBusiness ||
      session.userBusiness.username ||
      session.userBusiness.store
    ) {
      return null;
    }

    return {
      id: session.userBusiness.id,
    };
  }

  async validateClientOnboarding(
    sessionToken: string,
  ): Promise<OnboardingSessionUser | null> {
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
        isOnboarding: true,
        userClient: {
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

    if (await this.deleteIfExpired(session.id, session.expiresAt)) {
      return null;
    }

    if (
      !session.isOnboarding ||
      !session.userClient ||
      session.userClient.username
    ) {
      return null;
    }

    return {
      id: session.userClient.id,
    };
  }

  async rotateClientOnboarding(
    userId: string,
    onboardingToken: string,
    transaction: Prisma.TransactionClient,
  ): Promise<CreatedSession> {
    const result = await transaction.session.deleteMany({
      where: {
        tokenHash: this.hashToken(onboardingToken),
        userClientId: userId,
        isOnboarding: true,
        expiresAt: { gt: new Date() },
      },
    });

    if (result.count !== 1) {
      throw new UnauthorizedException(
        'Onboarding session is invalid or expired',
      );
    }

    return this.createSession({ type: 'client', userId }, false, transaction);
  }

  async rotateOnboarding(
    userId: string,
    onboardingToken: string,
    transaction: Prisma.TransactionClient,
  ): Promise<CreatedSession> {
    const result = await transaction.session.deleteMany({
      where: {
        tokenHash: this.hashToken(onboardingToken),
        userBusinessId: userId,
        isOnboarding: true,
        expiresAt: { gt: new Date() },
      },
    });

    if (result.count !== 1) {
      throw new UnauthorizedException(
        'Onboarding session is invalid or expired',
      );
    }

    return this.createSession({ type: 'business', userId }, false, transaction);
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

  private async createSession(
    owner: SessionOwner,
    isOnboarding: boolean,
    transaction?: Prisma.TransactionClient,
  ): Promise<CreatedSession> {
    const sessionToken = randomBytes(32).toString('base64url');
    const tokenHash = this.hashToken(sessionToken);
    const expiresAt = new Date(Date.now() + SESSION_LIFETIME_MS);

    const client = transaction ?? this.prisma;

    await client.session.create({
      data: {
        ...(owner.type === 'business'
          ? { userBusinessId: owner.userId }
          : { userClientId: owner.userId }),
        tokenHash,
        expiresAt,
        isOnboarding,
      },
    });

    return {
      sessionToken,
      expiresAt,
    };
  }

  private async deleteIfExpired(
    sessionId: string,
    expiresAt: Date,
  ): Promise<boolean> {
    if (expiresAt.getTime() > Date.now()) {
      return false;
    }

    await this.prisma.session.deleteMany({
      where: { id: sessionId },
    });

    return true;
  }

  private hashToken(sessionToken: string): string {
    return createHash('sha256').update(sessionToken).digest('hex');
  }
}

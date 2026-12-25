import {
  OnGatewayConnection,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { SESSION_COOKIE_NAME } from '../auth/session-cookie.js';
import { CLIENT_SESSION_COOKIE_NAME } from '../client-auth/client-session-cookie.js';
import { SessionsService } from '../sessions/sessions.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { ConversationModel } from './models/conversation.model.js';
import { isAutoReply } from './models/conversation-message.model.js';

function getAllowedOrigins(): string[] {
  return (
    process.env.CORS_ORIGINS ?? 'http://localhost:3000,http://localhost:3001'
  )
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

@WebSocketGateway({
  cors: {
    origin: (origin, callback) => {
      callback(
        null,
        typeof origin === 'string' && getAllowedOrigins().includes(origin),
      );
    },
    credentials: true,
  },
})
export class ConversationsGateway implements OnGatewayConnection {
  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly sessionsService: SessionsService,
    private readonly prisma: PrismaService,
  ) {}

  async handleConnection(client: Socket): Promise<void> {
    try {
      const origin = client.handshake.headers.origin;

      if (typeof origin !== 'string' || !getAllowedOrigins().includes(origin)) {
        client.disconnect(true);
        return;
      }

      const role = client.handshake.auth?.role;
      const cookieHeader = client.handshake.headers.cookie;

      if (role === 'business') {
        const sessionToken = this.getCookieValue(
          cookieHeader,
          SESSION_COOKIE_NAME,
        );

        const user = sessionToken
          ? await this.sessionsService.validate(sessionToken)
          : null;

        if (!user) {
          client.disconnect(true);
          return;
        }

        const store = await this.prisma.store.findUnique({
          where: {
            userBusinessId: user.id,
          },
          select: {
            id: true,
          },
        });

        if (!store) {
          client.disconnect(true);
          return;
        }

        client.data = {
          role: 'business',
          userId: user.id,
          storeId: store.id,
        };

        await client.join(`store:${store.id}`);
        return;
      }

      if (role === 'client') {
        const sessionToken = this.getCookieValue(
          cookieHeader,
          CLIENT_SESSION_COOKIE_NAME,
        );

        const user = sessionToken
          ? await this.sessionsService.validateClient(sessionToken)
          : null;

        if (!user) {
          client.disconnect(true);
          return;
        }

        client.data = {
          role: 'client',
          userId: user.id,
        };

        await client.join(`client:${user.id}`);
        return;
      }

      client.disconnect(true);
    } catch {
      client.disconnect(true);
    }
  }

  publishMessage(conversation: ConversationModel): void {
    this.publishConversationMessages(conversation, 1);
  }

  publishMessages(conversation: ConversationModel): void {
    this.publishConversationMessages(conversation, 2);
  }

  private publishConversationMessages(
    conversation: ConversationModel,
    count: number,
  ): void {
    const messages = conversation.messages?.slice(-count) ?? [];

    if (
      !this.server ||
      !messages.length ||
      !conversation.storeId ||
      (!conversation.generalChatKey && !conversation.productId)
    ) {
      return;
    }

    for (const message of messages) {
      const event = {
        conversationId: conversation.id,
        customerName: conversation.customerName,
        productId: conversation.productId,
        subject: conversation.subject,
        message: {
          id: message.id,
          senderType: message.senderType,
          messageType: message.messageType,
          content: message.content,
          createdAt: message.createdAt,
          isAutoReply: isAutoReply(message),
        },
      };

      this.server
        .to(`store:${conversation.storeId}`)
        .emit('conversation:message', event);

      if (conversation.userClientId) {
        this.server
          .to(`client:${conversation.userClientId}`)
          .emit('conversation:message', event);
      }
    }
  }

  private getCookieValue(
    cookieHeader: string | undefined,
    cookieName: string,
  ): string | null {
    if (!cookieHeader) {
      return null;
    }

    const prefix = `${cookieName}=`;
    const cookie = cookieHeader
      .split(';')
      .map((value) => value.trim())
      .find((value) => value.startsWith(prefix));

    return cookie ? cookie.slice(prefix.length) || null : null;
  }
}

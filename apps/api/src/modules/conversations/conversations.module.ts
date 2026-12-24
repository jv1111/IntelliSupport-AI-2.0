import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { BotManagerModule } from '../bot-manager/bot-manager.module.js';
import { SessionsModule } from '../sessions/sessions.module.js';
import { ConversationsGateway } from './conversations.gateway.js';
import { ConversationsResolver } from './conversations.resolver.js';
import { ConversationsService } from './conversations.service.js';

@Module({
  imports: [PrismaModule, SessionsModule, BotManagerModule],
  providers: [
    ConversationsResolver,
    ConversationsService,
    ConversationsGateway,
  ],
  exports: [ConversationsService],
})
export class ConversationsModule {}

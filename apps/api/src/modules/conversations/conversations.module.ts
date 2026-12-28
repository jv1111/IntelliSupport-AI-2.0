import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { BotManagerModule } from '../bot-manager/bot-manager.module.js';
import { GeminiModule } from '../gemini/gemini.module.js';
import { KnowledgeModule } from '../knowledge/knowledge.module.js';
import { ProductsModule } from '../products/products.module.js';
import { SessionsModule } from '../sessions/sessions.module.js';
import { StoreModule } from '../store/store.module.js';
import { ConversationsGateway } from './conversations.gateway.js';
import { ConversationsResolver } from './conversations.resolver.js';
import { ConversationsService } from './conversations.service.js';

@Module({
  imports: [
    PrismaModule,
    SessionsModule,
    StoreModule,
    BotManagerModule,
    GeminiModule,
    KnowledgeModule,
    ProductsModule,
  ],
  providers: [
    ConversationsResolver,
    ConversationsService,
    ConversationsGateway,
  ],
  exports: [ConversationsService],
})
export class ConversationsModule {}

import { Module } from '@nestjs/common';
import { BotManagerModule } from '../bot-manager/bot-manager.module.js';
import { ConversationsModule } from '../conversations/conversations.module.js';
import { ProductsModule } from '../products/products.module.js';
import { GeminiModule } from '../gemini/gemini.module.js';
import { KnowledgeModule } from '../knowledge/knowledge.module.js';
import { SessionsModule } from '../sessions/sessions.module.js';
import { PlaygroundResolver } from './playground.resolver.js';
import { PlaygroundService } from './playground.service.js';

@Module({
  imports: [
    BotManagerModule,
    ConversationsModule,
    GeminiModule,
    KnowledgeModule,
    ProductsModule,
    SessionsModule,
  ],
  providers: [PlaygroundResolver, PlaygroundService],
})
export class PlaygroundModule {}

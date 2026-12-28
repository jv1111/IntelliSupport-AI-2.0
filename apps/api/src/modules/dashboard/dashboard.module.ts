import { Module } from '@nestjs/common';
import { BotManagerModule } from '../bot-manager/bot-manager.module.js';
import { ConversationsModule } from '../conversations/conversations.module.js';
import { KnowledgeModule } from '../knowledge/knowledge.module.js';
import { ProductsModule } from '../products/products.module.js';
import { SessionsModule } from '../sessions/sessions.module.js';
import { StoreModule } from '../store/store.module.js';
import { SupportTicketsModule } from '../support-tickets/support-tickets.module.js';
import { DashboardResolver } from './dashboard.resolver.js';
import { DashboardService } from './dashboard.service.js';

@Module({
  imports: [
    SessionsModule,
    StoreModule,
    BotManagerModule,
    ConversationsModule,
    KnowledgeModule,
    ProductsModule,
    SupportTicketsModule,
  ],
  providers: [DashboardResolver, DashboardService],
})
export class DashboardModule {}

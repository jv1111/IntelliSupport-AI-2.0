import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { SessionsModule } from '../sessions/sessions.module.js';
import { StoreModule } from '../store/store.module.js';
import { KnowledgeResolver } from './knowledge.resolver.js';
import { KnowledgeService } from './knowledge.service.js';

@Module({
  imports: [PrismaModule, SessionsModule, StoreModule],
  providers: [KnowledgeResolver, KnowledgeService],
  exports: [KnowledgeService],
})
export class KnowledgeModule {}

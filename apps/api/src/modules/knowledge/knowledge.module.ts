import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { SessionsModule } from '../sessions/sessions.module.js';
import { KnowledgeResolver } from './knowledge.resolver.js';
import { KnowledgeService } from './knowledge.service.js';

@Module({
  imports: [PrismaModule, SessionsModule],
  providers: [KnowledgeResolver, KnowledgeService],
  exports: [KnowledgeService],
})
export class KnowledgeModule {}

import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { SessionsModule } from '../sessions/sessions.module.js';
import { StoreModule } from '../store/store.module.js';
import { SupportTicketsResolver } from './support-tickets.resolver.js';
import { SupportTicketsService } from './support-tickets.service.js';

@Module({
  imports: [PrismaModule, SessionsModule, StoreModule],
  providers: [SupportTicketsResolver, SupportTicketsService],
  exports: [SupportTicketsService],
})
export class SupportTicketsModule {}

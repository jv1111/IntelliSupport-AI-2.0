import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { SessionsModule } from '../sessions/sessions.module.js';
import { SupportTicketsResolver } from './support-tickets.resolver.js';
import { SupportTicketsService } from './support-tickets.service.js';

@Module({
  imports: [PrismaModule, SessionsModule],
  providers: [SupportTicketsResolver, SupportTicketsService],
  exports: [SupportTicketsService],
})
export class SupportTicketsModule {}

import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { SessionsModule } from '../sessions/sessions.module.js';
import { StoreResolver } from './store.resolver.js';
import { StoreService } from './store.service.js';

@Module({
  imports: [PrismaModule, SessionsModule],
  providers: [StoreResolver, StoreService],
  exports: [StoreService],
})
export class StoreModule {}

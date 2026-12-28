import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { SessionsModule } from '../sessions/sessions.module.js';
import { StoreModule } from '../store/store.module.js';
import { BotManagerResolver } from './bot-manager.resolver.js';
import { BotManagerService } from './bot-manager.service.js';

@Module({
  imports: [PrismaModule, SessionsModule, StoreModule],
  providers: [BotManagerResolver, BotManagerService],
  exports: [BotManagerService],
})
export class BotManagerModule {}

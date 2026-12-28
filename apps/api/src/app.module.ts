import { resolve } from 'node:path';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ApolloDriver, type ApolloDriverConfig } from '@nestjs/apollo';
import { GraphQLModule } from '@nestjs/graphql';
import type { Request, Response } from 'express';
import { AppResolver } from './app.resolver.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { ClientAuthModule } from './modules/client-auth/client-auth.module.js';
import { ClientEmailModule } from './modules/client-email/client-email.module.js';
import { KnowledgeModule } from './modules/knowledge/knowledge.module.js';
import { ProductsModule } from './modules/products/products.module.js';
import { BotManagerModule } from './modules/bot-manager/bot-manager.module.js';
import { SamplesModule } from './modules/samples/samples.module.js';
import { PlaygroundModule } from './modules/playground/playground.module.js';
import { ConversationsModule } from './modules/conversations/conversations.module.js';
import { StoreModule } from './modules/store/store.module.js';
import { BusinessEmailModule } from './modules/business-email/business-email.module.js';
import { SupportTicketsModule } from './modules/support-tickets/support-tickets.module.js';
import { DashboardModule } from './modules/dashboard/dashboard.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: resolve(process.cwd(), '../../.env'),
    }),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: true,
      context: ({ req, res }: { req: Request; res: Response }) => ({
        req,
        res,
      }),
    }),
    AuthModule,
    ClientAuthModule,
    ClientEmailModule,
    KnowledgeModule,
    ProductsModule,
    BotManagerModule,
    SamplesModule,
    PlaygroundModule,
    ConversationsModule,
    StoreModule,
    BusinessEmailModule,
    SupportTicketsModule,
    DashboardModule,
  ],
  providers: [AppResolver],
})
export class AppModule {}

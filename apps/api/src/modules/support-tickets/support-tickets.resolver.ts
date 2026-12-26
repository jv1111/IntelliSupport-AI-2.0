import { Args, Context, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import type { Request } from 'express';
import { getBusinessUser } from '../auth/business-session.js';
import { SessionsService } from '../sessions/sessions.service.js';
import {
  SupportTicketPriority,
  SupportTicketStatus,
} from '../../generated/prisma/enums.js';
import { CreateSupportTicketInput } from './dto/create-support-ticket.input.js';
import { UpdateSupportTicketInput } from './dto/update-support-ticket.input.js';
import { SupportTicketModel } from './models/support-ticket.model.js';
import { SupportTicketsService } from './support-tickets.service.js';

interface SupportTicketsGraphQLContext {
  req: Request;
}

@Resolver(() => SupportTicketModel)
export class SupportTicketsResolver {
  constructor(
    private readonly supportTicketsService: SupportTicketsService,
    private readonly sessionsService: SessionsService,
  ) {}

  @Query(() => [SupportTicketModel])
  async supportTickets(
    @Context() context: SupportTicketsGraphQLContext,
    @Args('search', { type: () => String, nullable: true })
    search?: string,
    @Args('status', {
      type: () => SupportTicketStatus,
      nullable: true,
    })
    status?: SupportTicketStatus,
    @Args('priority', {
      type: () => SupportTicketPriority,
      nullable: true,
    })
    priority?: SupportTicketPriority,
  ): Promise<SupportTicketModel[]> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    return this.supportTicketsService.findAll(
      user.id,
      search,
      status,
      priority,
    );
  }

  @Query(() => SupportTicketModel)
  async supportTicket(
    @Args('id', { type: () => ID }) id: string,
    @Context() context: SupportTicketsGraphQLContext,
  ): Promise<SupportTicketModel> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    return this.supportTicketsService.findOne(user.id, id);
  }

  @Mutation(() => SupportTicketModel)
  async createSupportTicket(
    @Args('input') input: CreateSupportTicketInput,
    @Context() context: SupportTicketsGraphQLContext,
  ): Promise<SupportTicketModel> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    return this.supportTicketsService.create(user.id, input);
  }

  @Mutation(() => SupportTicketModel)
  async updateSupportTicket(
    @Args('id', { type: () => ID }) id: string,
    @Args('input') input: UpdateSupportTicketInput,
    @Context() context: SupportTicketsGraphQLContext,
  ): Promise<SupportTicketModel> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    return this.supportTicketsService.update(user.id, id, input);
  }

  @Mutation(() => Boolean)
  async deleteSupportTicket(
    @Args('id', { type: () => ID }) id: string,
    @Context() context: SupportTicketsGraphQLContext,
  ): Promise<boolean> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    return this.supportTicketsService.remove(user.id, id);
  }
}

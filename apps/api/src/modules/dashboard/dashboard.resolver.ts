import { Args, Context, Query, Resolver } from '@nestjs/graphql';
import type { Request } from 'express';
import { getBusinessUser } from '../auth/business-session.js';
import { SessionsService } from '../sessions/sessions.service.js';
import { BusinessDashboardModel } from './models/dashboard.model.js';
import { DashboardService } from './dashboard.service.js';

interface DashboardGraphQLContext {
  req: Request;
}

@Resolver(() => BusinessDashboardModel)
export class DashboardResolver {
  constructor(
    private readonly dashboardService: DashboardService,
    private readonly sessionsService: SessionsService,
  ) {}

  @Query(() => BusinessDashboardModel)
  async businessDashboard(
    @Context() context: DashboardGraphQLContext,
    @Args('period', { type: () => String, nullable: true })
    period?: string,
  ): Promise<BusinessDashboardModel> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    return this.dashboardService.findDashboard(user.id, period);
  }
}

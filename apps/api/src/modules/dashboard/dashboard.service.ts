import { Injectable } from '@nestjs/common';
import { BotManagerService } from '../bot-manager/bot-manager.service.js';
import { ConversationsService } from '../conversations/conversations.service.js';
import { KnowledgeService } from '../knowledge/knowledge.service.js';
import { ProductsService } from '../products/products.service.js';
import { SupportTicketsService } from '../support-tickets/support-tickets.service.js';
import { StoreService } from '../store/store.service.js';
import type {
  BusinessDashboardModel,
  DashboardActivityModel,
} from './models/dashboard.model.js';

type DashboardPeriod = 'today' | '7d' | '30d' | 'all';

interface DashboardPeriodDates {
  startDate: Date | null;
  previousStartDate: Date | null;
}

@Injectable()
export class DashboardService {
  constructor(
    private readonly storeService: StoreService,
    private readonly botManagerService: BotManagerService,
    private readonly conversationsService: ConversationsService,
    private readonly knowledgeService: KnowledgeService,
    private readonly productsService: ProductsService,
    private readonly supportTicketsService: SupportTicketsService,
  ) {}

  async findDashboard(
    userBusinessId: string,
    period?: string,
  ): Promise<BusinessDashboardModel> {
    const selectedPeriod = this.normalizePeriod(period);
    const storeId = await this.storeService.getStoreId(userBusinessId);
    const periodDates = this.getPeriodDates(selectedPeriod);

    const [
      conversations,
      tickets,
      bot,
      products,
      articles,
      conversationActivities,
      ticketActivities,
    ] = await Promise.all([
      this.conversationsService.getSummary(
        storeId,
        periodDates.startDate,
        periodDates.previousStartDate,
      ),
      this.supportTicketsService.getSummary(storeId, periodDates.startDate),
      this.botManagerService.getSummary(storeId),
      this.productsService.countByStore(storeId),
      this.knowledgeService.countByStore(storeId),
      this.conversationsService.getRecentDashboardActivities(
        storeId,
        periodDates.startDate,
      ),
      this.supportTicketsService.getRecentDashboardActivities(
        storeId,
        periodDates.startDate,
      ),
    ]);

    const activities: DashboardActivityModel[] = [
      ...conversationActivities,
      ...ticketActivities,
    ]
      .sort(
        (first, second) =>
          second.createdAt.getTime() - first.createdAt.getTime(),
      )
      .slice(0, 6);

    return {
      conversations: {
        total: conversations.total,
        change: this.getConversationChange(
          conversations.total,
          conversations.previous,
          selectedPeriod,
        ),
        active: conversations.active,
        awaiting: conversations.awaiting,
        activeTotal: conversations.active + conversations.awaiting,
      },
      tickets,
      bot,
      resources: {
        products,
        articles,
      },
      recentConversations: conversations.recentConversations,
      activities,
    };
  }

  private normalizePeriod(period?: string): DashboardPeriod {
    return period === 'today' ||
      period === '7d' ||
      period === '30d' ||
      period === 'all'
      ? period
      : '7d';
  }

  private getPeriodDates(period: DashboardPeriod): DashboardPeriodDates {
    if (period === 'all') {
      return {
        startDate: null,
        previousStartDate: null,
      };
    }

    const now = new Date();

    if (period === 'today') {
      const startDate = new Date(now);
      startDate.setHours(0, 0, 0, 0);

      const previousStartDate = new Date(startDate);
      previousStartDate.setDate(previousStartDate.getDate() - 1);

      return {
        startDate,
        previousStartDate,
      };
    }

    const days = period === '7d' ? 7 : 30;
    const startDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

    const previousStartDate = new Date(
      startDate.getTime() - days * 24 * 60 * 60 * 1000,
    );

    return {
      startDate,
      previousStartDate,
    };
  }

  private getConversationChange(
    current: number,
    previous: number,
    period: DashboardPeriod,
  ): string {
    if (period === 'all') {
      return 'All time';
    }

    const comparison =
      period === 'today'
        ? 'vs yesterday'
        : `vs previous ${period === '7d' ? '7' : '30'} days`;

    if (previous === 0) {
      return current === 0 ? `0% ${comparison}` : `New activity ${comparison}`;
    }

    const percentage = Math.round(((current - previous) / previous) * 100);

    return `${percentage > 0 ? '+' : ''}${percentage}% ${comparison}`;
  }
}

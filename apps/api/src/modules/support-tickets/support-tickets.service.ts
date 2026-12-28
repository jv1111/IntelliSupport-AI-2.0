import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { Prisma } from '../../generated/prisma/client.js';
import {
  SupportTicketPriority,
  SupportTicketStatus,
} from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { StoreService } from '../store/store.service.js';
import type { CreateSupportTicketInput } from './dto/create-support-ticket.input.js';
import type { UpdateSupportTicketInput } from './dto/update-support-ticket.input.js';
import type { SupportTicketModel } from './models/support-ticket.model.js';

export interface SupportTicketDashboardSummary {
  open: number;
  inProgress: number;
  unresolved: number;
  high: number;
  medium: number;
  low: number;
}

export interface SupportTicketDashboardActivity {
  id: string;
  type: 'ticket';
  title: string;
  description: string;
  createdAt: Date;
}

@Injectable()
export class SupportTicketsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storeService: StoreService,
  ) {}

  async getSummary(
    storeId: string,
    startDate: Date | null,
  ): Promise<SupportTicketDashboardSummary> {
    const ticketGroups = await this.prisma.supportTicket.groupBy({
      by: ['status', 'priority'],
      where: {
        storeId,
        ...(startDate ? { createdAt: { gte: startDate } } : {}),
      },
      _count: { _all: true },
    });

    const countByStatus = (status: SupportTicketStatus) =>
      ticketGroups
        .filter((group) => group.status === status)
        .reduce((total, group) => total + group._count._all, 0);

    const activeTicketGroups = ticketGroups.filter(
      (group) =>
        group.status === SupportTicketStatus.OPEN ||
        group.status === SupportTicketStatus.IN_PROGRESS,
    );

    const countByPriority = (priority: SupportTicketPriority) =>
      activeTicketGroups
        .filter((group) => group.priority === priority)
        .reduce((total, group) => total + group._count._all, 0);

    const open = countByStatus(SupportTicketStatus.OPEN);
    const inProgress = countByStatus(SupportTicketStatus.IN_PROGRESS);

    return {
      open,
      inProgress,
      unresolved: open + inProgress,
      high: countByPriority(SupportTicketPriority.HIGH),
      medium: countByPriority(SupportTicketPriority.MEDIUM),
      low: countByPriority(SupportTicketPriority.LOW),
    };
  }

  async getRecentDashboardActivities(
    storeId: string,
    startDate: Date | null,
  ): Promise<SupportTicketDashboardActivity[]> {
    const tickets = await this.prisma.supportTicket.findMany({
      where: {
        storeId,
        ...(startDate ? { updatedAt: { gte: startDate } } : {}),
      },
      select: {
        id: true,
        code: true,
        subject: true,
        status: true,
        updatedAt: true,
      },
      orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
      take: 10,
    });

    return tickets.map((ticket) => ({
      id: `ticket-${ticket.id}`,
      type: 'ticket',
      title: 'Ticket updated',
      description: `#${ticket.code} ${ticket.subject} · ${ticket.status.toLowerCase().replace(/_/g, ' ')}`,
      createdAt: ticket.updatedAt,
    }));
  }

  async findAll(
    userBusinessId: string,
    search?: string,
    status?: Prisma.SupportTicketWhereInput['status'],
    priority?: Prisma.SupportTicketWhereInput['priority'],
  ): Promise<SupportTicketModel[]> {
    const storeId = await this.storeService.getStoreId(userBusinessId);

    return this.prisma.supportTicket.findMany({
      where: {
        storeId,
        ...(status ? { status } : {}),
        ...(priority ? { priority } : {}),
        ...this.buildSearchFilter(search),
      },
      orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async findOne(
    userBusinessId: string,
    id: string,
  ): Promise<SupportTicketModel> {
    const storeId = await this.storeService.getStoreId(userBusinessId);

    const ticket = await this.prisma.supportTicket.findFirst({
      where: {
        id,
        storeId,
      },
    });

    if (!ticket) {
      throw new NotFoundException('Support ticket not found');
    }

    return ticket;
  }

  async create(
    userBusinessId: string,
    input: CreateSupportTicketInput,
  ): Promise<SupportTicketModel> {
    const storeId = await this.storeService.getStoreId(userBusinessId);
    const subject = input.subject.trim();

    if (!subject) {
      throw new BadRequestException('Ticket subject is required');
    }

    const conversationId = this.normalizeConversationId(input.conversationId);

    const conversation = conversationId
      ? await this.prisma.conversation.findFirst({
          where: {
            id: conversationId,
            storeId,
            playgroundKey: null,
          },
          select: {
            id: true,
            productId: true,
            userClientId: true,
            customerName: true,
            customerEmail: true,
            supportTicket: {
              select: {
                id: true,
              },
            },
            product: {
              select: {
                name: true,
                storeId: true,
              },
            },
          },
        })
      : null;

    if (conversationId && !conversation) {
      throw new NotFoundException('Conversation not found');
    }

    if (conversation?.supportTicket) {
      throw new ConflictException(
        'A support ticket already exists for this conversation',
      );
    }

    if (conversation?.product && conversation.product.storeId !== storeId) {
      throw new BadRequestException(
        'Conversation product does not belong to this store',
      );
    }

    return this.prisma.supportTicket.create({
      data: {
        code: this.generateTicketCode(),
        subject,
        priority: input.priority ?? SupportTicketPriority.MEDIUM,
        storeId,
        ...(conversation
          ? {
              conversationId: conversation.id,
              productId: conversation.productId,
              productName: conversation.product?.name ?? null,
              userClientId: conversation.userClientId,
              customerName: conversation.customerName,
              customerEmail: conversation.customerEmail,
            }
          : {}),
      },
    });
  }

  async update(
    userBusinessId: string,
    id: string,
    input: UpdateSupportTicketInput,
  ): Promise<SupportTicketModel> {
    const data: Prisma.SupportTicketUpdateManyMutationInput = {};

    if (input.subject !== undefined && input.subject !== null) {
      const subject = input.subject.trim();

      if (!subject) {
        throw new BadRequestException('Ticket subject is required');
      }

      data.subject = subject;
    }

    if (input.status !== undefined && input.status !== null) {
      data.status = input.status;
    }

    if (input.priority !== undefined && input.priority !== null) {
      data.priority = input.priority;
    }

    if (!Object.keys(data).length) {
      throw new BadRequestException(
        'At least one ticket field must be provided',
      );
    }

    const storeId = await this.storeService.getStoreId(userBusinessId);

    const result = await this.prisma.supportTicket.updateMany({
      where: {
        id,
        storeId,
      },
      data,
    });

    if (!result.count) {
      throw new NotFoundException('Support ticket not found');
    }

    return this.findOne(userBusinessId, id);
  }

  async remove(userBusinessId: string, id: string): Promise<boolean> {
    const storeId = await this.storeService.getStoreId(userBusinessId);

    const result = await this.prisma.supportTicket.deleteMany({
      where: {
        id,
        storeId,
      },
    });

    if (!result.count) {
      throw new NotFoundException('Support ticket not found');
    }

    return true;
  }

  private buildSearchFilter(search?: string): Prisma.SupportTicketWhereInput {
    const normalizedSearch = search?.trim();

    if (!normalizedSearch) {
      return {};
    }

    return {
      OR: [
        {
          code: {
            contains: normalizedSearch,
            mode: 'insensitive',
          },
        },
        {
          subject: {
            contains: normalizedSearch,
            mode: 'insensitive',
          },
        },
        {
          productName: {
            contains: normalizedSearch,
            mode: 'insensitive',
          },
        },
        {
          customerName: {
            contains: normalizedSearch,
            mode: 'insensitive',
          },
        },
        {
          customerEmail: {
            contains: normalizedSearch,
            mode: 'insensitive',
          },
        },
      ],
    };
  }

  private generateTicketCode(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = randomBytes(4).toString('hex').toUpperCase();

    return `TK-${timestamp}-${random}`;
  }

  private normalizeConversationId(value?: string | null): string | null {
    if (value === undefined || value === null) {
      return null;
    }

    const normalized = value.trim();

    if (!normalized) {
      throw new BadRequestException('Conversation ID cannot be empty');
    }

    return normalized;
  }
}

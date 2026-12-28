import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { StoreService } from '../store/store.service.js';
import type { BotReplyFollowUpInput } from './dto/bot-reply-follow-up.input.js';
import type { BotReplyMessageInput } from './dto/bot-reply-message.input.js';
import type { CreateBotReplyConfigurationInput } from './dto/create-bot-reply-configuration.input.js';
import type { UpdateBotManagerSettingInput } from './dto/update-bot-manager-setting.input.js';
import type { UpdateBotReplyConfigurationInput } from './dto/update-bot-reply-configuration.input.js';
import type { BotReplyConfigurationModel } from './models/bot-reply-configuration.model.js';
import type { BotReplyFollowUpModel } from './models/bot-reply-follow-up.model.js';
import type { BotReplyMessageModel } from './models/bot-reply-message.model.js';
import type { BotSettingModel } from './models/bot-setting.model.js';

const BOT_SETTING_KEYS = [
  'AI_SUPPORT_ASSISTANT',
  'INSTANT_CHAT_REPLY',
] as const;

type BotSettingKey = (typeof BOT_SETTING_KEYS)[number];

export interface BotManagerDashboardSummary {
  enabled: boolean;
  instantReply: boolean;
  resolutionRate: number | null;
  configuredProducts: number;
}

interface NormalizedFollowUp {
  id?: string;
  prompt: string;
  answer: string;
  nestedFollowUps: NormalizedFollowUp[];
}

interface NormalizedMessage {
  id?: string;
  question: string;
  answer: string;
  followUps: NormalizedFollowUp[];
}

interface ExistingFollowUp {
  id: string;
  parentFollowUpId: string | null;
}

interface FollowUpRecord {
  id: string;
  prompt: string;
  answer: string;
  childFollowUps: {
    id: string;
    prompt: string;
    answer: string;
  }[];
}

@Injectable()
export class BotManagerService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storeService: StoreService,
  ) {}

  async getSummary(storeId: string): Promise<BotManagerDashboardSummary> {
    const [botSettings, configuredProducts] = await Promise.all([
      this.prisma.botSetting.findMany({
        where: {
          storeId,
          key: {
            in: ['AI_SUPPORT_ASSISTANT', 'INSTANT_CHAT_REPLY'],
          },
        },
        select: {
          key: true,
          enabled: true,
        },
      }),
      this.prisma.botReplyConfiguration.count({
        where: { storeId },
      }),
    ]);

    return {
      enabled:
        botSettings.find(({ key }) => key === 'AI_SUPPORT_ASSISTANT')
          ?.enabled ?? false,
      instantReply:
        botSettings.find(({ key }) => key === 'INSTANT_CHAT_REPLY')?.enabled ??
        false,
      resolutionRate: null,
      configuredProducts,
    };
  }

  async findSettings(userBusinessId: string): Promise<BotSettingModel[]> {
    const storeId = await this.storeService.getStoreId(userBusinessId);

    return Promise.all(
      BOT_SETTING_KEYS.map((key) =>
        this.prisma.botSetting.upsert({
          where: {
            storeId_key: {
              storeId,
              key,
            },
          },
          create: {
            storeId,
            key,
            enabled: false,
          },
          update: {},
        }),
      ),
    );
  }

  async isInstantChatReplyEnabled(userBusinessId: string): Promise<boolean> {
    const storeId = await this.storeService.getStoreId(userBusinessId);

    const setting = await this.prisma.botSetting.findUnique({
      where: {
        storeId_key: {
          storeId,
          key: 'INSTANT_CHAT_REPLY',
        },
      },
      select: {
        enabled: true,
      },
    });

    return setting?.enabled ?? false;
  }

  async updateSetting(
    userBusinessId: string,
    input: UpdateBotManagerSettingInput,
  ): Promise<BotSettingModel> {
    const storeId = await this.storeService.getStoreId(userBusinessId);

    if (!(BOT_SETTING_KEYS as readonly string[]).includes(input.key)) {
      throw new BadRequestException('Invalid bot setting');
    }

    return this.prisma.botSetting.upsert({
      where: {
        storeId_key: {
          storeId,
          key: input.key as BotSettingKey,
        },
      },
      create: {
        storeId,
        key: input.key,
        enabled: input.enabled,
      },
      update: {
        enabled: input.enabled,
      },
    });
  }

  async findAll(userBusinessId: string): Promise<BotReplyConfigurationModel[]> {
    const storeId = await this.storeService.getStoreId(userBusinessId);

    const configurations = await this.prisma.botReplyConfiguration.findMany({
      where: { storeId },
      include: {
        product: true,
        _count: {
          select: {
            messages: true,
          },
        },
      },
      orderBy: {
        updatedAt: 'desc',
      },
    });

    return configurations.map(({ _count, ...configuration }) => ({
      ...configuration,
      product: {
        ...configuration.product,
        price: configuration.product.price?.toNumber() ?? null,
      },
      messageCount: _count.messages,
    }));
  }

  async findOne(
    userBusinessId: string,
    id: string,
  ): Promise<BotReplyConfigurationModel> {
    const storeId = await this.storeService.getStoreId(userBusinessId);

    const configuration = await this.prisma.botReplyConfiguration.findFirst({
      where: {
        id,
        storeId,
      },
      include: {
        product: true,
        messages: {
          orderBy: {
            position: 'asc',
          },
          include: {
            followUps: {
              where: {
                parentFollowUpId: null,
              },
              orderBy: {
                position: 'asc',
              },
              include: {
                childFollowUps: {
                  orderBy: {
                    position: 'asc',
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!configuration) {
      throw new NotFoundException('Bot reply configuration not found');
    }

    return {
      ...configuration,
      product: {
        ...configuration.product,
        price: configuration.product.price?.toNumber() ?? null,
      },
      messageCount: configuration.messages.length,
      messages: configuration.messages.map((message) => ({
        id: message.id,
        configurationId: configuration.id,
        position: message.position,
        question: message.question,
        answer: message.answer,
        followUps: this.mapFollowUps(message.followUps),
      })),
    };
  }

  async findMessage(
    userBusinessId: string,
    id: string,
    productId?: string,
  ): Promise<BotReplyMessageModel> {
    const storeId = await this.storeService.getStoreId(userBusinessId);

    const message = await this.prisma.botReplyMessage.findFirst({
      where: {
        id,
        configuration: {
          is: {
            storeId,
            ...(productId ? { productId } : {}),
          },
        },
      },
      include: {
        configuration: {
          include: {
            product: true,
            messages: {
              orderBy: {
                position: 'asc',
              },
              select: {
                id: true,
              },
            },
          },
        },
        followUps: {
          where: {
            parentFollowUpId: null,
          },
          orderBy: {
            position: 'asc',
          },
          include: {
            childFollowUps: {
              orderBy: {
                position: 'asc',
              },
            },
          },
        },
      },
    });

    if (!message) {
      throw new NotFoundException('Bot reply message not found');
    }

    return {
      id: message.id,
      configurationId: message.configurationId,
      position: message.position,
      question: message.question,
      answer: message.answer,
      followUps: this.mapFollowUps(message.followUps),
      productName: message.configuration.product.name,
      messageNumber:
        message.configuration.messages.findIndex(
          (item) => item.id === message.id,
        ) + 1,
    };
  }

  async create(
    userBusinessId: string,
    input: CreateBotReplyConfigurationInput,
  ): Promise<BotReplyConfigurationModel> {
    const storeId = await this.storeService.getStoreId(userBusinessId);
    const messages = this.normalizeMessages(input.messages);

    const product = await this.prisma.product.findFirst({
      where: {
        id: input.productId,
        storeId,
      },
      select: {
        id: true,
        isSample: true,
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    if (product.isSample) {
      throw new BadRequestException(
        'Sample product bot configuration is managed by sample imports',
      );
    }

    const existingConfiguration =
      await this.prisma.botReplyConfiguration.findFirst({
        where: {
          storeId,
          productId: product.id,
        },
        select: {
          id: true,
        },
      });

    if (existingConfiguration) {
      throw new BadRequestException(
        'A reply configuration already exists for this product',
      );
    }

    const configurationId = await this.prisma.$transaction(async (tx) => {
      const configuration = await tx.botReplyConfiguration.create({
        data: {
          storeId,
          productId: product.id,
        },
      });

      for (let position = 0; position < messages.length; position += 1) {
        const message = messages[position];

        const createdMessage = await tx.botReplyMessage.create({
          data: {
            configurationId: configuration.id,
            position,
            question: message.question,
            answer: message.answer,
          },
        });

        await this.createFollowUps(
          tx,
          createdMessage.id,
          null,
          message.followUps,
        );
      }

      return configuration.id;
    });

    return this.findOne(userBusinessId, configurationId);
  }

  async update(
    userBusinessId: string,
    id: string,
    input: UpdateBotReplyConfigurationInput,
  ): Promise<BotReplyConfigurationModel> {
    const storeId = await this.storeService.getStoreId(userBusinessId);
    const messages = this.normalizeMessages(input.messages);

    const configuration = await this.prisma.botReplyConfiguration.findFirst({
      where: {
        id,
        storeId,
      },
      select: {
        id: true,
        isSample: true,
      },
    });

    if (!configuration) {
      throw new NotFoundException('Bot reply configuration not found');
    }

    if (configuration.isSample) {
      throw new BadRequestException(
        'Sample bot reply configurations cannot be modified',
      );
    }

    let productId: string | undefined;

    if (input.productId !== undefined && input.productId !== null) {
      const product = await this.prisma.product.findFirst({
        where: {
          id: input.productId,
          storeId,
        },
        select: {
          id: true,
          isSample: true,
        },
      });

      if (!product) {
        throw new NotFoundException('Product not found');
      }

      if (product.isSample) {
        throw new BadRequestException(
          'Sample product bot configuration is managed by sample imports',
        );
      }

      const existingConfiguration =
        await this.prisma.botReplyConfiguration.findFirst({
          where: {
            storeId,
            productId: product.id,
            NOT: {
              id: configuration.id,
            },
          },
          select: {
            id: true,
          },
        });

      if (existingConfiguration) {
        throw new BadRequestException(
          'A reply configuration already exists for this product',
        );
      }

      productId = product.id;
    }

    await this.prisma.$transaction(async (tx) => {
      await this.syncMessages(tx, configuration.id, messages);

      await tx.botReplyConfiguration.update({
        where: {
          id: configuration.id,
        },
        data: {
          productId,
          updatedAt: new Date(),
        },
      });
    });

    return this.findOne(userBusinessId, configuration.id);
  }

  async remove(userBusinessId: string, id: string): Promise<boolean> {
    const storeId = await this.storeService.getStoreId(userBusinessId);

    const configuration = await this.prisma.botReplyConfiguration.findFirst({
      where: { id, storeId },
      select: { isSample: true },
    });

    if (!configuration) {
      throw new NotFoundException('Bot reply configuration not found');
    }

    if (configuration.isSample) {
      throw new BadRequestException(
        'Sample bot reply configurations cannot be deleted',
      );
    }

    const result = await this.prisma.botReplyConfiguration.deleteMany({
      where: {
        id,
        storeId,
        isSample: false,
      },
    });

    if (!result.count) {
      throw new NotFoundException('Bot reply configuration not found');
    }

    return true;
  }

  async findForProduct(
    userBusinessId: string,
    productId: string,
  ): Promise<BotReplyConfigurationModel | null> {
    const storeId = await this.storeService.getStoreId(userBusinessId);

    const configuration = await this.prisma.botReplyConfiguration.findFirst({
      where: { storeId, productId },
      select: { id: true },
    });

    if (!configuration) {
      return null;
    }

    return this.findOne(userBusinessId, configuration.id);
  }

  async findFollowUp(
    userBusinessId: string,
    id: string,
    productId?: string,
  ): Promise<BotReplyFollowUpModel> {
    const storeId = await this.storeService.getStoreId(userBusinessId);

    const followUp = await this.prisma.botReplyFollowUp.findFirst({
      where: {
        id,
        message: {
          is: {
            configuration: {
              is: {
                storeId,
                ...(productId ? { productId } : {}),
              },
            },
          },
        },
      },
      include: {
        childFollowUps: {
          orderBy: {
            position: 'asc',
          },
        },
      },
    });

    if (!followUp) {
      throw new NotFoundException('Bot reply follow-up not found');
    }

    return {
      id: followUp.id,
      prompt: followUp.prompt,
      answer: followUp.answer,
      nestedFollowUps: followUp.childFollowUps.map((child) => ({
        id: child.id,
        prompt: child.prompt,
        answer: child.answer,
        nestedFollowUps: [],
      })),
    };
  }

  private normalizeMessages(
    messages: BotReplyMessageInput[],
  ): NormalizedMessage[] {
    if (!Array.isArray(messages) || messages.length === 0) {
      throw new BadRequestException('At least one reply message is required');
    }

    if (messages.length > 3) {
      throw new BadRequestException('A maximum of 3 reply messages is allowed');
    }

    return messages.map((message) => ({
      id: message.id?.trim() || undefined,
      question: this.normalizeRequired(message.question, 'Question'),
      answer: this.normalizeRequired(message.answer, 'Answer'),
      followUps: this.normalizeFollowUps(message.followUps ?? [], false),
    }));
  }

  private normalizeFollowUps(
    followUps: BotReplyFollowUpInput[],
    nested: boolean,
  ): NormalizedFollowUp[] {
    if (followUps.length > 3) {
      throw new BadRequestException(
        'A maximum of 3 follow-ups is allowed per message',
      );
    }

    return followUps.map((followUp) => {
      const children = followUp.nestedFollowUps ?? [];

      if (nested && children.length) {
        throw new BadRequestException('Follow-ups can only have two levels');
      }

      return {
        id: followUp.id?.trim() || undefined,
        prompt: this.normalizeRequired(followUp.prompt, 'Follow-up prompt'),
        answer: this.normalizeRequired(followUp.answer, 'Follow-up answer'),
        nestedFollowUps: this.normalizeFollowUps(children, true),
      };
    });
  }

  private normalizeRequired(value: string, field: string): string {
    const normalized = value?.trim();

    if (!normalized) {
      throw new BadRequestException(`${field} is required`);
    }

    return normalized;
  }

  private async createFollowUps(
    tx: Prisma.TransactionClient,
    messageId: string,
    parentFollowUpId: string | null,
    followUps: NormalizedFollowUp[],
  ): Promise<void> {
    for (let position = 0; position < followUps.length; position += 1) {
      const followUp = followUps[position];

      const created = await tx.botReplyFollowUp.create({
        data: {
          messageId,
          parentFollowUpId,
          position,
          prompt: followUp.prompt,
          answer: followUp.answer,
        },
      });

      await this.createFollowUps(
        tx,
        messageId,
        created.id,
        followUp.nestedFollowUps,
      );
    }
  }

  private async syncMessages(
    tx: Prisma.TransactionClient,
    configurationId: string,
    messages: NormalizedMessage[],
  ): Promise<void> {
    const existingMessages = await tx.botReplyMessage.findMany({
      where: {
        configurationId,
      },
      select: {
        id: true,
      },
    });

    const existingById = new Map(
      existingMessages.map((message) => [message.id, message]),
    );
    const processed = new Set<string>();

    for (let position = 0; position < messages.length; position += 1) {
      const message = messages[position];
      let messageId: string;

      if (message.id) {
        if (processed.has(message.id) || !existingById.has(message.id)) {
          throw new BadRequestException(
            'Message does not belong to this reply configuration',
          );
        }

        processed.add(message.id);
        messageId = message.id;

        await tx.botReplyMessage.update({
          where: {
            id: messageId,
          },
          data: {
            position,
            question: message.question,
            answer: message.answer,
          },
        });
      } else {
        const created = await tx.botReplyMessage.create({
          data: {
            configurationId,
            position,
            question: message.question,
            answer: message.answer,
          },
        });

        messageId = created.id;
      }

      await this.syncMessageFollowUps(tx, messageId, message.followUps);
    }

    const removedMessages = existingMessages
      .filter((message) => !processed.has(message.id))
      .map((message) => message.id);

    if (removedMessages.length) {
      await tx.botReplyMessage.deleteMany({
        where: {
          configurationId,
          id: {
            in: removedMessages,
          },
        },
      });
    }
  }

  private async syncMessageFollowUps(
    tx: Prisma.TransactionClient,
    messageId: string,
    followUps: NormalizedFollowUp[],
  ): Promise<void> {
    const existingFollowUps = await tx.botReplyFollowUp.findMany({
      where: {
        messageId,
      },
      select: {
        id: true,
        parentFollowUpId: true,
      },
    });

    const existingById = new Map(
      existingFollowUps.map((followUp) => [followUp.id, followUp]),
    );

    const processed = new Set<string>();

    await this.syncFollowUps(
      tx,
      messageId,
      null,
      followUps,
      existingById,
      processed,
    );
  }

  private async syncFollowUps(
    tx: Prisma.TransactionClient,
    messageId: string,
    parentFollowUpId: string | null,
    followUps: NormalizedFollowUp[],
    existingById: Map<string, ExistingFollowUp>,
    processed: Set<string>,
  ): Promise<void> {
    const existingSiblings = [...existingById.values()].filter(
      (followUp) => followUp.parentFollowUpId === parentFollowUpId,
    );

    for (let position = 0; position < followUps.length; position += 1) {
      const followUp = followUps[position];
      let followUpId: string;

      if (followUp.id) {
        const existing = existingById.get(followUp.id);

        if (
          !existing ||
          existing.parentFollowUpId !== parentFollowUpId ||
          processed.has(followUp.id)
        ) {
          throw new BadRequestException(
            'Follow-up does not belong to this message or parent',
          );
        }

        processed.add(followUp.id);
        followUpId = followUp.id;

        await tx.botReplyFollowUp.update({
          where: {
            id: followUpId,
          },
          data: {
            position,
            prompt: followUp.prompt,
            answer: followUp.answer,
          },
        });
      } else {
        const created = await tx.botReplyFollowUp.create({
          data: {
            messageId,
            parentFollowUpId,
            position,
            prompt: followUp.prompt,
            answer: followUp.answer,
          },
        });

        followUpId = created.id;
      }

      await this.syncFollowUps(
        tx,
        messageId,
        followUpId,
        followUp.nestedFollowUps,
        existingById,
        processed,
      );
    }

    const removedFollowUps = existingSiblings
      .filter((followUp) => !processed.has(followUp.id))
      .map((followUp) => followUp.id);

    if (removedFollowUps.length) {
      await tx.botReplyFollowUp.deleteMany({
        where: {
          messageId,
          id: {
            in: removedFollowUps,
          },
        },
      });
    }
  }

  private mapFollowUps(followUps: FollowUpRecord[]): BotReplyFollowUpModel[] {
    return followUps.map((followUp) => ({
      id: followUp.id,
      prompt: followUp.prompt,
      answer: followUp.answer,
      nestedFollowUps: followUp.childFollowUps.map((child) => ({
        id: child.id,
        prompt: child.prompt,
        answer: child.answer,
        nestedFollowUps: [],
      })),
    }));
  }
}

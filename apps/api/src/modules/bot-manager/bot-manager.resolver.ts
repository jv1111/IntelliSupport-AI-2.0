import { BadRequestException } from '@nestjs/common';
import { Args, Context, Mutation, Query, Resolver } from '@nestjs/graphql';
import type { Request } from 'express';
import { getBusinessUser } from '../auth/business-session.js';
import { SessionsService } from '../sessions/sessions.service.js';
import { BotReplyConfigurationModel } from './models/bot-reply-configuration.model.js';
import { BotReplyMessageModel } from './models/bot-reply-message.model.js';
import { BotSettingModel } from './models/bot-setting.model.js';
import { BotManagerService } from './bot-manager.service.js';
import { CreateBotReplyConfigurationInput } from './dto/create-bot-reply-configuration.input.js';
import { UpdateBotManagerSettingInput } from './dto/update-bot-manager-setting.input.js';
import { UpdateBotReplyConfigurationInput } from './dto/update-bot-reply-configuration.input.js';

interface BotManagerGraphQLContext {
  req: Request;
}

@Resolver()
export class BotManagerResolver {
  constructor(
    private readonly botManagerService: BotManagerService,
    private readonly sessionsService: SessionsService,
  ) {}

  @Query(() => [BotSettingModel])
  async botManagerSettings(
    @Context() context: BotManagerGraphQLContext,
  ): Promise<BotSettingModel[]> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    return this.botManagerService.findSettings(user.id);
  }

  @Mutation(() => BotSettingModel)
  async updateBotManagerSetting(
    @Args('input') input: UpdateBotManagerSettingInput,
    @Context() context: BotManagerGraphQLContext,
  ): Promise<BotSettingModel> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    return this.botManagerService.updateSetting(user.id, input);
  }

  @Query(() => [BotReplyConfigurationModel])
  async botReplyConfigurations(
    @Context() context: BotManagerGraphQLContext,
  ): Promise<BotReplyConfigurationModel[]> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    await this.assertInstantChatReplyEnabled(user.id);

    return this.botManagerService.findAll(user.id);
  }

  @Query(() => BotReplyConfigurationModel)
  async botReplyConfiguration(
    @Args('id') id: string,
    @Context() context: BotManagerGraphQLContext,
  ): Promise<BotReplyConfigurationModel> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    await this.assertInstantChatReplyEnabled(user.id);

    return this.botManagerService.findOne(user.id, id);
  }

  @Query(() => BotReplyMessageModel)
  async botReplyMessage(
    @Args('id') id: string,
    @Context() context: BotManagerGraphQLContext,
  ): Promise<BotReplyMessageModel> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    await this.assertInstantChatReplyEnabled(user.id);

    return this.botManagerService.findMessage(user.id, id);
  }

  @Mutation(() => BotReplyConfigurationModel)
  async createBotReplyConfiguration(
    @Args('input') input: CreateBotReplyConfigurationInput,
    @Context() context: BotManagerGraphQLContext,
  ): Promise<BotReplyConfigurationModel> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    await this.assertInstantChatReplyEnabled(user.id);

    return this.botManagerService.create(user.id, input);
  }

  @Mutation(() => BotReplyConfigurationModel)
  async updateBotReplyConfiguration(
    @Args('id') id: string,
    @Args('input') input: UpdateBotReplyConfigurationInput,
    @Context() context: BotManagerGraphQLContext,
  ): Promise<BotReplyConfigurationModel> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    await this.assertInstantChatReplyEnabled(user.id);

    return this.botManagerService.update(user.id, id, input);
  }

  @Mutation(() => Boolean)
  async deleteBotReplyConfiguration(
    @Args('id') id: string,
    @Context() context: BotManagerGraphQLContext,
  ): Promise<boolean> {
    const user = await getBusinessUser(context.req, this.sessionsService);

    await this.assertInstantChatReplyEnabled(user.id);

    return this.botManagerService.remove(user.id, id);
  }

  private async assertInstantChatReplyEnabled(
    userBusinessId: string,
  ): Promise<void> {
    const enabled =
      await this.botManagerService.isInstantChatReplyEnabled(userBusinessId);

    if (!enabled) {
      throw new BadRequestException('Instant Chat Reply is disabled');
    }
  }
}

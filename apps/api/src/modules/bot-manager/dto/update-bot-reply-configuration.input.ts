import { Field, InputType } from '@nestjs/graphql';
import { BotReplyMessageInput } from './bot-reply-message.input.js';

@InputType()
export class UpdateBotReplyConfigurationInput {
  @Field(() => String, { nullable: true })
  productId?: string | null;

  @Field(() => [BotReplyMessageInput])
  messages!: BotReplyMessageInput[];
}

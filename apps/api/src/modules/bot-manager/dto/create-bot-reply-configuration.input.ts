import { Field, InputType } from '@nestjs/graphql';
import { BotReplyMessageInput } from './bot-reply-message.input.js';

@InputType()
export class CreateBotReplyConfigurationInput {
  @Field(() => String)
  productId!: string;

  @Field(() => [BotReplyMessageInput])
  messages!: BotReplyMessageInput[];
}

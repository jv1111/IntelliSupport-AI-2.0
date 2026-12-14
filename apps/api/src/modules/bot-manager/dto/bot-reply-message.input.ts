import { Field, InputType } from '@nestjs/graphql';
import { BotReplyFollowUpInput } from './bot-reply-follow-up.input.js';

@InputType()
export class BotReplyMessageInput {
  @Field(() => String, { nullable: true })
  id?: string | null;

  @Field(() => String)
  question!: string;

  @Field(() => String)
  answer!: string;

  @Field(() => [BotReplyFollowUpInput], { nullable: true })
  followUps?: BotReplyFollowUpInput[];
}

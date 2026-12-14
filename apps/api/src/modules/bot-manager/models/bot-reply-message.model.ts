import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import { BotReplyFollowUpModel } from './bot-reply-follow-up.model.js';

@ObjectType()
export class BotReplyMessageModel {
  @Field(() => ID)
  id!: string;

  @Field(() => ID)
  configurationId!: string;

  @Field(() => Int)
  position!: number;

  @Field(() => String)
  question!: string;

  @Field(() => String)
  answer!: string;

  @Field(() => [BotReplyFollowUpModel])
  followUps!: BotReplyFollowUpModel[];

  @Field(() => String, { nullable: true })
  productName?: string | null;

  @Field(() => Int, { nullable: true })
  messageNumber?: number | null;
}

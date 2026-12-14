import { Field, ID, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class BotReplyFollowUpModel {
  @Field(() => ID)
  id!: string;

  @Field(() => String)
  prompt!: string;

  @Field(() => String)
  answer!: string;

  @Field(() => [BotReplyFollowUpModel])
  nestedFollowUps!: BotReplyFollowUpModel[];
}

import { Field, InputType } from '@nestjs/graphql';

@InputType()
export class BotReplyFollowUpInput {
  @Field(() => String, { nullable: true })
  id?: string | null;

  @Field(() => String)
  prompt!: string;

  @Field(() => String)
  answer!: string;

  @Field(() => [BotReplyFollowUpInput], { nullable: true })
  nestedFollowUps?: BotReplyFollowUpInput[];
}

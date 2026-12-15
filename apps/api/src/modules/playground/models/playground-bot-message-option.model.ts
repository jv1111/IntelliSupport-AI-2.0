import { Field, ID, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class PlaygroundBotMessageOptionModel {
  @Field(() => ID)
  id!: string;

  @Field(() => String)
  question!: string;

  @Field(() => String)
  type!: 'message' | 'followUp';
}

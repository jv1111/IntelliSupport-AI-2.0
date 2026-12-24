import { Field, ID, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class ClientInquiryBotQuestionModel {
  @Field(() => ID)
  id!: string;

  @Field(() => String)
  label!: string;

  @Field(() => String)
  type!: string;
}

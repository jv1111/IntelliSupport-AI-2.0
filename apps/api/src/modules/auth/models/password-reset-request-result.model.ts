import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class PasswordResetRequestResult {
  @Field(() => String)
  challengeId!: string;

  @Field(() => String)
  message!: string;

  @Field(() => Int)
  resendSeconds!: number;
}

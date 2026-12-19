import { Field, InputType } from '@nestjs/graphql';

@InputType()
export class VerifyPasswordResetCodeInput {
  @Field(() => String)
  challengeId!: string;

  @Field(() => String)
  code!: string;
}

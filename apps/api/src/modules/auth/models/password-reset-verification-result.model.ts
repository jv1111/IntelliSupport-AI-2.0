import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class PasswordResetVerificationResult {
  @Field(() => String)
  token!: string;

  @Field(() => Date)
  expiresAt!: Date;
}

import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class ClientGoogleAuthResult {
  @Field(() => Boolean)
  requiresOnboarding!: boolean;

  @Field(() => Date)
  expiresAt!: Date;
}

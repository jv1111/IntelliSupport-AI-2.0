import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class GoogleAuthResult {
  @Field(() => Boolean)
  requiresOnboarding!: boolean;

  @Field(() => Date)
  expiresAt!: Date;
}

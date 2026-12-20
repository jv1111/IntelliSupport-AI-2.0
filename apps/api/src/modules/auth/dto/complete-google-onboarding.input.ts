import { Field, InputType } from '@nestjs/graphql';

@InputType()
export class CompleteGoogleOnboardingInput {
  @Field(() => String)
  username!: string;

  @Field(() => String)
  storeName!: string;
}

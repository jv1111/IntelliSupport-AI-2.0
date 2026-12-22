import { Field, InputType } from '@nestjs/graphql';

@InputType()
export class CompleteGoogleClientOnboardingInput {
  @Field(() => String)
  username!: string;
}

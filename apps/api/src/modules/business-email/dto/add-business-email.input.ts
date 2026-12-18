import { Field, InputType } from '@nestjs/graphql';

@InputType()
export class AddBusinessEmailInput {
  @Field(() => String)
  email!: string;
}

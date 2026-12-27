import { Field, InputType } from '@nestjs/graphql';

@InputType()
export class AddClientEmailInput {
  @Field(() => String)
  email!: string;
}

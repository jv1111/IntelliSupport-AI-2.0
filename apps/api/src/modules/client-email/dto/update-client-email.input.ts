import { Field, InputType } from '@nestjs/graphql';

@InputType()
export class UpdateClientEmailInput {
  @Field(() => String)
  email!: string;
}

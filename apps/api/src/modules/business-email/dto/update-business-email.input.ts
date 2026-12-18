import { Field, InputType } from '@nestjs/graphql';

@InputType()
export class UpdateBusinessEmailInput {
  @Field(() => String)
  email!: string;
}

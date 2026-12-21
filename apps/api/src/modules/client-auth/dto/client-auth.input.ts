import { Field, InputType } from '@nestjs/graphql';

@InputType()
export class ClientAuthInput {
  @Field(() => String)
  username!: string;

  @Field(() => String)
  password!: string;
}

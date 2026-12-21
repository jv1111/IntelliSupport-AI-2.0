import { Field, ID, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class ClientAuthUser {
  @Field(() => ID)
  id!: string;

  @Field(() => String)
  username!: string;
}

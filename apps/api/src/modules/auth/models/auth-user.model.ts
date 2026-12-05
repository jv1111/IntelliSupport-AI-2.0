import { Field, ID, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class AuthUser {
  @Field(() => ID)
  id!: string;

  @Field(() => String)
  username!: string;
}

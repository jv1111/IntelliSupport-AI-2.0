import { Field, GraphQLISODateTime, ID, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class StoreModel {
  @Field(() => ID)
  id!: string;

  @Field(() => String)
  name!: string;

  @Field(() => String)
  description!: string;

  @Field(() => String)
  slug!: string;

  @Field(() => String)
  username!: string;

  @Field(() => GraphQLISODateTime)
  accountCreatedAt!: Date;
}

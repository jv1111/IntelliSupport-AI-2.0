import { Field, ID, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class StoreSearchResultModel {
  @Field(() => ID)
  id!: string;

  @Field(() => String)
  name!: string;

  @Field(() => String)
  description!: string;

  @Field(() => String)
  slug!: string;
}

import { Field, ID, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class SampleProductModel {
  @Field(() => ID)
  sampleKey!: string;

  @Field(() => String)
  title!: string;

  @Field(() => String)
  provider!: string;

  @Field(() => String)
  category!: string;

  @Field(() => String)
  startingPrice!: string;

  @Field(() => String)
  billingPeriod!: string;

  @Field(() => String)
  description!: string;

  @Field(() => Boolean)
  added!: boolean;

  @Field(() => String, { nullable: true })
  productId!: string | null;
}

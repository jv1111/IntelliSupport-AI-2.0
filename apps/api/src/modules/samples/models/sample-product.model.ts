import { Field, Float, ID, ObjectType } from '@nestjs/graphql';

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

  @Field(() => Float)
  price!: number;

  @Field(() => String)
  billingPeriod!: string;

  @Field(() => String)
  description!: string;

  @Field(() => Boolean)
  added!: boolean;

  @Field(() => String, { nullable: true })
  productId!: string | null;
}

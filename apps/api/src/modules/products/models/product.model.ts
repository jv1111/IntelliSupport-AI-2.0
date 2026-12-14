import { Field, Float, HideField, ID, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class ProductModel {
  @Field(() => ID)
  id!: string;

  @Field(() => String)
  name!: string;

  @Field(() => String, { nullable: true })
  sku!: string | null;

  @Field(() => String)
  description!: string;

  @Field(() => Float, { nullable: true })
  price!: number | null;

  @Field(() => String, { nullable: true })
  organization!: string | null;

  @Field(() => Boolean)
  isSample!: boolean;

  @Field(() => String, { nullable: true })
  imageUrl?: string | null;

  @HideField()
  imagePath!: string | null;

  @Field(() => Date)
  createdAt!: Date;

  @Field(() => Date)
  updatedAt!: Date;
}

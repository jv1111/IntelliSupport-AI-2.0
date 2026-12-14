import { Field, HideField, ID, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class KnowledgeArticleModel {
  @Field(() => ID)
  id!: string;

  @Field(() => String)
  title!: string;

  @Field(() => String)
  topic!: string;

  @Field(() => String)
  content!: string;

  @Field(() => String, { nullable: true })
  productId!: string | null;

  @Field(() => Boolean)
  isSample!: boolean;

  @Field(() => String, { nullable: true })
  productName?: string | null;

  @HideField()
  storeId!: string;

  @HideField()
  product?: { name: string } | null;

  @Field(() => Date)
  createdAt!: Date;

  @Field(() => Date)
  updatedAt!: Date;
}

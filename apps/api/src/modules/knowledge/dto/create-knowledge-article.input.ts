import { Field, InputType } from '@nestjs/graphql';

@InputType()
export class CreateKnowledgeArticleInput {
  @Field(() => String)
  title!: string;

  @Field(() => String, { nullable: true })
  topic?: string | null;

  @Field(() => String)
  content!: string;

  @Field(() => String, { nullable: true })
  productId?: string | null;
}

import { Field, InputType } from '@nestjs/graphql';

@InputType()
export class UpdateKnowledgeArticleInput {
  @Field(() => String, { nullable: true })
  title?: string | null;

  @Field(() => String, { nullable: true })
  topic?: string | null;

  @Field(() => String, { nullable: true })
  content?: string | null;

  @Field(() => String, { nullable: true })
  productId?: string | null;
}

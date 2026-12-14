import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import { ProductModel } from '../../products/models/product.model.js';
import { BotReplyMessageModel } from './bot-reply-message.model.js';

@ObjectType()
export class BotReplyConfigurationModel {
  @Field(() => ID)
  id!: string;

  @Field(() => ProductModel)
  product!: ProductModel;

  @Field(() => Boolean)
  isSample!: boolean;

  @Field(() => Int)
  messageCount!: number;

  @Field(() => [BotReplyMessageModel], { nullable: true })
  messages?: BotReplyMessageModel[];

  @Field(() => Date)
  createdAt!: Date;

  @Field(() => Date)
  updatedAt!: Date;
}

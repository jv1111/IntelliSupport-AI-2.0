import { Field, ObjectType } from '@nestjs/graphql';
import { ProductModel } from '../../products/models/product.model.js';
import { ConversationModel } from '../../conversations/models/conversation.model.js';
import { PlaygroundBotMessageOptionModel } from './playground-bot-message-option.model.js';

@ObjectType()
export class PlaygroundProductContextModel {
  @Field(() => ProductModel)
  product!: ProductModel;

  @Field(() => ConversationModel)
  conversation!: ConversationModel;

  @Field(() => [PlaygroundBotMessageOptionModel])
  botMessages!: PlaygroundBotMessageOptionModel[];
}

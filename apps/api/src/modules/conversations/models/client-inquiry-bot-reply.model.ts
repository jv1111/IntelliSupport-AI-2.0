import { Field, ObjectType } from '@nestjs/graphql';
import { ConversationModel } from './conversation.model.js';
import { ClientInquiryBotQuestionModel } from './client-inquiry-bot-question.model.js';

@ObjectType()
export class ClientInquiryBotReplyModel {
  @Field(() => ConversationModel)
  conversation!: ConversationModel;

  @Field(() => [ClientInquiryBotQuestionModel])
  nextFollowUps!: ClientInquiryBotQuestionModel[];
}

import {
  Field,
  HideField,
  ID,
  ObjectType,
  registerEnumType,
} from '@nestjs/graphql';
import {
  ConversationMessageType,
  ConversationSenderType,
} from '../../../generated/prisma/enums.js';
import type { Prisma } from '../../../generated/prisma/client.js';

registerEnumType(ConversationSenderType, {
  name: 'ConversationSenderType',
});

registerEnumType(ConversationMessageType, {
  name: 'ConversationMessageType',
});

@ObjectType()
export class ConversationMessageModel {
  @Field(() => ID)
  id!: string;

  @Field(() => ID)
  conversationId!: string;

  @Field(() => ConversationSenderType)
  senderType!: ConversationSenderType;

  @Field(() => ConversationMessageType)
  messageType!: ConversationMessageType;

  @Field(() => String)
  content!: string;

  @HideField()
  metadata!: Prisma.JsonValue | null;

  @Field(() => Date)
  createdAt!: Date;
}

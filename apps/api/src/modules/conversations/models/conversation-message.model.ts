import {
  Field,
  type FieldMiddleware,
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

export function isAutoReply({
  senderType,
  metadata,
}: Pick<ConversationMessageModel, 'senderType' | 'metadata'>): boolean {
  const source =
    metadata && typeof metadata === 'object' && !Array.isArray(metadata)
      ? metadata.source
      : undefined;

  return senderType === ConversationSenderType.BOT && source !== 'GEMINI';
}

const resolveIsAutoReply: FieldMiddleware = ({ source }) =>
  isAutoReply(source as ConversationMessageModel);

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

  @Field(() => Boolean, { middleware: [resolveIsAutoReply] })
  isAutoReply?: boolean;

  @HideField()
  metadata!: Prisma.JsonValue | null;

  @Field(() => Date)
  createdAt!: Date;
}

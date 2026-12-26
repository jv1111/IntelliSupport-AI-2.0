import {
  Field,
  HideField,
  ID,
  ObjectType,
  registerEnumType,
} from '@nestjs/graphql';
import { ConversationStatus } from '../../../generated/prisma/enums.js';
import { SupportTicketModel } from '../../support-tickets/models/support-ticket.model.js';
import { ConversationMessageModel } from './conversation-message.model.js';

registerEnumType(ConversationStatus, {
  name: 'ConversationStatus',
});

@ObjectType()
export class ConversationModel {
  @Field(() => ID)
  id!: string;

  @HideField()
  storeId!: string;

  @HideField()
  userClientId!: string | null;

  @HideField()
  generalChatKey!: string | null;

  @Field(() => ID, { nullable: true })
  productId!: string | null;

  @Field(() => ConversationStatus)
  status!: ConversationStatus;

  @Field(() => String, { nullable: true })
  subject!: string | null;

  @Field(() => String, { nullable: true })
  customerName!: string | null;

  @Field(() => String, { nullable: true })
  customerEmail!: string | null;

  @Field(() => String, { nullable: true })
  customerExternalId!: string | null;

  @Field(() => Date)
  createdAt!: Date;

  @Field(() => Date)
  updatedAt!: Date;

  @Field(() => Date, { nullable: true })
  lastMessageAt!: Date | null;

  @Field(() => [ConversationMessageModel], { nullable: true })
  messages?: ConversationMessageModel[];

  @Field(() => SupportTicketModel, { nullable: true })
  supportTicket?: SupportTicketModel | null;
}

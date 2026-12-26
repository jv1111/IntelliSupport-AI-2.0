import {
  Field,
  HideField,
  ID,
  ObjectType,
  registerEnumType,
} from '@nestjs/graphql';
import {
  SupportTicketPriority,
  SupportTicketStatus,
} from '../../../generated/prisma/enums.js';

registerEnumType(SupportTicketStatus, {
  name: 'SupportTicketStatus',
});

registerEnumType(SupportTicketPriority, {
  name: 'SupportTicketPriority',
});

@ObjectType()
export class SupportTicketModel {
  @Field(() => ID)
  id!: string;

  @Field(() => String)
  code!: string;

  @Field(() => String)
  subject!: string;

  @Field(() => SupportTicketStatus)
  status!: SupportTicketStatus;

  @Field(() => SupportTicketPriority)
  priority!: SupportTicketPriority;

  @HideField()
  storeId!: string;

  @HideField()
  userClientId!: string | null;

  @Field(() => ID, { nullable: true })
  productId!: string | null;

  @Field(() => String, { nullable: true })
  productName!: string | null;

  @Field(() => String, { nullable: true })
  customerName!: string | null;

  @Field(() => String, { nullable: true })
  customerEmail!: string | null;

  @Field(() => ID, { nullable: true })
  conversationId!: string | null;

  @Field(() => Date)
  createdAt!: Date;

  @Field(() => Date)
  updatedAt!: Date;
}

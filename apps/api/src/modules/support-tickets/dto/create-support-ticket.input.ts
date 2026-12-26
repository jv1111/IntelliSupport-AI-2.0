import { Field, ID, InputType } from '@nestjs/graphql';
import { SupportTicketPriority } from '../../../generated/prisma/enums.js';

@InputType()
export class CreateSupportTicketInput {
  @Field(() => String)
  subject!: string;

  @Field(() => SupportTicketPriority, { nullable: true })
  priority?: SupportTicketPriority;

  @Field(() => ID, { nullable: true })
  conversationId?: string | null;
}

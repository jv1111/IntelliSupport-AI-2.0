import { Field, InputType } from '@nestjs/graphql';
import {
  SupportTicketPriority,
  SupportTicketStatus,
} from '../../../generated/prisma/enums.js';

@InputType()
export class UpdateSupportTicketInput {
  @Field(() => String, { nullable: true })
  subject?: string | null;

  @Field(() => SupportTicketStatus, { nullable: true })
  status?: SupportTicketStatus | null;

  @Field(() => SupportTicketPriority, { nullable: true })
  priority?: SupportTicketPriority | null;
}

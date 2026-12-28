import { Field, Float, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class DashboardConversationSummaryModel {
  @Field(() => Int)
  total!: number;

  @Field(() => String)
  change!: string;

  @Field(() => Int)
  active!: number;

  @Field(() => Int)
  awaiting!: number;

  @Field(() => Int)
  activeTotal!: number;
}

@ObjectType()
export class DashboardTicketSummaryModel {
  @Field(() => Int)
  open!: number;

  @Field(() => Int)
  inProgress!: number;

  @Field(() => Int)
  unresolved!: number;

  @Field(() => Int)
  high!: number;

  @Field(() => Int)
  medium!: number;

  @Field(() => Int)
  low!: number;
}

@ObjectType()
export class DashboardBotSummaryModel {
  @Field(() => Boolean)
  enabled!: boolean;

  @Field(() => Boolean)
  instantReply!: boolean;

  @Field(() => Float, { nullable: true })
  resolutionRate!: number | null;

  @Field(() => Int)
  configuredProducts!: number;
}

@ObjectType()
export class DashboardResourceSummaryModel {
  @Field(() => Int)
  products!: number;

  @Field(() => Int)
  articles!: number;
}

@ObjectType()
export class DashboardConversationModel {
  @Field(() => String)
  id!: string;

  @Field(() => String)
  subject!: string;

  @Field(() => String)
  customer!: string;

  @Field(() => String)
  product!: string;

  @Field(() => String)
  status!: string;

  @Field(() => String)
  statusVariant!: string;

  @Field(() => Date)
  updatedAt!: Date;
}

@ObjectType()
export class DashboardActivityModel {
  @Field(() => String)
  id!: string;

  @Field(() => String)
  type!: string;

  @Field(() => String)
  title!: string;

  @Field(() => String)
  description!: string;

  @Field(() => Date)
  createdAt!: Date;
}

@ObjectType()
export class BusinessDashboardModel {
  @Field(() => DashboardConversationSummaryModel)
  conversations!: DashboardConversationSummaryModel;

  @Field(() => DashboardTicketSummaryModel)
  tickets!: DashboardTicketSummaryModel;

  @Field(() => DashboardBotSummaryModel)
  bot!: DashboardBotSummaryModel;

  @Field(() => DashboardResourceSummaryModel)
  resources!: DashboardResourceSummaryModel;

  @Field(() => [DashboardConversationModel])
  recentConversations!: DashboardConversationModel[];

  @Field(() => [DashboardActivityModel])
  activities!: DashboardActivityModel[];
}

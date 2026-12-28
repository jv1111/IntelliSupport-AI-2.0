import { formatChatTime } from '@intellisupport/ui';
import type {
  DashboardActivity,
  DashboardConversation,
  DashboardPeriod,
  DashboardSummary,
} from '@/sample/dashboard';
import { requestBusinessGraphQL } from '../business-graphql';

interface DashboardConversationRecord {
  id: string;
  subject: string;
  customer: string;
  product: string;
  status: string;
  statusVariant: string;
  updatedAt: string;
}

interface DashboardActivityRecord {
  id: string;
  type: string;
  title: string;
  description: string;
  createdAt: string;
}

interface DashboardGraphQLData {
  businessDashboard: {
    conversations: DashboardSummary['conversations'];
    tickets: DashboardSummary['tickets'];
    bot: DashboardSummary['bot'];
    resources: DashboardSummary['resources'];
    recentConversations: DashboardConversationRecord[];
    activities: DashboardActivityRecord[];
  };
}

export interface BusinessDashboardData {
  summary: DashboardSummary;
  conversations: DashboardConversation[];
  activities: DashboardActivity[];
}

export async function getBusinessDashboard(
  period: DashboardPeriod,
): Promise<BusinessDashboardData> {
  const result = await requestBusinessGraphQL<
    DashboardGraphQLData,
    { period: DashboardPeriod }
  >(
    `query BusinessDashboard($period: String) {
      businessDashboard(period: $period) {
        conversations {
          total
          change
          active
          awaiting
          activeTotal
        }
        tickets {
          open
          inProgress
          unresolved
          high
          medium
          low
        }
        bot {
          enabled
          instantReply
          resolutionRate
          configuredProducts
        }
        resources {
          products
          articles
        }
        recentConversations {
          id
          subject
          customer
          product
          status
          statusVariant
          updatedAt
        }
        activities {
          id
          type
          title
          description
          createdAt
        }
      }
    }`,
    { period },
  );

  if (!result.success) {
    throw new Error(result.message);
  }

  const dashboard = result.data.businessDashboard;

  return {
    summary: {
      conversations: dashboard.conversations,
      tickets: dashboard.tickets,
      bot: dashboard.bot,
      resources: dashboard.resources,
    },
    conversations: dashboard.recentConversations.map((conversation) => ({
      id: conversation.id,
      subject: conversation.subject,
      customer: conversation.customer,
      product: conversation.product,
      status: conversation.status,
      statusVariant:
        conversation.statusVariant as DashboardConversation['statusVariant'],
      time: formatChatTime(new Date(conversation.updatedAt)),
    })),
    activities: dashboard.activities.map((activity) => ({
      id: activity.id,
      type:
        activity.type === 'ticket' || activity.type === 'message'
          ? activity.type
          : 'ai',
      title: activity.title,
      description: activity.description,
      time: formatChatTime(new Date(activity.createdAt)),
    })),
  };
}

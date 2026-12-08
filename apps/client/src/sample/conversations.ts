import { supportTickets, type TicketStatus } from './tickets';

export type ConversationKind = 'direct-message' | 'ticket';
export type ConversationMessageAuthor = 'contact' | 'customer';

export interface ConversationMessageSample {
  author: ConversationMessageAuthor;
  text: string;
  time: string;
}

export interface ConversationSample {
  id: string;
  kind: ConversationKind;
  title: string;
  organization?: string;
  relatedItem?: string;
  subtitle: string;
  preview: string;
  updatedAt: string;
  ticketId?: string;
  ticketStatus?: TicketStatus;
  online?: boolean;
  messages: ConversationMessageSample[];
}

const ticketMessages: Record<string, ConversationMessageSample[]> = {
  'TCK-1042': [
    {
      author: 'contact',
      text: 'We have started reviewing your VPC peering requirements.',
      time: '9:18 AM',
    },
    {
      author: 'customer',
      text: 'Thanks. Please include the staging environment in the review.',
      time: '9:26 AM',
    },
    {
      author: 'contact',
      text: 'Absolutely. We will include staging in the proposed configuration.',
      time: '9:42 AM',
    },
  ],
  'TCK-1039': [
    {
      author: 'contact',
      text: 'We have received the updated SAML metadata and are validating the certificate.',
      time: 'Yesterday',
    },
    {
      author: 'customer',
      text: 'Please let me know when the new certificate is ready to test.',
      time: 'Yesterday',
    },
  ],
};

const ticketConversations: ConversationSample[] = supportTickets
  .filter((ticket) => ticket.status !== 'Resolved')
  .map((ticket) => ({
    id: `ticket-${ticket.id}`,
    kind: 'ticket',
    title: ticket.subject,
    relatedItem: ticket.relatedItem,
    subtitle: 'Support Ticket',
    preview: ticketMessages[ticket.id]?.at(-1)?.text ?? ticket.subject,
    updatedAt: ticket.updatedAt,
    ticketId: ticket.id,
    ticketStatus: ticket.status,
    messages: ticketMessages[ticket.id] ?? [],
  }));

export const sampleConversations: ConversationSample[] = [
  ...ticketConversations,
  {
    id: 'direct-stratos-systems',
    kind: 'direct-message',
    title: 'Stratos Systems',
    organization: 'Stratos Systems',
    subtitle: 'Elena Rostova · Solutions Architect',
    preview:
      'Would you like a custom throughput estimate for your Asia-Pacific workloads?',
    updatedAt: '10:14 AM',
    online: true,
    messages: [
      {
        author: 'contact',
        text: 'Hi there! I saw you bookmarked CloudScale Enterprise Cluster.',
        time: '10:14 AM',
      },
      {
        author: 'contact',
        text: 'Would you like a custom throughput estimate for your Asia-Pacific workloads?',
        time: '10:15 AM',
      },
    ],
  },
];

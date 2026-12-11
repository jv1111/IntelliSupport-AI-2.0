import type { ChatMessage } from '@intellisupport/ui';

export type SupportTicketStatus = 'open' | 'in-progress' | 'resolved';

export type SupportTicketPriority = 'high' | 'medium' | 'low';

export interface SupportTicket {
  id: string;
  code: string;
  subject: string;
  productName: string;
  priority: SupportTicketPriority;
  status: SupportTicketStatus;
  updatedAt: string;
}

export const supportTicketStatusOptions = [
  { value: 'open', label: 'Open' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' },
] as const;

export const supportTicketPriorityOptions = [
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
] as const;

export const getSupportTicketStatusLabel = (status: SupportTicketStatus) =>
  supportTicketStatusOptions.find((option) => option.value === status)?.label ??
  status;

export const getSupportTicketPriorityLabel = (
  priority: SupportTicketPriority,
) =>
  supportTicketPriorityOptions.find((option) => option.value === priority)
    ?.label ?? priority;

export const supportTickets: SupportTicket[] = [
  {
    id: 'tk-4821',
    code: 'TK-4821',
    subject: 'Unable to provision Kubernetes node',
    productName: 'CloudScale Enterprise Cluster',
    priority: 'high',
    status: 'in-progress',
    updatedAt: '12 mins ago',
  },
  {
    id: 'tk-4819',
    code: 'TK-4819',
    subject: 'Firmware update loop on Wi-Fi router',
    productName: 'Smart Wi-Fi Router',
    priority: 'medium',
    status: 'open',
    updatedAt: '1 hour ago',
  },
  {
    id: 'tk-4795',
    code: 'TK-4795',
    subject: 'Billing error on enterprise subscription',
    productName: 'Support Copilot Pro',
    priority: 'high',
    status: 'resolved',
    updatedAt: 'Yesterday',
  },
  {
    id: 'tk-4782',
    code: 'TK-4782',
    subject: 'API token authentication failing',
    productName: 'Secure Knowledge Hub',
    priority: 'high',
    status: 'in-progress',
    updatedAt: '2 days ago',
  },
  {
    id: 'tk-4751',
    code: 'TK-4751',
    subject: 'Smart lock keypad not responding',
    productName: 'Smart Door Lock',
    priority: 'low',
    status: 'resolved',
    updatedAt: '3 days ago',
  },
  {
    id: 'tk-4744',
    code: 'TK-4744',
    subject: 'Cluster autoscaler not scaling down',
    productName: 'CloudScale Enterprise Cluster',
    priority: 'medium',
    status: 'in-progress',
    updatedAt: '4 days ago',
  },
  {
    id: 'tk-4738',
    code: 'TK-4738',
    subject: 'Router drops connection every hour',
    productName: 'Smart Wi-Fi Router',
    priority: 'high',
    status: 'open',
    updatedAt: '5 days ago',
  },
  {
    id: 'tk-4730',
    code: 'TK-4730',
    subject: 'Knowledge article sync stuck',
    productName: 'Secure Knowledge Hub',
    priority: 'medium',
    status: 'in-progress',
    updatedAt: '1 week ago',
  },
  {
    id: 'tk-4722',
    code: 'TK-4722',
    subject: 'Door lock battery drains quickly',
    productName: 'Smart Door Lock',
    priority: 'low',
    status: 'open',
    updatedAt: '1 week ago',
  },
  {
    id: 'tk-4715',
    code: 'TK-4715',
    subject: 'Copilot replies in the wrong language',
    productName: 'Support Copilot Pro',
    priority: 'medium',
    status: 'open',
    updatedAt: '2 weeks ago',
  },
  {
    id: 'tk-4709',
    code: 'TK-4709',
    subject: 'Single sign-on redirect loop',
    productName: 'Secure Knowledge Hub',
    priority: 'high',
    status: 'in-progress',
    updatedAt: '2 weeks ago',
  },
  {
    id: 'tk-4701',
    code: 'TK-4701',
    subject: 'Invoice PDF fails to download',
    productName: 'Support Copilot Pro',
    priority: 'low',
    status: 'resolved',
    updatedAt: '3 weeks ago',
  },
];

export const supportTicketMessages: Record<string, ChatMessage[]> = {
  'tk-4821': [
    {
      author: 'contact',
      text: 'I cannot provision a new Kubernetes node in my cluster.',
      time: '9:05 AM',
    },
    {
      author: 'customer',
      text: 'Thanks for reporting this. Which region are you provisioning in?',
      time: '9:12 AM',
    },
  ],
  'tk-4819': [
    {
      author: 'contact',
      text: 'The router keeps restarting after the latest firmware update.',
      time: '8:40 AM',
    },
  ],
  'tk-4795': [
    {
      author: 'contact',
      text: 'I was charged twice for my enterprise subscription.',
      time: 'Yesterday',
    },
    {
      author: 'customer',
      text: 'The duplicate charge has been refunded. Please allow 3-5 business days.',
      time: 'Yesterday',
    },
  ],
};

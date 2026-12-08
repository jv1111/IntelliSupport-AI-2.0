export type TicketPriority = 'High' | 'Normal';
export type TicketStatus = 'Open' | 'In Progress' | 'Resolved';

export interface SupportTicketSample {
  id: string;
  subject: string;
  relatedItem: string;
  priority: TicketPriority;
  status: TicketStatus;
  updatedAt: string;
}

export const supportTickets: SupportTicketSample[] = [
  {
    id: 'TCK-1042',
    subject: 'Dedicated VPC Peering Setup',
    relatedItem: 'CloudScale Enterprise Cluster',
    priority: 'High',
    status: 'Open',
    updatedAt: '18 mins ago',
  },
  {
    id: 'TCK-1039',
    subject: 'SSO SAML Metadata Certificate Renewal',
    relatedItem: 'ZeroTrust Identity Guard',
    priority: 'Normal',
    status: 'In Progress',
    updatedAt: '3 hours ago',
  },
  {
    id: 'TCK-1031',
    subject: 'Q3 SLA Uptime Credit Verification',
    relatedItem: '24/7 DevOps Managed SRE',
    priority: 'Normal',
    status: 'Resolved',
    updatedAt: '2 days ago',
  },
];

export const ticketRelatedItems = [
  'CloudScale Enterprise Cluster',
  'ZeroTrust Identity Guard',
  '24/7 DevOps Managed SRE',
];

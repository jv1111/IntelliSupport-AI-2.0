import type { ChatMessage, ConversationKind } from '@intellisupport/ui';

export type ConversationTicketStatus = 'Open' | 'In Progress' | 'Resolved';

export interface BusinessConversation {
  id: string;
  kind: ConversationKind;
  title: string;
  subtitle: string;
  preview: string;
  updatedAt: string;
  ticketId?: string;
  ticketStatus?: ConversationTicketStatus;
  online?: boolean;
  messages: ChatMessage[];
}

export const businessConversations: BusinessConversation[] = [
  {
    id: 'ticket-TCK-2001',
    kind: 'ticket',
    title: 'Keypad not responding after battery change',
    subtitle: 'Maria Santos · Smart Door Lock',
    preview: 'Yes, I double-checked and it is still the same.',
    updatedAt: '12 mins ago',
    ticketId: 'TCK-2001',
    ticketStatus: 'Open',
    messages: [
      {
        author: 'contact',
        text: 'I replaced the batteries but the keypad still does not light up.',
        time: '9:12 AM',
      },
      {
        author: 'customer',
        text: 'Thanks for reaching out. Please confirm the batteries are inserted with the correct polarity.',
        time: '9:20 AM',
      },
      {
        author: 'contact',
        text: 'Yes, I double-checked and it is still the same.',
        time: '9:31 AM',
      },
    ],
  },
  {
    id: 'ticket-TCK-2002',
    kind: 'ticket',
    title: 'Router drops connection every evening',
    subtitle: 'Daniel Reyes · Smart Wi-Fi Router',
    preview: 'We are checking the firmware logs for your router.',
    updatedAt: '2 hours ago',
    ticketId: 'TCK-2002',
    ticketStatus: 'In Progress',
    messages: [
      {
        author: 'contact',
        text: 'My router disconnects around 7 PM every day.',
        time: 'Yesterday',
      },
      {
        author: 'customer',
        text: 'We are checking the firmware logs for your router.',
        time: 'Yesterday',
      },
    ],
  },
  {
    id: 'direct-juan-dela-cruz',
    kind: 'direct-message',
    title: 'Juan dela Cruz',
    subtitle: 'Smart Door Lock customer',
    preview: 'Can I add more than one guest access code?',
    updatedAt: '10:14 AM',
    online: true,
    messages: [
      {
        author: 'contact',
        text: 'Hi! I just installed my Smart Door Lock.',
        time: '10:12 AM',
      },
      {
        author: 'contact',
        text: 'Can I add more than one guest access code?',
        time: '10:14 AM',
      },
    ],
  },
  {
    id: 'direct-anna-villanueva',
    kind: 'direct-message',
    title: 'Anna Villanueva',
    subtitle: 'Smart Wi-Fi Router customer',
    preview: 'Thank you, the guest network is working now.',
    updatedAt: 'Yesterday',
    messages: [
      {
        author: 'contact',
        text: 'How do I set up a guest network?',
        time: 'Yesterday',
      },
      {
        author: 'customer',
        text: 'Open the router settings and enable the guest network option.',
        time: 'Yesterday',
      },
      {
        author: 'contact',
        text: 'Thank you, the guest network is working now.',
        time: 'Yesterday',
      },
    ],
  },
];

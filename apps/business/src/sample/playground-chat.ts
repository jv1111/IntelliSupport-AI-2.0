import type { ChatMessage } from '@intellisupport/ui';

import type { InstantChatReplyMessage } from '@/sample/bot-manager';

export const playgroundChatMessages: ChatMessage[] = [
  {
    author: 'contact',
    text: 'Hi there! Thanks for your interest. What would you like to know?',
    time: '10:14 AM',
  },
];

const playgroundQuickReplies: Record<string, InstantChatReplyMessage[]> = {
  'cloudscale-enterprise-cluster': [
    {
      id: 'message-1',
      question: 'Where is my order?',
      answer:
        'Use your tracking number to check the order status on our portal.',
    },
    {
      id: 'message-2',
      question: 'How do I upgrade my cluster?',
      answer:
        'You can upgrade from your cluster settings, or our team can plan a zero-downtime upgrade with you.',
    },
    {
      id: 'message-3',
      question: 'What is the cluster SLA?',
      answer:
        'CloudScale Enterprise Cluster includes a 99.99% SLA with multi-region failover.',
    },
  ],
};

export function getPlaygroundQuickReplies(productId: string) {
  return playgroundQuickReplies[productId] ?? [];
}

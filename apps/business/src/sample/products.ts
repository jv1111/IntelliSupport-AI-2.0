import type { BusinessProductCardProps } from '@/components/products/business-product-card';

export type BusinessProductSample = Omit<
  BusinessProductCardProps,
  'image' | 'onEditClick'
> & {
  imageSrc: string;
};

export const businessProducts: BusinessProductSample[] = [
  {
    category: 'Product',
    provider: 'IntelliSupport',
    title: 'CloudScale Enterprise Cluster',
    description:
      'Auto-scaling Kubernetes infrastructure with multi-region failover and 99.99% SLA uptime guarantee.',
    startingPrice: '$490',
    billingPeriod: '/ mo',
    imageSrc: '/sample-items/sp_camera.jpg',
    inquiryCount: 342,
    needsUpdateReason: 'Getting most tickets',
  },
  {
    category: 'Service',
    provider: 'IntelliSupport',
    title: 'Support Copilot Pro',
    description:
      'AI-powered agents that resolve routine customer questions around the clock.',
    startingPrice: '$129',
    billingPeriod: '/ mo',
    imageSrc: '/sample-items/sp_camera.jpg',
    inquiryCount: 218,
  },
  {
    category: 'Product',
    provider: 'IntelliSupport',
    title: 'Customer Support Analytics',
    description:
      'Clear dashboards for response times, customer sentiment, and team performance.',
    startingPrice: '$89',
    billingPeriod: '/ mo',
    imageSrc: '/sample-items/sp_camera.jpg',
    inquiryCount: 156,
  },
  {
    category: 'Product',
    provider: 'IntelliSupport',
    title: 'Secure Knowledge Hub',
    description:
      'A protected knowledge base for product guides, internal notes, and approved answers.',
    startingPrice: '$75',
    billingPeriod: '/ mo',
    imageSrc: '/sample-items/sp_camera.jpg',
    inquiryCount: 97,
  },
  {
    category: 'Service',
    provider: 'IntelliSupport',
    title: 'Priority Ticketing Suite',
    description:
      'Smart ticket routing and service-level tracking for growing support teams.',
    startingPrice: '$199',
    billingPeriod: '/ mo',
    imageSrc: '/sample-items/sp_camera.jpg',
    inquiryCount: 264,
    needsUpdateReason: 'Getting most tickets',
  },
  {
    category: 'Product',
    provider: 'IntelliSupport',
    title: 'Omnichannel Connect',
    description:
      'Bring email, chat, and social conversations together in one shared workspace.',
    startingPrice: '$149',
    billingPeriod: '/ mo',
    imageSrc: '/sample-items/sp_camera.jpg',
    inquiryCount: 84,
  },
  {
    category: 'Service',
    provider: 'IntelliSupport',
    title: 'Workflow Automation Engine',
    description:
      'Automate repetitive support tasks with flexible rules and no-code workflows.',
    startingPrice: '$99',
    billingPeriod: '/ mo',
    imageSrc: '/sample-items/sp_camera.jpg',
    inquiryCount: 61,
  },
  {
    category: 'Service',
    provider: 'IntelliSupport',
    title: 'Agent Assist Enterprise',
    description:
      'Give agents real-time recommendations, summaries, and reply suggestions.',
    startingPrice: '$249',
    billingPeriod: '/ mo',
    imageSrc: '/sample-items/sp_camera.jpg',
    inquiryCount: 1204,
  },
];

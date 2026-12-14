import type { ProductCardProps } from '@intellisupport/ui';

export type StoreProductSample = Omit<
  ProductCardProps,
  'image' | 'isSaved' | 'onBookmarkClick' | 'onInquireClick'
> & {
  imageSrc: string;
};

export const storeProducts: StoreProductSample[] = [
  {
    category: 'Product',
    provider: 'Stratos Systems',
    title: 'CloudScale Enterprise Cluster',
    description:
      'Auto-scaling Kubernetes infrastructure with multi-region failover and 99.99% SLA uptime guarantee.',
    startingPrice: '₱490',
    billingPeriod: '/ mo',
    imageSrc: '/sample-items/sp_camera.jpg',
  },
  {
    category: 'Service',
    provider: 'Novacore AI',
    title: 'Support Copilot Pro',
    description:
      'AI-powered agents that resolve routine customer questions around the clock.',
    startingPrice: '₱129',
    billingPeriod: '/ mo',
    imageSrc: '/sample-items/sp_camera.jpg',
  },
  {
    category: 'Product',
    provider: 'InsightForge',
    title: 'Customer Support Analytics',
    description:
      'Clear dashboards for response times, customer sentiment, and team performance.',
    startingPrice: '₱89',
    billingPeriod: '/ mo',
    imageSrc: '/sample-items/sp_camera.jpg',
  },
  {
    category: 'Product',
    provider: 'VaultNine',
    title: 'Secure Knowledge Hub',
    description:
      'A protected knowledge base for product guides, internal notes, and approved answers.',
    startingPrice: '₱75',
    billingPeriod: '/ mo',
    imageSrc: '/sample-items/sp_camera.jpg',
  },
  {
    category: 'Service',
    provider: 'QueueWorks',
    title: 'Priority Ticketing Suite',
    description:
      'Smart ticket routing and service-level tracking for growing support teams.',
    startingPrice: '₱199',
    billingPeriod: '/ mo',
    imageSrc: '/sample-items/sp_camera.jpg',
  },
  {
    category: 'Product',
    provider: 'Relay Systems',
    title: 'Omnichannel Connect',
    description:
      'Bring email, chat, and social conversations together in one shared workspace.',
    startingPrice: '₱149',
    billingPeriod: '/ mo',
    imageSrc: '/sample-items/sp_camera.jpg',
  },
  {
    category: 'Service',
    provider: 'FlowPilot',
    title: 'Workflow Automation Engine',
    description:
      'Automate repetitive support tasks with flexible rules and no-code workflows.',
    startingPrice: '₱99',
    billingPeriod: '/ mo',
    imageSrc: '/sample-items/sp_camera.jpg',
  },
  {
    category: 'Service',
    provider: 'IntelliSupport',
    title: 'Agent Assist Enterprise',
    description:
      'Give agents real-time recommendations, summaries, and reply suggestions.',
    startingPrice: '₱249',
    billingPeriod: '/ mo',
    imageSrc: '/sample-items/sp_camera.jpg',
  },
];

export const savedProducts = storeProducts.slice(0, 1);

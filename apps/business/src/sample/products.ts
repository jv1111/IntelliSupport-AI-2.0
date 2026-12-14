import type { BusinessProductCardProps } from '@/components/products/business-product-card';

export type BusinessProductSample = Omit<
  BusinessProductCardProps,
  'image' | 'onEditClick'
> & {
  imageSrc: string;
  modelSku: string;
  organization: string;
  imageName: string;
  imageSize: string;
};

export const businessProducts: BusinessProductSample[] = [
  {
    isSample: true,
    productId: 'cloudscale-enterprise-cluster',
    category: 'Product',
    provider: 'IntelliSupport',
    title: 'CloudScale Enterprise Cluster',
    description:
      'Auto-scaling Kubernetes infrastructure with multi-region failover and 99.99% SLA. Includes enterprise-grade managed container orchestration, automated load balancing, cluster self-healing, dedicated ingress controllers, and cross-region replication.',
    startingPrice: '₱490',
    billingPeriod: '/ mo',
    imageSrc: '/sample-items/sp_camera.jpg',
    imageName: 'sp_camera.jpg',
    imageSize: '630 KB',
    modelSku: 'CS-ENT-K8S-01',
    organization: 'Stratos Systems',
    inquiryCount: 342,
    needsUpdateReason: 'Getting most tickets',
  },
  {
    isSample: true,
    productId: 'support-copilot-pro',
    category: 'Service',
    provider: 'IntelliSupport',
    title: 'Support Copilot Pro',
    description:
      'AI-powered agents that resolve routine customer questions around the clock.',
    startingPrice: '₱129',
    billingPeriod: '/ mo',
    imageSrc: '/sample-items/sp_camera.jpg',
    imageName: 'sp_camera.jpg',
    imageSize: '630 KB',
    modelSku: '',
    organization: 'Stratos Systems',
    inquiryCount: 218,
  },
  {
    isSample: true,
    productId: 'customer-support-analytics',
    category: 'Product',
    provider: 'IntelliSupport',
    title: 'Customer Support Analytics',
    description:
      'Clear dashboards for response times, customer sentiment, and team performance.',
    startingPrice: '₱89',
    billingPeriod: '/ mo',
    imageSrc: '/sample-items/sp_camera.jpg',
    imageName: 'sp_camera.jpg',
    imageSize: '630 KB',
    modelSku: '',
    organization: 'Stratos Systems',
    inquiryCount: 156,
  },
  {
    isSample: true,
    productId: 'secure-knowledge-hub',
    category: 'Product',
    provider: 'IntelliSupport',
    title: 'Secure Knowledge Hub',
    description:
      'A protected knowledge base for product guides, internal notes, and approved answers.',
    startingPrice: '₱75',
    billingPeriod: '/ mo',
    imageSrc: '/sample-items/sp_camera.jpg',
    imageName: 'sp_camera.jpg',
    imageSize: '630 KB',
    modelSku: '',
    organization: 'Stratos Systems',
    inquiryCount: 97,
  },
  {
    isSample: true,
    productId: 'priority-ticketing-suite',
    category: 'Service',
    provider: 'IntelliSupport',
    title: 'Priority Ticketing Suite',
    description:
      'Smart ticket routing and service-level tracking for growing support teams.',
    startingPrice: '₱199',
    billingPeriod: '/ mo',
    imageSrc: '/sample-items/sp_camera.jpg',
    imageName: 'sp_camera.jpg',
    imageSize: '630 KB',
    modelSku: '',
    organization: 'Stratos Systems',
    inquiryCount: 264,
    needsUpdateReason: 'Getting most tickets',
  },
  {
    isSample: true,
    productId: 'omnichannel-connect',
    category: 'Product',
    provider: 'IntelliSupport',
    title: 'Omnichannel Connect',
    description:
      'Bring email, chat, and social conversations together in one shared workspace.',
    startingPrice: '₱149',
    billingPeriod: '/ mo',
    imageSrc: '/sample-items/sp_camera.jpg',
    imageName: 'sp_camera.jpg',
    imageSize: '630 KB',
    modelSku: '',
    organization: 'Stratos Systems',
    inquiryCount: 84,
  },
  {
    isSample: true,
    productId: 'workflow-automation-engine',
    category: 'Service',
    provider: 'IntelliSupport',
    title: 'Workflow Automation Engine',
    description:
      'Automate repetitive support tasks with flexible rules and no-code workflows.',
    startingPrice: '₱99',
    billingPeriod: '/ mo',
    imageSrc: '/sample-items/sp_camera.jpg',
    imageName: 'sp_camera.jpg',
    imageSize: '630 KB',
    modelSku: '',
    organization: 'Stratos Systems',
    inquiryCount: 61,
  },
  {
    isSample: true,
    productId: 'agent-assist-enterprise',
    category: 'Service',
    provider: 'IntelliSupport',
    title: 'Agent Assist Enterprise',
    description:
      'Give agents real-time recommendations, summaries, and reply suggestions.',
    startingPrice: '₱249',
    billingPeriod: '/ mo',
    imageSrc: '/sample-items/sp_camera.jpg',
    imageName: 'sp_camera.jpg',
    imageSize: '630 KB',
    modelSku: '',
    organization: 'Stratos Systems',
    inquiryCount: 1204,
  },
];

export function getBusinessProduct(productId: string) {
  return businessProducts.find((product) => product.productId === productId);
}

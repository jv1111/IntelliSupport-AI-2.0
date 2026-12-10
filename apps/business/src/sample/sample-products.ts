export interface SampleProduct {
  productId: string;
  imageSrc: string;
  category: string;
  provider: string;
  title: string;
  startingPrice: string;
  billingPeriod: string;
}

const sampleImageSrc = '/sample-items/sp_camera.jpg';

export const sampleProducts: SampleProduct[] = [
  {
    productId: 'sample-smart-wifi-router',
    imageSrc: sampleImageSrc,
    category: 'Hardware',
    provider: 'Nexora Networks',
    title: 'Smart Wi-Fi Router',
    startingPrice: '$129',
    billingPeriod: '/ mo',
  },
  {
    productId: 'sample-smart-door-lock',
    imageSrc: sampleImageSrc,
    category: 'Smart Home',
    provider: 'Guardline',
    title: 'Smart Door Lock',
    startingPrice: '$149',
    billingPeriod: '/ mo',
  },
  {
    productId: 'sample-smart-home-camera-4k',
    imageSrc: sampleImageSrc,
    category: 'Surveillance',
    provider: 'Guardline',
    title: 'Smart Home Camera 4K',
    startingPrice: '$45',
    billingPeriod: '/ mo',
  },
  {
    productId: 'sample-enterprise-storage-array',
    imageSrc: sampleImageSrc,
    category: 'Hardware',
    provider: 'Stratos Systems',
    title: 'Enterprise Storage Array',
    startingPrice: '$350',
    billingPeriod: '/ mo',
  },
  {
    productId: 'sample-smart-thermostat-pro',
    imageSrc: sampleImageSrc,
    category: 'Smart Home',
    provider: 'Nexora Networks',
    title: 'Smart Thermostat Pro',
    startingPrice: '$65',
    billingPeriod: '/ mo',
  },
  {
    productId: 'sample-biometric-access-scanner',
    imageSrc: sampleImageSrc,
    category: 'Security',
    provider: 'Guardline',
    title: 'Biometric Access Scanner',
    startingPrice: '$210',
    billingPeriod: '/ mo',
  },
  {
    productId: 'sample-ai-voice-agent',
    imageSrc: sampleImageSrc,
    category: 'Service',
    provider: 'IntelliSupport',
    title: 'AI Voice Agent',
    startingPrice: '$179',
    billingPeriod: '/ mo',
  },
  {
    productId: 'sample-live-chat-widget',
    imageSrc: sampleImageSrc,
    category: 'Product',
    provider: 'IntelliSupport',
    title: 'Live Chat Widget',
    startingPrice: '$39',
    billingPeriod: '/ mo',
  },
  {
    productId: 'sample-customer-feedback-hub',
    imageSrc: sampleImageSrc,
    category: 'SaaS',
    provider: 'InsightForge',
    title: 'Customer Feedback Hub',
    startingPrice: '$59',
    billingPeriod: '/ mo',
  },
  {
    productId: 'sample-managed-network-monitoring',
    imageSrc: sampleImageSrc,
    category: 'Service',
    provider: 'Nexora Networks',
    title: 'Managed Network Monitoring',
    startingPrice: '$119',
    billingPeriod: '/ mo',
  },
];

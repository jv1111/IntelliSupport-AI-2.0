export interface SampleProductTemplate {
  sampleKey: string;
  title: string;
  provider: string;
  category: string;
  startingPrice: string;
  billingPeriod: string;
  description: string;
}

export interface SampleKnowledgeTemplate {
  sampleKey: string;
  productSampleKey: string | null;
  title: string;
  topic: string;
  content: string;
}

export const SAMPLE_PRODUCTS: SampleProductTemplate[] = [
  {
    sampleKey: 'sample-smart-wifi-router',
    title: 'Smart Wi-Fi Router',
    provider: 'Nexora Networks',
    category: 'Hardware',
    startingPrice: '$129',
    billingPeriod: '/ mo',
    description:
      'A smart wireless router designed to provide reliable connectivity and configurable network access for home and business environments.',
  },
  {
    sampleKey: 'sample-smart-door-lock',
    title: 'Smart Door Lock',
    provider: 'Guardline',
    category: 'Smart Home',
    startingPrice: '$149',
    billingPeriod: '/ mo',
    description:
      'A connected door lock that supports app-based access management and guest entry controls.',
  },
  {
    sampleKey: 'sample-smart-home-camera-4k',
    title: 'Smart Home Camera 4K',
    provider: 'Guardline',
    category: 'Surveillance',
    startingPrice: '$45',
    billingPeriod: '/ mo',
    description:
      'A smart security camera designed for high-resolution video monitoring and remote viewing.',
  },
  {
    sampleKey: 'sample-enterprise-storage-array',
    title: 'Enterprise Storage Array',
    provider: 'Stratos Systems',
    category: 'Hardware',
    startingPrice: '$350',
    billingPeriod: '/ mo',
    description:
      'A centralized storage solution designed to support business data capacity, availability, and management needs.',
  },
  {
    sampleKey: 'sample-smart-thermostat-pro',
    title: 'Smart Thermostat Pro',
    provider: 'Nexora Networks',
    category: 'Smart Home',
    startingPrice: '$65',
    billingPeriod: '/ mo',
    description:
      'A connected thermostat for monitoring and adjusting indoor temperature settings through a smart interface.',
  },
  {
    sampleKey: 'sample-biometric-access-scanner',
    title: 'Biometric Access Scanner',
    provider: 'Guardline',
    category: 'Security',
    startingPrice: '$210',
    billingPeriod: '/ mo',
    description:
      'An access-control device that uses biometric verification to manage entry to secured areas.',
  },
  {
    sampleKey: 'sample-ai-voice-agent',
    title: 'AI Voice Agent',
    provider: 'IntelliSupport',
    category: 'Service',
    startingPrice: '$179',
    billingPeriod: '/ mo',
    description:
      'An AI-powered voice support service that assists with customer inquiries through automated voice interactions.',
  },
  {
    sampleKey: 'sample-live-chat-widget',
    title: 'Live Chat Widget',
    provider: 'IntelliSupport',
    category: 'Product',
    startingPrice: '$39',
    billingPeriod: '/ mo',
    description:
      'A website chat component that lets visitors communicate with a support team through live messaging.',
  },
  {
    sampleKey: 'sample-customer-feedback-hub',
    title: 'Customer Feedback Hub',
    provider: 'InsightForge',
    category: 'SaaS',
    startingPrice: '$59',
    billingPeriod: '/ mo',
    description:
      'A centralized tool for collecting, organizing, and reviewing customer feedback.',
  },
  {
    sampleKey: 'sample-managed-network-monitoring',
    title: 'Managed Network Monitoring',
    provider: 'Nexora Networks',
    category: 'Service',
    startingPrice: '$119',
    billingPeriod: '/ mo',
    description:
      'A managed service for monitoring network health, identifying connectivity issues, and supporting reliable operations.',
  },
];

export const SAMPLE_KNOWLEDGE_ARTICLES: SampleKnowledgeTemplate[] = [
  {
    sampleKey: 'refund-and-exchange-policy',
    productSampleKey: null,
    title: 'Refund and Exchange Policy',
    topic: 'General Guide',
    content:
      'Customers may request a return or exchange according to the store return policy. Verify the purchase date, item condition, and proof of purchase before processing a request.',
  },
  {
    sampleKey: 'shipping-policy',
    productSampleKey: null,
    title: 'Shipping Policy',
    topic: 'General Guide',
    content:
      'Orders are prepared for dispatch after payment confirmation. Delivery estimates depend on the destination and carrier. Provide customers with available tracking information.',
  },
  {
    sampleKey: 'terms-of-service',
    productSampleKey: null,
    title: 'Terms of Service',
    topic: 'General Guide',
    content:
      'This article contains the general terms and conditions applicable to customers using the store services.',
  },
  {
    sampleKey: 'managing-guest-access-codes',
    productSampleKey: 'sample-smart-door-lock',
    title: 'Managing guest access codes',
    topic: 'Others',
    content:
      'This guide explains the general process of managing guest access codes for the Smart Door Lock.',
  },
  {
    sampleKey: 'lock-does-not-respond-to-keypad',
    productSampleKey: 'sample-smart-door-lock',
    title: 'Lock does not respond to the keypad',
    topic: 'Troubleshooting',
    content:
      'Check the device power source and keypad condition. Follow the recommended troubleshooting procedure before escalating the issue.',
  },
  {
    sampleKey: 'pairing-lock-with-app',
    productSampleKey: 'sample-smart-door-lock',
    title: 'Pairing the lock with the app',
    topic: 'Installation & Setup',
    content:
      'This guide provides an overview of pairing the Smart Door Lock with its companion application.',
  },
  {
    sampleKey: 'setting-up-guest-network',
    productSampleKey: 'sample-smart-wifi-router',
    title: 'Setting up guest network',
    topic: 'Configuration',
    content:
      'This guide explains the general steps involved in configuring a guest network on the Smart Wi-Fi Router.',
  },
  {
    sampleKey: 'changing-wi-fi-password',
    productSampleKey: 'sample-smart-wifi-router',
    title: 'Changing Wi-Fi password',
    topic: 'Security',
    content:
      'This guide explains how customers can update their Wi-Fi network password.',
  },
  {
    sampleKey: 'firmware-update-guide',
    productSampleKey: 'sample-smart-wifi-router',
    title: 'Firmware update guide',
    topic: 'Maintenance',
    content:
      'This guide covers the general firmware update process and recommended maintenance considerations.',
  },
];

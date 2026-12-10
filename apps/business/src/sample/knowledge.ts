export type KnowledgeArticleGroup = 'generic' | 'specific';

export interface KnowledgeArticle {
  id: string;
  title: string;
  group: KnowledgeArticleGroup;
  productName: string;
  topic: string;
  content: string;
}

export const businessKnowledgeProducts = [
  { value: 'Smart Door Lock', label: 'Smart Door Lock' },
  { value: 'Smart Wi-Fi Router', label: 'Smart Wi-Fi Router' },
] as const;

export const businessKnowledgeArticles: KnowledgeArticle[] = [
  {
    id: 'refund-and-exchange-policy',
    title: 'Refund and Exchange Policy',
    group: 'generic',
    productName: 'Generic / Store Policy',
    topic: 'General Guide',
    content:
      'Customers may request a return or exchange according to the store return policy. Verify the purchase date, item condition, and proof of purchase before processing a request.',
  },
  {
    id: 'shipping-policy',
    title: 'Shipping Policy',
    group: 'generic',
    productName: 'Generic / Store Policy',
    topic: 'General Guide',
    content:
      'Orders are prepared for dispatch after payment confirmation. Delivery estimates depend on the destination and carrier. Provide customers with available tracking information.',
  },
  {
    id: 'terms-of-service',
    title: 'Terms of Service',
    group: 'generic',
    productName: 'Generic / Store Policy',
    topic: 'General Guide',
    content:
      'This article contains the general terms and conditions applicable to customers using the store services.',
  },
  {
    id: 'managing-guest-access-codes',
    title: 'Managing guest access codes',
    group: 'specific',
    productName: 'Smart Door Lock',
    topic: 'Others',
    content:
      'This guide explains the general process of managing guest access codes for the Smart Door Lock.',
  },
  {
    id: 'lock-does-not-respond-to-keypad',
    title: 'Lock does not respond to the keypad',
    group: 'specific',
    productName: 'Smart Door Lock',
    topic: 'Troubleshooting',
    content:
      'Check the device power source and keypad condition. Follow the recommended troubleshooting procedure before escalating the issue.',
  },
  {
    id: 'pairing-lock-with-app',
    title: 'Pairing the lock with the app',
    group: 'specific',
    productName: 'Smart Door Lock',
    topic: 'Installation & Setup',
    content:
      'This guide provides an overview of pairing the Smart Door Lock with its companion application.',
  },
  {
    id: 'setting-up-guest-network',
    title: 'Setting up guest network',
    group: 'specific',
    productName: 'Smart Wi-Fi Router',
    topic: 'Configuration',
    content:
      'This guide explains the general steps involved in configuring a guest network on the Smart Wi-Fi Router.',
  },
  {
    id: 'changing-wi-fi-password',
    title: 'Changing Wi-Fi password',
    group: 'specific',
    productName: 'Smart Wi-Fi Router',
    topic: 'Security',
    content:
      'This guide explains how customers can update their Wi-Fi network password.',
  },
  {
    id: 'firmware-update-guide',
    title: 'Firmware update guide',
    group: 'specific',
    productName: 'Smart Wi-Fi Router',
    topic: 'Maintenance',
    content:
      'This guide covers the general firmware update process and recommended maintenance considerations.',
  },
];

export function getBusinessKnowledgeArticle(articleId: string) {
  return businessKnowledgeArticles.find((article) => article.id === articleId);
}

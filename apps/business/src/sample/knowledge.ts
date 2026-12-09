export type KnowledgeArticleGroup = 'generic' | 'specific';

export interface KnowledgeArticle {
  id: string;
  title: string;
  group: KnowledgeArticleGroup;
  productName: string;
  topic: string;
}

export const businessKnowledgeArticles: KnowledgeArticle[] = [
  {
    id: 'refund-and-exchange-policy',
    title: 'Refund and Exchange Policy',
    group: 'generic',
    productName: 'Generic / Store Policy',
    topic: 'General Guide',
  },
  {
    id: 'shipping-policy',
    title: 'Shipping Policy',
    group: 'generic',
    productName: 'Generic / Store Policy',
    topic: 'General Guide',
  },
  {
    id: 'terms-of-service',
    title: 'Terms of Service',
    group: 'generic',
    productName: 'Generic / Store Policy',
    topic: 'General Guide',
  },
  {
    id: 'managing-guest-access-codes',
    title: 'Managing guest access codes',
    group: 'specific',
    productName: 'Smart Door Lock',
    topic: 'Others',
  },
  {
    id: 'lock-does-not-respond-to-keypad',
    title: 'Lock does not respond to the keypad',
    group: 'specific',
    productName: 'Smart Door Lock',
    topic: 'Troubleshooting',
  },
  {
    id: 'pairing-lock-with-app',
    title: 'Pairing the lock with the app',
    group: 'specific',
    productName: 'Smart Door Lock',
    topic: 'Installation & Setup',
  },
  {
    id: 'setting-up-guest-network',
    title: 'Setting up guest network',
    group: 'specific',
    productName: 'Smart Wi-Fi Router',
    topic: 'Configuration',
  },
  {
    id: 'changing-wi-fi-password',
    title: 'Changing Wi-Fi password',
    group: 'specific',
    productName: 'Smart Wi-Fi Router',
    topic: 'Security',
  },
  {
    id: 'firmware-update-guide',
    title: 'Firmware update guide',
    group: 'specific',
    productName: 'Smart Wi-Fi Router',
    topic: 'Maintenance',
  },
];

export interface ProFeatureHeadingSample {
  badge: string;
  title: string;
  description: string;
}

export interface ProFeatureHighlightSample {
  title: string;
  description: string;
  features: string[];
}

export interface ProFeatureWaitlistSample {
  title: string;
  description: string;
  joinLabel: string;
  note: string;
}

export interface ProFeaturePreviewSample {
  pageHeading: ProFeatureHeadingSample;
  sectionHeading: ProFeatureHeadingSample;
  storefronts: ProFeatureHighlightSample;
  billing: ProFeatureHighlightSample;
  waitlist: ProFeatureWaitlistSample;
}

export const proFeaturePreview: ProFeaturePreviewSample = {
  pageHeading: {
    badge: 'Upcoming Pro feature • Powered by advanced AI',
    title: 'Linked Store & Bills',
    description:
      'Connect your storefront, automate invoices, and access deep AI-powered customer insights.',
  },
  sectionHeading: {
    badge: 'Coming to IntelliSupport Pro',
    title: 'Available Soon on IntelliSupport Pro',
    description:
      'Unlocking smarter AI workflows, automated storefront syncing, and unified billing.',
  },
  storefronts: {
    title: 'Connected Storefronts (Pro Only)',
    description:
      'Sync Shopify, WooCommerce, or custom storefronts. AI instantly cross-references live orders, product catalogs, and customer purchase histories directly inside support conversations.',
    features: [
      'Smart Order Matching',
      'Real-Time Stock Tracking',
      'Automated AI Ticket Categorization',
    ],
  },
  billing: {
    title: 'Flexible & Affordable Billing (Pro Only)',
    description:
      'Choose a monthly subscription plan or opt for flexible pay-as-you-go credit usage. Credits never expire, ensuring the balance is always available when needed. Access invoices and payment history anytime for complete transparency.',
    features: [
      'Monthly or Pay Per Use',
      'Credits Never Expire',
      'Invoice History',
    ],
  },
  waitlist: {
    title: 'Get Smarter AI & Store Sync on the Pro Version',
    description:
      'Join the waitlist to be among the first to access Linked Store, Automated Bills, and Smarter AI capabilities.',
    joinLabel: 'Upgrade to Pro / Join Waitlist',
    note: 'Early access launching soon for Pro workspaces. Smarter AI assistance included.',
  },
};

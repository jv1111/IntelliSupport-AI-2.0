export type StoreCategory = 'Grocery' | 'Electronics' | 'Cafe' | 'Books';

export interface FeaturedStore {
  id: string;
  name: string;
  category: StoreCategory;
  description: string;
}

export const visitStatus = {
  statusLabel: 'Active',
};

export const fallbackStoreDescription =
  'Express check-in and storefront directions are ready for this store.';

export const popularStores = [
  'Whole Foods Market',
  'Apple Fifth Avenue',
  'Blue Bottle Coffee',
  'Target Flagship',
];

export const featuredStores: FeaturedStore[] = [
  {
    id: 'whole-foods-market',
    name: 'Whole Foods Market',
    category: 'Grocery',
    description:
      'Organic produce, artisan bakery, and hot bar open daily until 10:00 PM.',
  },
  {
    id: 'apple-downtown',
    name: 'Apple Downtown',
    category: 'Electronics',
    description:
      'Hands-on device demos, express pickup counter, and Genius Bar support.',
  },
  {
    id: 'blue-bottle-coffee',
    name: 'Blue Bottle Coffee',
    category: 'Cafe',
    description:
      'Single-origin pour-overs, espresso bar, and freshly baked morning pastries.',
  },
  {
    id: 'kinokuniya-books',
    name: 'Kinokuniya Books',
    category: 'Books',
    description:
      'Curated literature, Japanese stationery, art monographs, and design gifts.',
  },
];

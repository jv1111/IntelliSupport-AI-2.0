import type { SelectOption } from '@intellisupport/ui';
import type { StoreProductSample } from '@/sample/products';

export type PriceSort = 'default' | 'low-high' | 'high-low';

export interface ProductFilters {
  query: string;
  sort: PriceSort;
  minPrice: string;
  maxPrice: string;
}

export const priceSortOptions: readonly SelectOption<PriceSort>[] = [
  { value: 'default', label: 'Sort by price' },
  { value: 'low-high', label: 'Price: Low to High' },
  { value: 'high-low', label: 'Price: High to Low' },
];

function parsePrice(price: string) {
  return Number(price.replace(/[^0-9.]/g, ''));
}

export function filterProducts<T extends StoreProductSample>(
  products: T[],
  { query, sort, minPrice, maxPrice }: ProductFilters,
): T[] {
  const normalizedQuery = query.trim().toLowerCase();
  const min = minPrice.trim() === '' ? 0 : Number(minPrice);
  const max = maxPrice.trim() === '' ? Infinity : Number(maxPrice);

  const matches = products.filter((product) => {
    const amount = parsePrice(product.startingPrice);
    const matchesQuery =
      normalizedQuery === '' ||
      [product.title, product.provider, product.description].some((value) =>
        value.toLowerCase().includes(normalizedQuery),
      );

    return matchesQuery && amount >= min && amount <= max;
  });

  if (sort === 'low-high') {
    return matches.sort(
      (a, b) => parsePrice(a.startingPrice) - parsePrice(b.startingPrice),
    );
  }

  if (sort === 'high-low') {
    return matches.sort(
      (a, b) => parsePrice(b.startingPrice) - parsePrice(a.startingPrice),
    );
  }

  return matches;
}

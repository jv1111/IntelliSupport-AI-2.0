import type { SelectOption } from '@intellisupport/ui';
import type { StoreProduct } from '@/services/store/types';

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

export function filterProducts(
  products: StoreProduct[],
  { query, sort, minPrice, maxPrice }: ProductFilters,
): StoreProduct[] {
  const normalizedQuery = query.trim().toLowerCase();
  const normalizedMin = minPrice.trim();
  const normalizedMax = maxPrice.trim();
  const min = normalizedMin === '' ? 0 : Number(normalizedMin);
  const max = normalizedMax === '' ? Infinity : Number(normalizedMax);
  const hasPriceFilter = normalizedMin !== '' || normalizedMax !== '';

  const matches = products.filter((product) => {
    const matchesQuery =
      normalizedQuery === '' ||
      [product.name, product.organization ?? '', product.description].some(
        (value) => value.toLowerCase().includes(normalizedQuery),
      );

    const matchesPrice =
      product.price === null
        ? !hasPriceFilter
        : product.price >= min && product.price <= max;

    return matchesQuery && matchesPrice;
  });

  if (sort === 'low-high' || sort === 'high-low') {
    return matches.sort((a, b) => {
      if (a.price === null) return b.price === null ? 0 : 1;
      if (b.price === null) return -1;

      return sort === 'low-high' ? a.price - b.price : b.price - a.price;
    });
  }

  return matches;
}

export function normalizeSearchQuery(query: string): string {
  return query.trim();
}

export function matchesSearchQuery(
  query: string,
  values: readonly (string | null | undefined)[],
): boolean {
  const normalizedQuery = normalizeSearchQuery(query).toLocaleLowerCase();

  if (!normalizedQuery) {
    return true;
  }

  return values.join(' ').toLocaleLowerCase().includes(normalizedQuery);
}

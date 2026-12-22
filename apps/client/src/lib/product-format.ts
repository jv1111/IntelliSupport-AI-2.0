const phpFormatter = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
});

export function formatProductPrice(price: number | null): string {
  return price === null ? 'Not set' : phpFormatter.format(price);
}

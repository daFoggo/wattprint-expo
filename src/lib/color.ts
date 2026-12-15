const WHITESPACE = /\s+/;
const NUMBER = /^\d+(\.\d+)?$/;

// Theme variables hold space-separated triples ("255 255 255"); navigation & charts need a CSS color.
export function toCssColor(value: string): string {
  const parts = value.trim().split(WHITESPACE);
  const isTriple = parts.length === 3 && parts.every((p) => NUMBER.test(p));
  return isTriple ? `rgb(${parts.join(', ')})` : value;
}

export const asTokenString = (value: string | number | undefined): string | undefined =>
  typeof value === 'string' ? value : undefined;

export const asCssColor = (token: string | number | undefined): string | undefined =>
  typeof token === 'string' ? toCssColor(token) : undefined;

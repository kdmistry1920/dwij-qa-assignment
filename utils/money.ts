/**
 * Reads a price such as "$29.99" or "Item total: $39.98" and returns whole cents (2999, 3998).
 * Money is kept in integer cents so adding prices never gives float errors like 0.1 + 0.2.
 */
export function toCents(text: string): number {
  const match = text.match(/\$(\d+)\.(\d{2})/);
  if (!match) {
    throw new Error(`Could not read a price from "${text}"`);
  }
  const dollars = Number(match[1]);
  const cents = Number(match[2]);
  return dollars * 100 + cents;
}

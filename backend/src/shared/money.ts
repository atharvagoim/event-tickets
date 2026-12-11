/**
 * Money is handled as decimal strings at the boundaries (matching PostgreSQL numeric)
 * and as integer minor units (BigInt) for arithmetic. No floating point is involved.
 */
const MONEY_PATTERN = /^(\d+)(?:\.(\d{1,2}))?$/;

export function toMinorUnits(amount: string): bigint {
  const match = MONEY_PATTERN.exec(amount);
  if (!match) throw new RangeError(`Invalid money amount: ${amount}`);
  const [, whole = '0', fraction = ''] = match;
  return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'));
}

export function fromMinorUnits(minor: bigint): string {
  return `${minor / 100n}.${(minor % 100n).toString().padStart(2, '0')}`;
}

export function multiplyMoney(unitPrice: string, quantity: number): string {
  return fromMinorUnits(toMinorUnits(unitPrice) * BigInt(quantity));
}

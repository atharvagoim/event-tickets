const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

/** Intl accepts decimal strings exactly, so amounts never pass through a float. */
export function formatMoney(amount: string): string {
  return /^0+(\.0+)?$/.test(amount) ? 'Free' : rupees.format(amount as unknown as number);
}

/** Live preview only; the server computes the amount that is charged and stored. */
export function multiplyMoney(unitPrice: string, quantity: number): string {
  const [whole = '0', fraction = ''] = unitPrice.split('.');
  const total = (BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'))) * BigInt(quantity);
  return `${total / 100n}.${(total % 100n).toString().padStart(2, '0')}`;
}

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(iso),
  );

export const dayAndMonth = (iso: string) => {
  const date = new Date(iso);
  return {
    day: new Intl.DateTimeFormat('en-IN', { day: '2-digit' }).format(date),
    month: new Intl.DateTimeFormat('en-IN', { month: 'short' }).format(date),
  };
};

export const hasStarted = (iso: string) => new Date(iso).getTime() <= Date.now();

export const capitalise = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/** Value for <input type="datetime-local">, in the viewer's time zone. */
export function toLocalInput(iso: string): string {
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export const weekday = (iso: string) =>
  new Intl.DateTimeFormat('en-IN', { weekday: 'short' }).format(new Date(iso));

/** Events are stored as "venue, city"; the city is whatever follows the last comma. */
export const cityOf = (venue: string): string => {
  const parts = venue
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  return parts.at(-1) ?? venue.trim();
};

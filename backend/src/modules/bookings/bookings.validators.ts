import { z } from 'zod';

export const MAX_TICKETS_PER_BOOKING = 10;

export const bookSchema = z.object({
  // No coercion: "2", 2.5, 0 and -1 are all rejected.
  tickets: z
    .number({ error: 'Tickets must be a number' })
    .int('Tickets must be a whole number')
    .min(1, 'Book at least 1 ticket')
    .max(MAX_TICKETS_PER_BOOKING, `Book at most ${MAX_TICKETS_PER_BOOKING} tickets`),
});

export const idempotencyKeySchema = z
  .string()
  .regex(/^[A-Za-z0-9_-]{8,100}$/, 'Idempotency-Key must be 8-100 letters, digits, - or _');

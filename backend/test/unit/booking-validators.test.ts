import { describe, expect, it } from 'vitest';
import { bookSchema } from '../../src/modules/bookings/bookings.validators.js';

describe('booking limit', () => {
  it('accepts 10 tickets', () => {
    expect(bookSchema.safeParse({ tickets: 10 }).success).toBe(true);
  });

  it('rejects 11 tickets', () => {
    expect(bookSchema.safeParse({ tickets: 11 }).success).toBe(false);
  });
});

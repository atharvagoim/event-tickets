import { describe, expect, it } from 'vitest';
import { hasStarted, isCancellable } from '../../src/modules/bookings/booking.rules.js';

const now = new Date('2030-01-01T12:00:00Z');
const later = new Date('2030-01-01T12:00:01Z');

describe('booking rules', () => {
  it('treats an event as started from its exact start time', () => {
    expect(hasStarted(now, now)).toBe(true);
    expect(hasStarted(later, now)).toBe(false);
  });

  it('allows cancelling only confirmed bookings before the start', () => {
    expect(isCancellable('confirmed', later, now)).toBe(true);
    expect(isCancellable('cancelled', later, now)).toBe(false);
    expect(isCancellable('confirmed', now, now)).toBe(false);
  });
});

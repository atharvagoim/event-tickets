import { describe, expect, it } from 'vitest';
import { MAX_TICKETS_PER_BOOKING } from '../../src/modules/bookings/bookings.validators.js';
import { BOOKING_POLICIES, policiesAsText } from '../../src/modules/ai/policies.js';

const policy = (id: string) => BOOKING_POLICIES.find((p) => p.id === id)?.text ?? '';

describe('booking policies', () => {
  it('gives every policy a unique id, a title and text', () => {
    const ids = BOOKING_POLICIES.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of BOOKING_POLICIES) {
      expect(p.title.trim()).not.toBe('');
      expect(p.text.trim()).not.toBe('');
    }
  });

  it('states the ticket limit from the validator, not a copy of it', () => {
    expect(policy('ticket-limit')).toContain(`${MAX_TICKETS_PER_BOOKING} tickets`);
  });

  it.each([
    ['cancellation', /before the event starts/i],
    ['cancellation', /seats .*(return|released|back)/i],
    ['price', /price .*(book|time)/i],
    ['availability', /sold out|available seats/i],
    ['past-events', /already started|past/i],
    ['payments', /no payment|not process payments|does not take payment/i],
    ['accounts', /sign in|account/i],
  ])('covers %s (%s)', (id, pattern) => {
    expect(policy(id)).toMatch(pattern);
  });

  it('does not promise refunds the app cannot make', () => {
    expect(policiesAsText().toLowerCase()).not.toMatch(/refund(ed)? (within|in full|will)/);
  });

  it('renders every policy into one block for use in a prompt', () => {
    const text = policiesAsText();
    for (const p of BOOKING_POLICIES) expect(text).toContain(p.title);
  });
});

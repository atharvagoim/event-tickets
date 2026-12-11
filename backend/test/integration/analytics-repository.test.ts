import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDatabase } from '../../src/db/client.js';
import { runAnalytics } from '../../src/modules/ai/analytics.repository.js';
import { appUrl } from '../support/database.js';
import { createHarness } from '../support/harness.js';

const h = createHarness();
const { db, pool } = createDatabase(appUrl());
afterAll(() => Promise.all([h.close(), pool.end()]));

let customerEmail = '';
let betaBookingId = '';

/**
 * Alpha (concert, 100, 10 seats): 2 + 1 tickets booked, the 1-ticket booking cancelled.
 * Beta (comedy, 200, 4 seats): 3 tickets booked.  Gamma (concert, 50, 2 seats): untouched.
 */
beforeAll(async () => {
  await h.truncate();
  const alpha = await h.createEvent({
    name: 'Alpha',
    category: 'concert',
    ticketPrice: '100.00',
    totalSeats: 10,
  });
  const beta = await h.createEvent({
    name: 'Beta',
    category: 'comedy',
    ticketPrice: '200.00',
    totalSeats: 4,
  });
  await h.createEvent({ name: 'Gamma', category: 'concert', ticketPrice: '50.00', totalSeats: 2 });
  const one = await h.createUser();
  const two = await h.createUser();
  customerEmail = one.email;
  const book = (user: typeof one, id: string, tickets: number) =>
    h.api().post(`/api/events/${id}/book`).set(user.auth).send({ tickets });
  await book(one, alpha.id, 2);
  betaBookingId = (await book(two, beta.id, 3)).body.data.id;
  const last = await book(one, alpha.id, 1);
  await h.api().post(`/api/bookings/${last.body.data.id}/cancel`).set(one.auth);
});

const run = (query: Parameters<typeof runAnalytics>[1]) => runAnalytics(db, query, new Date());

describe('runAnalytics', () => {
  it('totals revenue from confirmed bookings only', async () => {
    const { rows } = await run({ intent: 'revenue_total' });
    expect(rows).toEqual([{ revenue: '800.00', bookings: 2, tickets: 5 }]);
  });

  it('summarises bookings by status', async () => {
    const { rows } = await run({ intent: 'bookings_summary' });
    expect(rows).toEqual(
      expect.arrayContaining([
        { status: 'confirmed', bookings: 2, tickets: 5, revenue: '800.00' },
        { status: 'cancelled', bookings: 1, tickets: 1, revenue: '100.00' },
      ]),
    );
    expect(rows).toHaveLength(2);
  });

  it('ranks events by confirmed revenue and honours the limit', async () => {
    const all = await run({ intent: 'top_events_by_revenue', limit: 5 });
    expect(all.rows.map((r) => [r.name, r.revenue, r.tickets])).toEqual([
      ['Beta', '600.00', 3],
      ['Alpha', '200.00', 2],
    ]);
    const top = await run({ intent: 'top_events_by_revenue', limit: 1 });
    expect(top.rows.map((r) => r.name)).toEqual(['Beta']);
  });

  it('shows how full upcoming events are, fullest first', async () => {
    const { rows } = await run({ intent: 'occupancy_by_event', limit: 10 });
    expect(rows.map((r) => [r.name, r.totalSeats, r.sold, r.occupancyPercent])).toEqual([
      ['Beta', 4, 3, 75],
      ['Alpha', 10, 2, 20],
      ['Gamma', 2, 0, 0],
    ]);
  });

  it('counts cancellations and the cancellation rate', async () => {
    const { rows } = await run({ intent: 'cancellations' });
    expect(rows).toEqual([{ cancelled: 1, total: 3, ratePercent: 33.3 }]);
  });

  it('groups revenue and bookings by category', async () => {
    const { rows } = await run({ intent: 'revenue_by_category' });
    expect(rows).toEqual([
      { category: 'comedy', bookings: 1, revenue: '600.00' },
      { category: 'concert', bookings: 1, revenue: '200.00' },
    ]);
  });

  it('describes each report with a title and labelled columns', async () => {
    const result = await run({ intent: 'revenue_total' });
    expect(result.title).toMatch(/revenue/i);
    expect(result.columns.map((c) => c.key)).toEqual(['revenue', 'bookings', 'tickets']);
    for (const column of result.columns) expect(column.label.trim()).not.toBe('');
  });

  it('filters by booking date, inclusive of both days', async () => {
    await h.owner.query("UPDATE bookings SET booked_at = '2027-01-10T23:59:00Z' WHERE id = $1", [
      betaBookingId,
    ]);
    const inRange = await run({ intent: 'revenue_total', from: '2027-01-10', to: '2027-01-10' });
    expect(inRange.rows).toEqual([{ revenue: '600.00', bookings: 1, tickets: 3 }]);
    const before = await run({ intent: 'revenue_total', to: '2027-01-09' });
    expect(before.rows[0]!.revenue).toBe('200.00');
    const after = await run({ intent: 'revenue_total', from: '2027-01-11' });
    expect(after.rows).toEqual([{ revenue: '0.00', bookings: 0, tickets: 0 }]);
  });

  it('returns no rows for a ranking with nothing in range', async () => {
    const { rows } = await run({ intent: 'top_events_by_revenue', from: '2030-01-01', limit: 5 });
    expect(rows).toEqual([]);
  });

  it('never exposes customer details', async () => {
    for (const intent of [
      'revenue_total',
      'bookings_summary',
      'cancellations',
      'revenue_by_category',
    ] as const) {
      expect(JSON.stringify(await run({ intent }))).not.toContain(customerEmail);
    }
    const top = JSON.stringify(await run({ intent: 'top_events_by_revenue', limit: 10 }));
    expect(top).not.toContain(customerEmail);
    expect(top).not.toMatch(/email|customer/i);
  });
});

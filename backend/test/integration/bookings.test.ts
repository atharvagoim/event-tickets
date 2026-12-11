import { randomUUID } from 'node:crypto';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createHarness } from '../support/harness.js';

const h = createHarness();
beforeEach(() => h.truncate());
afterAll(() => h.close());

type User = Awaited<ReturnType<typeof h.createUser>>;
const book = (user: User, eventId: string, body: object = { tickets: 2 }, key?: string) => {
  const req = h.api().post(`/api/events/${eventId}/book`).set(user.auth);
  if (key) req.set('Idempotency-Key', key);
  return req.send(body);
};

describe('booking tickets', () => {
  it('records the booking and reduces the seats', async () => {
    const event = await h.createEvent({ ticketPrice: '19.99' });
    const user = await h.createUser();
    const res = await book(user, event.id, { tickets: 3 });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      tickets: 3,
      unitPrice: '19.99',
      totalPrice: '59.97',
      status: 'confirmed',
      cancellable: true,
      cancelledAt: null,
    });
    expect(Date.parse(res.body.data.bookedAt)).not.toBeNaN();
    expect(await h.seatsLeft(event.id)).toBe(7);
  });

  it.each([
    {},
    { tickets: 0 },
    { tickets: -2 },
    { tickets: 1.5 },
    { tickets: '2' },
    { tickets: null },
  ])('rejects %j without changing seats', async (body) => {
    const event = await h.createEvent();
    const res = await book(await h.createUser(), event.id, body);
    expect(res.status).toBe(400);
    expect(await h.seatsLeft(event.id)).toBe(10);
    expect(await h.bookingCount(event.id)).toBe(0);
  });

  it('rejects more tickets than remain', async () => {
    const event = await h.createEvent({ totalSeats: 2 });
    const res = await book(await h.createUser(), event.id, { tickets: 3 });
    expect(res.body.error).toMatchObject({
      code: 'INSUFFICIENT_SEATS',
      details: { availableSeats: 2 },
    });
    expect(await h.seatsLeft(event.id)).toBe(2);
  });

  it('rejects a sold-out event', async () => {
    const event = await h.createEvent({ totalSeats: 1 });
    await book(await h.createUser(), event.id, { tickets: 1 });
    const res = await book(await h.createUser(), event.id, { tickets: 1 });
    expect(res.body.error.code).toBe('SOLD_OUT');
  });

  it('rejects an event that has started', async () => {
    const event = await h.createEvent();
    await h.startEvent(event.id);
    const res = await book(await h.createUser(), event.id);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_STARTED');
    expect(await h.seatsLeft(event.id)).toBe(10);
  });

  it('answers 404 for an unknown event', async () => {
    expect((await book(await h.createUser(), randomUUID())).status).toBe(404);
  });

  it('keeps the price paid after the event price changes', async () => {
    const event = await h.createEvent({ ticketPrice: 100 });
    const [user, admin] = [await h.createUser(), await h.createUser('admin')];
    await book(user, event.id);
    await h.api().put(`/api/events/${event.id}`).set(admin.auth).send({ ticketPrice: 900 });

    const mine = await h.api().get('/api/bookings/me').set(user.auth);
    expect(mine.body.data[0]).toMatchObject({ unitPrice: '100.00', totalPrice: '200.00' });
  });

  it('books for the token owner, whatever the body claims', async () => {
    const event = await h.createEvent();
    const [user, other] = [await h.createUser(), await h.createUser()];
    await book(user, event.id, { tickets: 1, userId: other.id });
    expect((await h.api().get('/api/bookings/me').set(other.auth)).body.data).toEqual([]);
  });
});

describe('concurrency', () => {
  it('never oversells under simultaneous requests', async () => {
    const event = await h.createEvent({ totalSeats: 5 });
    const users = await Promise.all(Array.from({ length: 20 }, () => h.createUser()));
    const results = await Promise.all(users.map((u) => book(u, event.id, { tickets: 1 })));

    expect(results.filter((r) => r.status === 201)).toHaveLength(5);
    expect(results.filter((r) => r.status === 409)).toHaveLength(15);
    expect(await h.seatsLeft(event.id)).toBe(0);
    expect(await h.bookingCount(event.id)).toBe(5);
  });
});

describe('idempotency', () => {
  it('returns the original booking for a retried request', async () => {
    const event = await h.createEvent();
    const user = await h.createUser();
    const key = randomUUID();
    const first = await book(user, event.id, { tickets: 2 }, key);
    const retry = await book(user, event.id, { tickets: 2 }, key);

    expect(retry.status).toBe(200);
    expect(retry.headers['idempotent-replayed']).toBe('true');
    expect(retry.body.data.id).toBe(first.body.data.id);
    expect(await h.seatsLeft(event.id)).toBe(8);
  });

  it('creates one booking for simultaneous duplicates taking the last seats', async () => {
    const event = await h.createEvent({ totalSeats: 2 });
    const user = await h.createUser();
    const key = randomUUID();
    const results = await Promise.all(
      Array.from({ length: 6 }, () => book(user, event.id, { tickets: 2 }, key)),
    );

    expect(results.map((r) => r.status).sort()).toEqual([200, 200, 200, 200, 200, 201]);
    expect(await h.bookingCount(event.id)).toBe(1);
    expect(await h.seatsLeft(event.id)).toBe(0);
  });

  it('refuses a key reused for a different request', async () => {
    const [a, b] = [await h.createEvent(), await h.createEvent()];
    const user = await h.createUser();
    const key = randomUUID();
    await book(user, a.id, { tickets: 1 }, key);

    for (const res of [
      await book(user, a.id, { tickets: 2 }, key),
      await book(user, b.id, { tickets: 1 }, key),
    ]) {
      expect(res.body.error.code).toBe('IDEMPOTENCY_KEY_REUSED');
    }
    expect(await h.seatsLeft(b.id)).toBe(10);
  });

  it('scopes keys to the user', async () => {
    const event = await h.createEvent();
    const key = randomUUID();
    await book(await h.createUser(), event.id, { tickets: 1 }, key);
    expect((await book(await h.createUser(), event.id, { tickets: 1 }, key)).status).toBe(201);
  });

  it('rejects a malformed key', async () => {
    const event = await h.createEvent();
    expect((await book(await h.createUser(), event.id, { tickets: 1 }, 'x')).status).toBe(400);
  });
});

describe('cancellation', () => {
  const cancel = (user: User, bookingId: string) =>
    h.api().post(`/api/bookings/${bookingId}/cancel`).set(user.auth);

  it('lets the freed seats be booked again by someone else', async () => {
    const event = await h.createEvent({ totalSeats: 4 });
    const first = await h.createUser();
    const second = await h.createUser();
    const { body } = await book(first, event.id, { tickets: 4 });
    expect((await book(second, event.id, { tickets: 1 })).status).toBe(409);

    expect((await cancel(first, body.data.id)).status).toBe(200);

    const rebook = await book(second, event.id, { tickets: 4 });
    expect(rebook.status).toBe(201);
    expect(rebook.body.data.tickets).toBe(4);
  });

  async function booked() {
    const event = await h.createEvent();
    const user = await h.createUser();
    const res = await book(user, event.id, { tickets: 4 });
    return { event, user, bookingId: res.body.data.id as string };
  }

  it('marks the booking cancelled and returns the seats', async () => {
    const { event, user, bookingId } = await booked();
    const res = await cancel(user, bookingId);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ status: 'cancelled', cancellable: false });
    expect(res.body.data.cancelledAt).toEqual(expect.any(String));
    expect(await h.seatsLeft(event.id)).toBe(10);
  });

  it('only lets the owner cancel, even against an admin', async () => {
    const { event, bookingId } = await booked();
    for (const intruder of [await h.createUser(), await h.createUser('admin')]) {
      expect((await cancel(intruder, bookingId)).status).toBe(403);
    }
    expect(await h.seatsLeft(event.id)).toBe(6);
  });

  it('refuses after the event starts', async () => {
    const { event, user, bookingId } = await booked();
    await h.startEvent(event.id);
    const res = await cancel(user, bookingId);
    expect(res.body.error.code).toBe('EVENT_STARTED');
    expect(await h.seatsLeft(event.id)).toBe(6);
    const mine = await h.api().get('/api/bookings/me').set(user.auth);
    expect(mine.body.data[0].cancellable).toBe(false);
  });

  it('restores seats exactly once under simultaneous cancellations', async () => {
    const { event, user, bookingId } = await booked();
    const results = await Promise.all(Array.from({ length: 5 }, () => cancel(user, bookingId)));
    expect(results.map((r) => r.status).sort()).toEqual([200, 409, 409, 409, 409]);
    expect(await h.seatsLeft(event.id)).toBe(10);
    expect((await cancel(user, bookingId)).body.error.code).toBe('ALREADY_CANCELLED');
  });

  it('answers 404 for an unknown booking', async () => {
    expect((await cancel(await h.createUser(), randomUUID())).status).toBe(404);
  });
});

describe('admin booking overview', () => {
  it('lists bookings with the customer, for admins only', async () => {
    const event = await h.createEvent();
    const [user, admin] = [await h.createUser(), await h.createUser('admin')];
    await book(user, event.id);
    const res = await h.api().get('/api/admin/bookings').set(admin.auth);
    expect(res.body.data[0].customer.email).toBe(user.email);
    expect((await h.api().get('/api/admin/bookings').set(user.auth)).status).toBe(403);
  });
});

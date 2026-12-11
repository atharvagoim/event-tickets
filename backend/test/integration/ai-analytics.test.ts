import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CompletionRequest, LlmProvider } from '../../src/modules/ai/llm.provider.js';
import { createHarness } from '../support/harness.js';

const path = '/api/admin/ai/analytics';
const complete = vi.fn<(request: CompletionRequest) => Promise<string>>();
const llm: LlmProvider = { complete };
const h = createHarness({ llm });
const unconfigured = createHarness();
const limited = createHarness({ llm, rateLimits: { general: 100_000, auth: 100_000, ai: 2 } });

type User = Awaited<ReturnType<typeof h.createUser>>;
const reply = (body: object | string) =>
  complete.mockResolvedValue(typeof body === 'string' ? body : JSON.stringify(body));
const ask = (user: User, body: object = { question: 'which event earned the most?' }) =>
  h.api().post(path).set(user.auth).send(body);

beforeEach(async () => {
  complete.mockReset();
  reply({ intent: 'top_events_by_revenue', limit: 1 });
  await h.truncate();
});
afterAll(() => Promise.all([h.close(), unconfigured.close(), limited.close()]));

async function sampleBookings() {
  const cheap = await h.createEvent({ name: 'Cheap Night', ticketPrice: '100.00' });
  const grand = await h.createEvent({ name: 'Grand Gala', ticketPrice: '900.00' });
  const customer = await h.createUser();
  const book = (id: string, tickets: number) =>
    h.api().post(`/api/events/${id}/book`).set(customer.auth).send({ tickets });
  await book(cheap.id, 2);
  await book(grand.id, 3);
  return customer;
}

describe('POST /api/admin/ai/analytics', () => {
  it('answers with real figures for the report the AI picked', async () => {
    await sampleBookings();
    const admin = await h.createUser('admin');
    const res = await ask(admin);
    expect(res.status).toBe(200);
    expect(res.body.data.title).toMatch(/top events/i);
    expect(res.body.data.rows).toEqual([
      expect.objectContaining({ name: 'Grand Gala', revenue: '2700.00', tickets: 3 }),
    ]);
    expect(res.body.data.columns.length).toBeGreaterThan(0);
  });

  it('echoes which report and dates were used so the admin can check', async () => {
    reply({ intent: 'revenue_total', from: '2020-01-01', to: '2020-01-31' });
    const admin = await h.createUser('admin');
    const res = await ask(admin);
    expect(res.body.data.query).toEqual({
      intent: 'revenue_total',
      from: '2020-01-01',
      to: '2020-01-31',
    });
    expect(res.body.data.rows).toEqual([{ revenue: '0.00', bookings: 0, tickets: 0 }]);
  });

  it('never sends business data or customer details to the AI', async () => {
    const customer = await sampleBookings();
    await ask(await h.createUser('admin'));
    const sent = JSON.stringify(complete.mock.calls[0]![0].messages);
    for (const secret of ['Grand Gala', 'Cheap Night', '2700', customer.email, customer.id]) {
      expect(sent).not.toContain(secret);
    }
  });

  it('only ever runs a predefined report, whatever the AI says', async () => {
    reply({ intent: 'top_events_by_revenue; DROP TABLE bookings', limit: 1 });
    const res = await ask(await h.createUser('admin'));
    expect(res.status).toBe(422);
    expect((await h.owner.query("SELECT to_regclass('bookings') AS t")).rows[0].t).toBe('bookings');
  });

  it('answers 422 with guidance when the question is not supported', async () => {
    reply({ intent: 'unsupported' });
    const res = await ask(await h.createUser('admin'), { question: 'what is the weather?' });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('ANALYTICS_UNSUPPORTED');
    expect(res.body.error.message).toMatch(/revenue/i);
  });

  it('requires a signed-in user', async () => {
    const res = await h.api().post(path).send({ question: 'revenue?' });
    expect(res.status).toBe(401);
    expect(complete).not.toHaveBeenCalled();
  });

  it('forbids customers and never calls the AI for them', async () => {
    const res = await ask(await h.createUser());
    expect(res.status).toBe(403);
    expect(complete).not.toHaveBeenCalled();
  });

  it.each([
    ['a missing question', {}],
    ['an empty question', { question: '  ' }],
    ['a one-letter question', { question: 'a' }],
    ['a question over 300 characters', { question: 'x'.repeat(301) }],
    ['a non-string question', { question: { $ne: '' } }],
  ])('rejects %s without calling the AI', async (_label, body) => {
    const res = await ask(await h.createUser('admin'), body);
    expect(res.status).toBe(400);
    expect(complete).not.toHaveBeenCalled();
  });

  it('answers 503 AI_NOT_CONFIGURED when no AI key is set up', async () => {
    const admin = await unconfigured.createUser('admin');
    const res = await unconfigured.api().post(path).set(admin.auth).send({ question: 'revenue?' });
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('AI_NOT_CONFIGURED');
  });

  it('answers 502 when the model returns unusable output', async () => {
    reply('not json');
    const res = await ask(await h.createUser('admin'));
    expect(res.status).toBe(502);
    expect(res.body.error.code).toBe('AI_PROVIDER_ERROR');
  });

  it('rate limits AI calls', async () => {
    const admin = await limited.createUser('admin');
    const call = () => limited.api().post(path).set(admin.auth).send({ question: 'revenue?' });
    expect((await call()).status).toBe(200);
    expect((await call()).status).toBe(200);
    expect((await call()).status).toBe(429);
  });
});

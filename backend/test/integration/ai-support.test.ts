import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CompletionRequest, LlmProvider } from '../../src/modules/ai/llm.provider.js';
import { createHarness } from '../support/harness.js';

const path = '/api/support/ask';
const complete = vi.fn<(request: CompletionRequest) => Promise<string>>();
const llm: LlmProvider = { complete };
const h = createHarness({ llm });
const unconfigured = createHarness();
const limited = createHarness({ llm, rateLimits: { general: 100_000, auth: 100_000, ai: 2 } });

type User = Awaited<ReturnType<typeof h.createUser>>;
const ask = (user: User, body: object = { question: 'Can I cancel my booking?' }) =>
  h.api().post(path).set(user.auth).send(body);
const book = (user: User, eventId: string, tickets = 2) =>
  h.api().post(`/api/events/${eventId}/book`).set(user.auth).send({ tickets });
const sent = () => JSON.stringify(complete.mock.calls[0]![0].messages);

beforeEach(async () => {
  complete.mockReset().mockResolvedValue(JSON.stringify({ answer: 'You can cancel it.' }));
  await h.truncate();
});
afterAll(() => Promise.all([h.close(), unconfigured.close(), limited.close()]));

describe('POST /api/support/ask', () => {
  it('answers a signed-in customer', async () => {
    const res = await ask(await h.createUser());
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ answer: 'You can cancel it.' });
  });

  it('gives the AI the customer’s own booking and the policies', async () => {
    const event = await h.createEvent({ name: 'Jazz Night', ticketPrice: '250.00' });
    const customer = await h.createUser();
    await book(customer, event.id, 2);

    await ask(customer);
    const prompt = sent();
    expect(prompt).toContain('Jazz Night');
    expect(prompt).toContain('500.00');
    expect(prompt).toMatch(/can be cancelled/);
    expect(prompt).toMatch(/Cancellation/);
  });

  it('never puts another customer’s bookings in the prompt', async () => {
    const secret = await h.createEvent({ name: 'Secret Gala' });
    const other = await h.createUser();
    await book(other, secret.id);
    const customer = await h.createUser();

    await ask(customer);
    expect(sent()).not.toContain('Secret Gala');
    expect(sent()).toMatch(/no bookings/i);
  });

  it('never sends account details to the AI', async () => {
    const event = await h.createEvent();
    const customer = await h.createUser();
    await book(customer, event.id);
    await ask(customer);
    expect(sent()).not.toContain(customer.email);
    expect(sent()).not.toContain(customer.id);
  });

  it('shows a cancelled booking as no longer cancellable', async () => {
    const event = await h.createEvent({ name: 'Past Regret' });
    const customer = await h.createUser();
    const booked = await book(customer, event.id);
    await h.api().post(`/api/bookings/${booked.body.data.id}/cancel`).set(customer.auth);
    await ask(customer);
    expect(sent()).toMatch(/status cancelled, cannot be cancelled/);
  });

  it('requires a signed-in user', async () => {
    const res = await h.api().post(path).send({ question: 'Hello?' });
    expect(res.status).toBe(401);
    expect(complete).not.toHaveBeenCalled();
  });

  it.each([
    ['a missing question', {}],
    ['an empty question', { question: '   ' }],
    ['a one-letter question', { question: 'a' }],
    ['a question over 500 characters', { question: 'x'.repeat(501) }],
    ['a non-string question', { question: { $ne: '' } }],
  ])('rejects %s without calling the AI', async (_label, body) => {
    const res = await ask(await h.createUser(), body);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(complete).not.toHaveBeenCalled();
  });

  it('answers 503 AI_NOT_CONFIGURED when no AI key is set up', async () => {
    const customer = await unconfigured.createUser();
    const res = await unconfigured
      .api()
      .post(path)
      .set(customer.auth)
      .send({ question: 'Hello there' });
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('AI_NOT_CONFIGURED');
  });

  it('answers 502 when the model returns an unusable reply', async () => {
    complete.mockResolvedValue('not json');
    const res = await ask(await h.createUser());
    expect(res.status).toBe(502);
    expect(res.body.error.code).toBe('AI_PROVIDER_ERROR');
  });

  it('rate limits AI calls', async () => {
    const customer = await limited.createUser();
    const call = () =>
      limited.api().post(path).set(customer.auth).send({ question: 'Hello there' });
    expect((await call()).status).toBe(200);
    expect((await call()).status).toBe(200);
    expect((await call()).status).toBe(429);
  });
});

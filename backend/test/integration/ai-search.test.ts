import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CompletionRequest, LlmProvider } from '../../src/modules/ai/llm.provider.js';
import { createHarness } from '../support/harness.js';

const path = '/api/events/interpret-search';
const complete = vi.fn<(request: CompletionRequest) => Promise<string>>();
const llm: LlmProvider = { complete };
const h = createHarness({ llm });
const unconfigured = createHarness();
const limited = createHarness({ llm, rateLimits: { general: 100_000, auth: 100_000, ai: 2 } });

const reply = (filters: object) => complete.mockResolvedValue(JSON.stringify(filters));
const ask = (user: { auth: Record<string, string> }, body: object = { query: 'cheap comedy' }) =>
  h.api().post(path).set(user.auth).send(body);
h.api().post(path).set(user.auth).send({ query });

beforeEach(async () => {
  complete.mockReset();
  reply({ category: 'comedy', maxPrice: 1000 });
  await h.truncate();
});
afterAll(() => Promise.all([h.close(), unconfigured.close(), limited.close()]));

describe('POST /api/events/interpret-search', () => {
  it('returns validated filters for any signed-in user', async () => {
    const customer = await h.createUser();
    const res = await ask(customer);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ filters: { category: 'comedy', maxPrice: '1000.00' } });
    expect(complete).toHaveBeenCalledTimes(1);
  });

  it('gives filters the normal search accepts and honours', async () => {
    await h.createEvent({ name: 'Laugh Riot', category: 'comedy', ticketPrice: '500.00' });
    await h.createEvent({ name: 'Metal Mania', category: 'concert', ticketPrice: '500.00' });
    await h.createEvent({ name: 'Pricey Laughs', category: 'comedy', ticketPrice: '5000.00' });
    const customer = await h.createUser();

    const { filters } = (await ask(customer)).body.data;
    const found = await h.api().get('/api/events/search').query(filters).set(customer.auth);

    expect(found.status).toBe(200);
    expect(found.body.data.map((e: { name: string }) => e.name)).toEqual(['Laugh Riot']);
  });

  it('ignores model attempts to change paging or add other fields', async () => {
    reply({ category: 'comedy', limit: 100000, page: 50, role: 'admin' });
    const customer = await h.createUser();
    const res = await ask(customer);
    expect(res.body.data.filters).toEqual({ category: 'comedy' });
  });

  it('requires a signed-in user', async () => {
    const res = await h.api().post(path).send({ query: 'cheap comedy' });
    expect(res.status).toBe(401);
    expect(complete).not.toHaveBeenCalled();
  });

  it.each([
    ['a missing question', {}],
    ['an empty question', { query: '   ' }],
    ['a one-letter question', { query: 'a' }],
    ['a question over 300 characters', { query: 'x'.repeat(301) }],
    ['a non-string question', { query: { $ne: '' } }],
  ])('rejects %s without calling the AI', async (_label, body) => {
    const customer = await h.createUser();
    const res = await ask(customer, body);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(complete).not.toHaveBeenCalled();
  });

  it('answers 503 AI_NOT_CONFIGURED when no AI key is set up', async () => {
    const customer = await unconfigured.createUser();
    const res = await unconfigured.api().post(path).set(customer.auth).send({ query: 'comedy' });
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('AI_NOT_CONFIGURED');
  });

  it('answers 502 when the model returns unusable filters', async () => {
    reply({ category: 'rave' });
    const customer = await h.createUser();
    const res = await ask(customer);
    expect(res.status).toBe(502);
    expect(res.body.error.code).toBe('AI_PROVIDER_ERROR');
  });

  it('sends the AI only the question, never account details', async () => {
    const customer = await h.createUser();
    await ask(customer, { query: 'jazz in Pune' });
    const sent = JSON.stringify(complete.mock.calls[0]![0].messages);
    expect(sent).toContain('jazz in Pune');
    expect(sent).not.toContain(customer.email);
    expect(sent).not.toContain(customer.id);
  });

  it('rate limits AI calls', async () => {
    const customer = await limited.createUser();
    const call = () => limited.api().post(path).set(customer.auth).send({ query: 'comedy' });
    expect((await call()).status).toBe(200);
    expect((await call()).status).toBe(200);
    expect((await call()).status).toBe(429);
  });
});

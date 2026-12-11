import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CompletionRequest, LlmProvider } from '../../src/modules/ai/llm.provider.js';
import { AppError } from '../../src/shared/errors.js';
import { createHarness } from '../support/harness.js';

const content = {
  description: 'An evening of live jazz.',
  highlights: ['Live quartet', 'Standing area', 'Late set'],
  faqs: [
    { question: 'Is there seating?', answer: 'Standing only.' },
    { question: 'Start time?', answer: 'Evening.' },
  ],
  promo: 'Jazz after dark.',
};
const details = {
  name: 'Midnight Jazz Night',
  venue: 'Blue Hall',
  category: 'concert',
  eventDate: '2027-03-20T19:00:00.000Z',
  notes: 'Live quartet',
};
const path = '/api/admin/ai/event-content';

const complete = vi.fn<(request: CompletionRequest) => Promise<string>>();
const llm: LlmProvider = { complete };
const h = createHarness({ llm });
const unconfigured = createHarness();
const limited = createHarness({
  llm,
  rateLimits: { general: 100_000, auth: 100_000, ai: 2 },
});

beforeEach(async () => {
  complete.mockReset().mockResolvedValue(JSON.stringify(content));
  await h.truncate();
});
afterAll(() => Promise.all([h.close(), unconfigured.close(), limited.close()]));

describe('POST /api/admin/ai/event-content', () => {
  it('returns generated copy to an admin', async () => {
    const admin = await h.createUser('admin');
    const res = await h.api().post(path).set(admin.auth).send(details);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual(content);
    expect(complete).toHaveBeenCalledTimes(1);
    expect(complete.mock.calls[0]![0].messages[1]!.content).toContain('Midnight Jazz Night');
  });

  it('works without notes', async () => {
    const admin = await h.createUser('admin');
    const { notes: _notes, ...bare } = details;
    expect((await h.api().post(path).set(admin.auth).send(bare)).status).toBe(200);
  });

  it('requires a signed-in user', async () => {
    expect((await h.api().post(path).send(details)).status).toBe(401);
    expect(complete).not.toHaveBeenCalled();
  });

  it('forbids customers and never calls the AI for them', async () => {
    const customer = await h.createUser();
    const res = await h.api().post(path).set(customer.auth).send(details);
    expect(res.status).toBe(403);
    expect(complete).not.toHaveBeenCalled();
  });

  it.each([
    ['no name', { name: undefined }],
    ['a too-short name', { name: 'ab' }],
    ['no venue', { venue: undefined }],
    ['an unknown category', { category: 'rave' }],
    ['a bad date', { eventDate: 'tomorrow' }],
    ['notes over 500 characters', { notes: 'x'.repeat(501) }],
    ['a non-string name', { name: { $ne: '' } }],
  ])('rejects %s without calling the AI', async (_label, change) => {
    const admin = await h.createUser('admin');
    const res = await h
      .api()
      .post(path)
      .set(admin.auth)
      .send({ ...details, ...change });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(complete).not.toHaveBeenCalled();
  });

  it('answers 503 AI_NOT_CONFIGURED when no AI key is set up', async () => {
    const admin = await unconfigured.createUser('admin');
    const res = await unconfigured.api().post(path).set(admin.auth).send(details);
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('AI_NOT_CONFIGURED');
  });

  it('passes an unavailable AI service on as 503', async () => {
    complete.mockRejectedValue(new AppError(503, 'AI_UNAVAILABLE', 'down'));
    const admin = await h.createUser('admin');
    const res = await h.api().post(path).set(admin.auth).send(details);
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('AI_UNAVAILABLE');
  });

  it('answers 502 when the model returns unusable output', async () => {
    complete.mockResolvedValue('not json');
    const admin = await h.createUser('admin');
    const res = await h.api().post(path).set(admin.auth).send(details);
    expect(res.status).toBe(502);
    expect(res.body.error.code).toBe('AI_PROVIDER_ERROR');
  });

  it('rate limits AI calls separately from the rest of the API', async () => {
    const admin = await limited.createUser('admin');
    const call = () => limited.api().post(path).set(admin.auth).send(details);
    expect((await call()).status).toBe(200);
    expect((await call()).status).toBe(200);
    const third = await call();
    expect(third.status).toBe(429);
    expect(third.body.error.code).toBe('RATE_LIMITED');
    expect((await limited.api().get('/health')).status).toBe(200);
  });
});

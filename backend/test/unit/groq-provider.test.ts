import { describe, expect, it, vi } from 'vitest';
import { GroqProvider } from '../../src/modules/ai/groq.provider.js';

const config = { apiKey: 'gsk_test_key', model: 'test-model', timeoutMs: 1000 };
const messages = [
  { role: 'system' as const, content: 'You write event copy.' },
  { role: 'user' as const, content: 'Describe a jazz night.' },
];

const reply = (body: unknown, status = 200) =>
  vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify(body), { status }));
const completion = (content: string) => ({ choices: [{ message: { content } }] });

describe('GroqProvider', () => {
  it('posts to the chat completions endpoint with the key and model', async () => {
    const fetchFn = reply(completion('A smooth evening.'));
    const text = await new GroqProvider(config, fetchFn).complete({ messages });

    expect(text).toBe('A smooth evening.');
    const [url, init] = fetchFn.mock.calls[0]!;
    expect(url).toBe('https://api.groq.com/openai/v1/chat/completions');
    expect(init?.method).toBe('POST');
    expect(new Headers(init?.headers).get('authorization')).toBe('Bearer gsk_test_key');
    expect(JSON.parse(String(init?.body))).toMatchObject({ model: 'test-model', messages });
  });

  it('passes temperature, token limit and JSON mode when asked', async () => {
    const fetchFn = reply(completion('{}'));
    await new GroqProvider(config, fetchFn).complete({
      messages,
      temperature: 0.2,
      maxTokens: 300,
      json: true,
    });
    expect(JSON.parse(String(fetchFn.mock.calls[0]![1]?.body))).toMatchObject({
      temperature: 0.2,
      max_tokens: 300,
      response_format: { type: 'json_object' },
    });
  });

  it.each([
    [429, 503, 'AI_UNAVAILABLE'],
    [500, 503, 'AI_UNAVAILABLE'],
    [401, 502, 'AI_PROVIDER_ERROR'],
    [400, 502, 'AI_PROVIDER_ERROR'],
  ])('maps a Groq %i response to %i %s', async (groqStatus, status, code) => {
    const provider = new GroqProvider(config, reply({ error: { message: 'x' } }, groqStatus));
    await expect(provider.complete({ messages })).rejects.toMatchObject({ status, code });
  });

  it('reports an unreachable service as unavailable', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('fetch failed'));
    await expect(new GroqProvider(config, fetchFn).complete({ messages })).rejects.toMatchObject({
      status: 503,
      code: 'AI_UNAVAILABLE',
    });
  });

  it('gives up when Groq does not answer in time', async () => {
    const fetchFn = vi.fn<typeof fetch>(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new DOMException('', 'AbortError')));
        }),
    );
    const provider = new GroqProvider({ ...config, timeoutMs: 20 }, fetchFn);
    await expect(provider.complete({ messages })).rejects.toMatchObject({
      status: 503,
      code: 'AI_UNAVAILABLE',
    });
  });

  it.each([
    {},
    { choices: [] },
    { choices: [{ message: {} }] },
    { choices: [{ message: { content: '  ' } }] },
  ])('rejects a malformed or empty completion %j', async (body) => {
    const provider = new GroqProvider(config, reply(body));
    await expect(provider.complete({ messages })).rejects.toMatchObject({
      status: 502,
      code: 'AI_PROVIDER_ERROR',
    });
  });

  it('never puts the API key or Groq error text in a thrown error', async () => {
    const provider = new GroqProvider(
      config,
      reply({ error: { message: 'bad key gsk_test_key' } }, 401),
    );
    const error = await provider.complete({ messages }).catch((e: Error) => e);
    expect(JSON.stringify(error)).not.toContain('gsk_test_key');
    expect((error as Error).message).not.toContain('gsk_test_key');
  });
});

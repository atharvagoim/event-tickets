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
    [400, 502, 'AI_PROVIDER_ERROR'],
    [422, 502, 'AI_PROVIDER_ERROR'],
  ])('maps a Groq %i response to %i %s', async (groqStatus, status, code) => {
    const provider = new GroqProvider(config, reply({ error: { message: 'x' } }, groqStatus));
    await expect(provider.complete({ messages })).rejects.toMatchObject({ status, code });
  });

  it.each([401, 403, 404])(
    'tells the caller the AI is set up wrongly when Groq answers %i (bad key or model)',
    async (groqStatus) => {
      const provider = new GroqProvider(config, reply({ error: { message: 'x' } }, groqStatus));
      const error = await provider.complete({ messages }).catch((e: Error) => e);
      expect(error).toMatchObject({ status: 502, code: 'AI_MISCONFIGURED' });
      expect((error as Error).message).toMatch(/not set up correctly/i);
      expect((error as Error).message).not.toContain('gsk_test_key');
    },
  );

  describe('reporting problems to the operator', () => {
    const problems = () => {
      const seen: unknown[] = [];
      return { seen, onProblem: (problem: unknown) => void seen.push(problem) };
    };

    it('reports the HTTP status and Groq’s error code when Groq rejects the request', async () => {
      const { seen, onProblem } = problems();
      const body = {
        error: { code: 'model_not_found', message: 'The model `secret-name` does not exist' },
      };
      const provider = new GroqProvider({ ...config, onProblem }, reply(body, 404));
      await provider.complete({ messages }).catch(() => undefined);
      expect(seen).toEqual([{ status: 404, reason: 'model_not_found' }]);
    });

    it('falls back to a generic reason when Groq gives no error code', async () => {
      const { seen, onProblem } = problems();
      const provider = new GroqProvider({ ...config, onProblem }, reply({}, 500));
      await provider.complete({ messages }).catch(() => undefined);
      expect(seen).toEqual([{ status: 500, reason: 'http_error' }]);
    });

    it('reports network failures, timeouts and unusable replies', async () => {
      const { seen, onProblem } = problems();
      const down = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('fetch failed'));
      await new GroqProvider({ ...config, onProblem }, down).complete({ messages }).catch(() => 0);
      await new GroqProvider({ ...config, onProblem }, reply({ choices: [] }))
        .complete({ messages })
        .catch(() => 0);
      expect(seen).toEqual([{ reason: 'network' }, { reason: 'empty_completion' }]);
    });

    it('never passes on the key, the prompt or Groq’s message text', async () => {
      const { seen, onProblem } = problems();
      const body = { error: { code: 'invalid_api_key', message: 'Invalid key gsk_test_key' } };
      const provider = new GroqProvider({ ...config, onProblem }, reply(body, 401));
      await provider.complete({ messages }).catch(() => undefined);
      expect(seen).toHaveLength(1);
      const text = JSON.stringify(seen);
      expect(text).not.toContain('gsk_test_key');
      expect(text).not.toContain('Invalid key');
      expect(text).not.toContain('jazz');
    });

    it('does not let a failing reporter change the outcome', async () => {
      const onProblem = () => {
        throw new Error('logger down');
      };
      const provider = new GroqProvider({ ...config, onProblem }, reply({}, 401));
      await expect(provider.complete({ messages })).rejects.toMatchObject({
        code: 'AI_MISCONFIGURED',
      });
    });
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

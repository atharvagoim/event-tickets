import { AppError } from '../../shared/errors.js';
import type { CompletionRequest, LlmProvider } from './llm.provider.js';

const ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';

interface GroqConfig {
  apiKey: string;
  model: string;
  timeoutMs: number;
}

const unavailable = () =>
  new AppError(503, 'AI_UNAVAILABLE', 'The AI service is unavailable. Try again shortly');
const providerError = () =>
  new AppError(502, 'AI_PROVIDER_ERROR', 'The AI service returned an unusable response');

/**
 * Calls Groq's OpenAI-compatible API. Thrown errors never contain the key or Groq's own
 * error text, so nothing sensitive can reach a response or a log line.
 */
export class GroqProvider implements LlmProvider {
  constructor(
    private readonly config: GroqConfig,
    private readonly fetchFn: typeof fetch = fetch,
  ) {}

  async complete({ messages, temperature, maxTokens, json }: CompletionRequest) {
    let response: Response;
    try {
      response = await this.fetchFn(ENDPOINT, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.config.model,
          messages,
          ...(temperature === undefined ? {} : { temperature }),
          ...(maxTokens === undefined ? {} : { max_tokens: maxTokens }),
          ...(json ? { response_format: { type: 'json_object' } } : {}),
        }),
        signal: AbortSignal.timeout(this.config.timeoutMs),
      });
    } catch {
      throw unavailable();
    }

    if (response.status === 429 || response.status >= 500) throw unavailable();
    if (!response.ok) throw providerError();

    const body = (await response.json().catch(() => null)) as {
      choices?: { message?: { content?: unknown } }[];
    } | null;
    const content = body?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || content.trim() === '') throw providerError();
    return content;
  }
}

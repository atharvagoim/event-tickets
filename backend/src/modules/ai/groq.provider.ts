import { AppError } from '../../shared/errors.js';
import type { CompletionRequest, LlmProvider } from './llm.provider.js';

const ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';

/** What the operator is told. Deliberately small: no key, no prompt, no Groq message text. */
export interface GroqProblem {
  status?: number;
  reason: string;
}

interface GroqConfig {
  apiKey: string;
  model: string;
  timeoutMs: number;
  /** Called once per failed request, for logging. Failures here never affect the outcome. */
  onProblem?: (problem: GroqProblem) => void;
}

const unavailable = () =>
  new AppError(503, 'AI_UNAVAILABLE', 'The AI service is unavailable. Try again shortly');
const providerError = () =>
  new AppError(502, 'AI_PROVIDER_ERROR', 'The AI service returned an unusable response');
/** A rejected key or an unknown model is a setup problem, not a model glitch. */
const misconfigured = () =>
  new AppError(
    502,
    'AI_MISCONFIGURED',
    'The AI service is not set up correctly. Ask an administrator to check the AI settings',
  );

/**
 * Calls Groq's OpenAI-compatible API. Thrown errors never contain the key or Groq's own
 * error text, so nothing sensitive can reach a response or a log line.
 */
export class GroqProvider implements LlmProvider {
  constructor(
    private readonly config: GroqConfig,
    private readonly fetchFn: typeof fetch = fetch,
  ) {}

  private report(problem: GroqProblem) {
    try {
      this.config.onProblem?.(problem);
    } catch {
      // A broken logger must not change what the caller sees.
    }
  }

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
    } catch (error) {
      const timedOut =
        error instanceof Error && ['AbortError', 'TimeoutError'].includes(error.name);
      this.report({ reason: timedOut ? 'timeout' : 'network' });
      throw unavailable();
    }

    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as {
        error?: { code?: unknown };
      } | null;
      const code = body?.error?.code;
      this.report({
        status: response.status,
        reason: typeof code === 'string' && /^[a-z0-9_.-]{1,60}$/i.test(code) ? code : 'http_error',
      });
      if (response.status === 429 || response.status >= 500) throw unavailable();
      if ([401, 403, 404].includes(response.status)) throw misconfigured();
      throw providerError();
    }

    const body = (await response.json().catch(() => null)) as {
      choices?: { message?: { content?: unknown } }[];
    } | null;
    const content = body?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || content.trim() === '') {
      this.report({ reason: 'empty_completion' });
      throw providerError();
    }
    return content;
  }
}

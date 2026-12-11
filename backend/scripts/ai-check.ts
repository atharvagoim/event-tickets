// Live check of the Groq integration: `npm run ai:check -w backend`.
// Sends two tiny prompts and prints PASS or FAIL per check. Never prints the key.
import { GroqProvider } from '../src/modules/ai/groq.provider.js';

const apiKey = process.env.GROQ_API_KEY;
if (!apiKey) {
  console.log('SKIPPED: GROQ_API_KEY is not set in backend/.env');
  process.exit(0);
}

const groq = new GroqProvider({
  apiKey,
  model: process.env.GROQ_MODEL || 'qwen/qwen3.8-27b',
  timeoutMs: Number(process.env.GROQ_TIMEOUT_MS) || 15_000,
});

async function check(name: string, run: () => Promise<boolean>) {
  try {
    console.log(`${(await run()) ? 'PASS' : 'FAIL'}  ${name}`);
    return true;
  } catch (error) {
    const { status, code } = error as { status?: number; code?: string };
    console.log(`FAIL  ${name} (${status ?? '?'} ${code ?? 'unknown error'})`);
    return false;
  }
}

const results = [
  await check('plain completion', async () => {
    const text = await groq.complete({
      messages: [{ role: 'user', content: 'Reply with the single word: pong' }],
      temperature: 0,
      maxTokens: 10,
    });
    return /pong/i.test(text);
  }),
  await check('JSON mode', async () => {
    const text = await groq.complete({
      messages: [{ role: 'user', content: 'Return a JSON object {"ok": true}' }],
      json: true,
      temperature: 0,
      maxTokens: 30,
    });
    return JSON.parse(text).ok === true;
  }),
];
process.exit(results.every(Boolean) ? 0 : 1);

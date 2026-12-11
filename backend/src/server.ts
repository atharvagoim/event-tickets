import { pino } from 'pino';
import { createApp } from './app.js';
import { loadEnv } from './config/env.js';
import { createDatabase, sslOptions } from './db/client.js';
import { GroqProvider } from './modules/ai/groq.provider.js';
import { SupabaseAuthProvider } from './modules/auth/supabase-auth.provider.js';
import { createSupabaseTokenVerifier } from './modules/auth/token-verifier.js';

const env = loadEnv();
const logger = pino({ level: env.LOG_LEVEL });
const { db, pool } = createDatabase(
  env.DATABASE_URL,
  sslOptions(env.DATABASE_SSL, env.DATABASE_CA_CERT),
);
pool.on('error', () => logger.error('Idle database connection failed'));

const app = createApp({
  db,
  logger,
  corsOrigins: env.CORS_ORIGINS,
  trustProxy: env.TRUST_PROXY,
  llm: env.GROQ_API_KEY
    ? new GroqProvider({
        apiKey: env.GROQ_API_KEY,
        model: env.GROQ_MODEL,
        timeoutMs: env.GROQ_TIMEOUT_MS,
        onProblem: (problem) => logger.warn(problem, 'Groq request failed'),
      })
    : undefined,
  authProvider: SupabaseAuthProvider.fromConfig(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY),
  tokenVerifier: createSupabaseTokenVerifier({
    supabaseUrl: env.SUPABASE_URL,
    jwtSecret: env.SUPABASE_JWT_SECRET,
  }),
});

const server = app.listen(env.PORT, () => logger.info({ port: env.PORT }, 'API listening'));

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close(() => void pool.end().then(() => process.exit(0)));
  });
}

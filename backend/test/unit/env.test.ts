import { describe, expect, it } from 'vitest';
import { loadEnv } from '../../src/config/env.js';

const valid = {
  DATABASE_URL: 'postgres://user:pw@localhost:5432/db',
  SUPABASE_URL: 'https://abc.supabase.co',
  SUPABASE_PUBLISHABLE_KEY: 'publishable',
};

describe('loadEnv', () => {
  it('applies defaults and splits CORS origins', () => {
    const env = loadEnv({ ...valid, CORS_ORIGINS: 'http://a.test, http://b.test' });
    expect(env.PORT).toBe(4000);
    expect(env.DATABASE_SSL).toBe('require');
    expect(env.CORS_ORIGINS).toEqual(['http://a.test', 'http://b.test']);
  });

  it('treats empty values as unset', () => {
    expect(loadEnv({ ...valid, SUPABASE_JWT_SECRET: '' }).SUPABASE_JWT_SECRET).toBeUndefined();
  });

  it('names missing variables', () => {
    expect(() => loadEnv({})).toThrow(/DATABASE_URL/);
  });

  it('refuses wildcard CORS', () => {
    expect(() => loadEnv({ ...valid, CORS_ORIGINS: '*' })).toThrow(/Wildcard/);
  });

  it('does not echo secret values in errors', () => {
    expect(() => loadEnv({ ...valid, SUPABASE_JWT_SECRET: 'short-secret' })).toThrow(
      expect.objectContaining({ message: expect.not.stringContaining('short-secret') }),
    );
  });
});

describe('loadEnv: Groq', () => {
  it('leaves AI features disabled when no key is set', () => {
    expect(loadEnv(valid).GROQ_API_KEY).toBeUndefined();
  });

  it('reads the key and defaults the model', () => {
    const env = loadEnv({ ...valid, GROQ_API_KEY: 'gsk_test_key' });
    expect(env.GROQ_API_KEY).toBe('gsk_test_key');
    expect(env.GROQ_MODEL).toBe('llama-3.3-70b-versatile');
  });

  it('does not echo the key in validation errors', () => {
    expect(() => loadEnv({ ...valid, GROQ_API_KEY: 'gsk_secret', GROQ_TIMEOUT_MS: 'abc' })).toThrow(
      expect.objectContaining({ message: expect.not.stringContaining('gsk_secret') }),
    );
  });
});

import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { createSupabaseTokenVerifier } from '../../src/modules/auth/token-verifier.js';
import { signToken, TEST_JWT_SECRET, TEST_SUPABASE_URL } from '../support/local-auth-provider.js';

const verifier = createSupabaseTokenVerifier({
  supabaseUrl: TEST_SUPABASE_URL,
  jwtSecret: TEST_JWT_SECRET,
});
const userId = randomUUID();
const rejects = async (token: string | Promise<string>, code = 'INVALID_TOKEN') =>
  expect(verifier.verify(await token)).rejects.toMatchObject({ status: 401, code });

describe('Supabase token verifier', () => {
  it('returns the subject of a valid token', async () => {
    await expect(verifier.verify(await signToken(userId))).resolves.toEqual({ userId });
  });

  it('reports expired tokens distinctly', () =>
    rejects(signToken(userId, { expiresIn: -60 }), 'TOKEN_EXPIRED'));

  it('rejects a wrong signature', () =>
    rejects(signToken(userId, { secret: 'another-secret-of-sufficient-length!!' })));

  it('rejects a wrong issuer', () =>
    rejects(signToken(userId, { issuer: 'https://evil.test/auth/v1' })));

  it('rejects a wrong audience', () => rejects(signToken(userId, { audience: 'anon' })));

  it('rejects unsigned tokens', () => {
    const part = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
    return rejects(`${part({ alg: 'none' })}.${part({ sub: userId })}.`);
  });

  it('rejects garbage', () => rejects('not-a-token'));
});

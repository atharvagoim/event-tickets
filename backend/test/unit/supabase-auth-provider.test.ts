import type { SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';
import { SupabaseAuthProvider } from '../../src/modules/auth/supabase-auth.provider.js';

const session = { access_token: 'token', expires_at: 123, user: { id: 'user-1' } };
const input = { name: 'A', email: 'a@example.test', password: 'password-1' };

const providerReturning = (response: unknown) =>
  new SupabaseAuthProvider(
    () =>
      ({
        auth: { signUp: async () => response, signInWithPassword: async () => response },
      }) as unknown as SupabaseClient,
  );

describe('SupabaseAuthProvider', () => {
  it('maps a Supabase session', async () => {
    const provider = providerReturning({ data: { session }, error: null });
    await expect(provider.signIn(input)).resolves.toEqual({
      userId: 'user-1',
      accessToken: 'token',
      expiresAt: 123,
    });
  });

  it('reports pending email confirmation as a null session', async () => {
    const provider = providerReturning({
      data: { session: null, user: { identities: [{}] } },
      error: null,
    });
    await expect(provider.signUp(input)).resolves.toEqual({ session: null });
  });

  it('detects the obfuscated duplicate-email response', async () => {
    const provider = providerReturning({
      data: { session: null, user: { identities: [] } },
      error: null,
    });
    await expect(provider.signUp(input)).rejects.toMatchObject({
      status: 409,
      code: 'EMAIL_TAKEN',
    });
  });

  it.each([
    [{ code: 'user_already_exists' }, 409, 'EMAIL_TAKEN'],
    [{ code: 'invalid_credentials' }, 401, 'INVALID_CREDENTIALS'],
    [{ code: 'email_not_confirmed' }, 401, 'EMAIL_NOT_CONFIRMED'],
    [{ code: 'weak_password' }, 400, 'WEAK_PASSWORD'],
    [{ status: 429 }, 429, 'RATE_LIMITED'],
    [{ code: 'unexpected_failure' }, 502, 'AUTH_PROVIDER_ERROR'],
  ])('translates %j', async (error, status, code) => {
    const provider = providerReturning({ data: {}, error });
    await expect(provider.signIn(input)).rejects.toMatchObject({ status, code });
  });
});

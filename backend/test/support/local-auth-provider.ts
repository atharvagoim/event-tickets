import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { SignJWT } from 'jose';
import type pg from 'pg';
import type { AuthProvider, Session } from '../../src/modules/auth/auth.provider.js';
import { emailTaken, invalidCredentials } from '../../src/modules/auth/supabase-auth.provider.js';

export const TEST_SUPABASE_URL = 'http://supabase.test';
export const TEST_JWT_SECRET = 'local-test-secret-which-is-not-used-anywhere-else';

export function signToken(
  userId: string,
  {
    secret = TEST_JWT_SECRET,
    expiresIn = 3600,
    issuer = `${TEST_SUPABASE_URL}/auth/v1`,
    audience = 'authenticated',
  } = {},
) {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuer(issuer)
    .setAudience(audience)
    .setExpirationTime(Math.floor(Date.now() / 1000) + expiresIn)
    .sign(new TextEncoder().encode(secret));
}

const hash = (password: string, salt = randomBytes(16).toString('hex')) =>
  `${salt}:${scryptSync(password, salt, 32).toString('hex')}`;

/** Test-only stand-in for Supabase Auth, backed by the stub auth.users table. */
export class LocalAuthProvider implements AuthProvider {
  constructor(private readonly owner: pg.Pool) {}

  async signUp({ name, email, password }: { name: string; email: string; password: string }) {
    const id = randomUUID();
    const result = await this.owner.query(
      `INSERT INTO auth.users (id, email, raw_user_meta_data, encrypted_password)
       VALUES ($1, $2, $3, $4) ON CONFLICT (email) DO NOTHING`,
      [id, email, { name }, hash(password)],
    );
    if (result.rowCount === 0) throw emailTaken();
    return { session: await this.session(id) };
  }

  async signIn({ email, password }: { email: string; password: string }) {
    const { rows } = await this.owner.query(
      'SELECT id, encrypted_password FROM auth.users WHERE email = $1',
      [email],
    );
    const user = rows[0];
    if (!user?.encrypted_password) throw invalidCredentials();
    const [salt] = String(user.encrypted_password).split(':');
    const matches = timingSafeEqual(
      Buffer.from(hash(password, salt)),
      Buffer.from(user.encrypted_password),
    );
    if (!matches) throw invalidCredentials();
    return this.session(user.id);
  }

  private async session(userId: string): Promise<Session> {
    return {
      userId,
      accessToken: await signToken(userId),
      expiresAt: Math.floor(Date.now() / 1000) + 3600,
    };
  }
}

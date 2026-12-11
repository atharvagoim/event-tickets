import { createRemoteJWKSet, errors, jwtVerify, type JWTPayload } from 'jose';
import { z } from 'zod';
import { AppError, unauthorized } from '../../shared/errors.js';

export interface TokenVerifier {
  /** Resolves to the authenticated user's id, or throws a 401. */
  verify(token: string): Promise<{ userId: string }>;
}

interface VerifierConfig {
  supabaseUrl: string;
  /** Legacy HS256 secret. When omitted, the project's public JWKS is used. */
  jwtSecret?: string;
}

export function createSupabaseTokenVerifier({
  supabaseUrl,
  jwtSecret,
}: VerifierConfig): TokenVerifier {
  const issuer = `${supabaseUrl.replace(/\/$/, '')}/auth/v1`;
  const options = { issuer, audience: 'authenticated', requiredClaims: ['exp', 'sub'] };
  const secret = jwtSecret ? new TextEncoder().encode(jwtSecret) : undefined;
  const jwks = secret ? undefined : createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`));

  async function decode(token: string): Promise<JWTPayload> {
    const result = secret
      ? await jwtVerify(token, secret, { ...options, algorithms: ['HS256'] })
      : await jwtVerify(token, jwks!, { ...options, algorithms: ['ES256', 'RS256'] });
    return result.payload;
  }

  return {
    async verify(token) {
      try {
        const payload = await decode(token);
        return { userId: z.uuid().parse(payload.sub) };
      } catch (error) {
        if (error instanceof errors.JWTExpired) {
          throw unauthorized('TOKEN_EXPIRED', 'Your session has expired. Sign in again');
        }
        if (error instanceof errors.JWKSTimeout) {
          throw new AppError(
            503,
            'AUTH_PROVIDER_ERROR',
            'The authentication service is unavailable',
          );
        }
        throw unauthorized('INVALID_TOKEN', 'Invalid access token');
      }
    },
  };
}

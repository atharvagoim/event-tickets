export interface Credentials {
  email: string;
  password: string;
}

export interface Session {
  userId: string;
  accessToken: string;
  /** Unix time in seconds. */
  expiresAt: number;
}

/**
 * The identity operations this application needs. Production uses Supabase Auth;
 * tests substitute a local implementation.
 */
export interface AuthProvider {
  /** Returns a null session when the account still needs email confirmation. */
  signUp(input: Credentials & { name: string }): Promise<{ session: Session | null }>;
  signIn(input: Credentials): Promise<Session>;
}

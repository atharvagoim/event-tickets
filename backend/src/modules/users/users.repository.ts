import { eq } from 'drizzle-orm';
import type { Executor } from '../../db/client.js';
import { profiles } from '../../db/schema.js';

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: 'customer' | 'admin';
}

export async function findUserById(
  db: Executor,
  id: string,
): Promise<AuthenticatedUser | undefined> {
  const [user] = await db
    .select({ id: profiles.id, name: profiles.name, email: profiles.email, role: profiles.role })
    .from(profiles)
    .where(eq(profiles.id, id))
    .limit(1);
  return user;
}

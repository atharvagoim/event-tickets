import { eq } from 'drizzle-orm';
import { profiles } from '../src/db/schema.js';
import { connectAsOwner } from './connect.js';

const email = process.argv[2]?.trim().toLowerCase();
if (!email) throw new Error('Usage: npm run make-admin -w backend -- user@example.com');

const { db, pool } = connectAsOwner();
const rows = await db
  .update(profiles)
  .set({ role: 'admin', updatedAt: new Date() })
  .where(eq(profiles.email, email))
  .returning({ id: profiles.id });
await pool.end();

if (rows.length === 0) throw new Error('No account with that email. Register it first.');
console.log('Account promoted to admin');

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';

export const ownerUrl = () =>
  process.env.TEST_DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/tickets_test';

const APP_PASSWORD = 'app_api_local_test_only';

/** The same database, connected as the least-privileged API role. */
export function appUrl(base = ownerUrl()): string {
  const url = new URL(base);
  url.username = 'app_api';
  url.password = APP_PASSWORD;
  return url.toString();
}

/** Drops everything and re-applies the real migrations. Refuses non-test databases. */
export async function resetDatabase(url = ownerUrl()): Promise<void> {
  const { hostname, pathname } = new URL(url);
  if (!['localhost', '127.0.0.1'].includes(hostname) || !/_(test|e2e)$/.test(pathname)) {
    throw new Error('Tests only run against a local database whose name ends in _test or _e2e');
  }
  const pool = new pg.Pool({ connectionString: url, max: 1 });
  try {
    await pool.query('DROP SCHEMA IF EXISTS public, auth, drizzle CASCADE; CREATE SCHEMA public;');
    await pool.query(readFileSync(new URL('./auth-stub.sql', import.meta.url), 'utf8'));
    await migrate(drizzle(pool), {
      migrationsFolder: fileURLToPath(new URL('../../drizzle', import.meta.url)),
    });
    await pool.query(`ALTER ROLE app_api WITH LOGIN PASSWORD '${APP_PASSWORD}'`);
  } finally {
    await pool.end();
  }
}

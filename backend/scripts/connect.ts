import { createDatabase, sslOptions } from '../src/db/client.js';

/** Connection for one-off admin scripts, which need the schema owner's credentials. */
export function connectAsOwner() {
  const url = process.env.MIGRATION_DATABASE_URL;
  if (!url) throw new Error('Set MIGRATION_DATABASE_URL (see .env.example)');
  const mode = process.env.DATABASE_SSL;
  return createDatabase(
    url,
    sslOptions(
      mode === 'disable' || mode === 'verify' ? mode : 'require',
      process.env.DATABASE_CA_CERT,
    ),
  );
}

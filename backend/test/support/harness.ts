import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { pino } from 'pino';
import request from 'supertest';
import { createApp, type AppDependencies } from '../../src/app.js';
import { createDatabase } from '../../src/db/client.js';
import { createSupabaseTokenVerifier } from '../../src/modules/auth/token-verifier.js';
import { appUrl, ownerUrl } from './database.js';
import {
  LocalAuthProvider,
  signToken,
  TEST_JWT_SECRET,
  TEST_SUPABASE_URL,
} from './local-auth-provider.js';

export function createHarness(overrides: Partial<AppDependencies> = {}) {
  const owner = new pg.Pool({ connectionString: ownerUrl(), max: 4 });
  const { db, pool } = createDatabase(appUrl());
  const app = createApp({
    db,
    logger: pino({ level: 'silent' }),
    corsOrigins: ['http://localhost:5173'],
    authProvider: new LocalAuthProvider(owner),
    tokenVerifier: createSupabaseTokenVerifier({
      supabaseUrl: TEST_SUPABASE_URL,
      jwtSecret: TEST_JWT_SECRET,
    }),
    rateLimits: { general: 100_000, auth: 100_000 },
    ...overrides,
  });

  async function createUser(role: 'customer' | 'admin' = 'customer') {
    const id = randomUUID();
    const email = `${id}@example.test`;
    await owner.query(
      'INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES ($1, $2, $3)',
      [id, email, { name: `Test ${role}` }],
    );
    if (role === 'admin')
      await owner.query("UPDATE profiles SET role = 'admin' WHERE id = $1", [id]);
    return { id, email, auth: { Authorization: `Bearer ${await signToken(id)}` } };
  }

  const eventInput = (overrides: Record<string, unknown> = {}) => ({
    eventCode: `EV-${randomUUID().slice(0, 8)}`.toUpperCase(),
    name: 'Test Event',
    venue: 'Test Hall',
    category: 'concert',
    description: 'A test event',
    eventDate: new Date(Date.now() + 7 * 86_400_000).toISOString(),
    ticketPrice: '250.00',
    totalSeats: 10,
    ...overrides,
  });

  async function createEvent(overrides: Record<string, unknown> = {}) {
    const admin = await createUser('admin');
    const res = await request(app).post('/api/events').set(admin.auth).send(eventInput(overrides));
    if (res.status !== 201) throw new Error(`Event setup failed: ${JSON.stringify(res.body)}`);
    return res.body.data as { id: string; eventCode: string; eventDate: string };
  }

  /** Simulates time passing for one event without touching the application clock. */
  const startEvent = (id: string) =>
    owner.query("UPDATE events SET event_date = now() - interval '1 minute' WHERE id = $1", [id]);

  const seatsLeft = async (id: string): Promise<number> =>
    (await owner.query('SELECT available_seats FROM events WHERE id = $1', [id])).rows[0]
      .available_seats;

  const bookingCount = async (eventId: string): Promise<number> =>
    (await owner.query('SELECT count(*)::int AS n FROM bookings WHERE event_id = $1', [eventId]))
      .rows[0].n;

  return {
    app,
    api: () => request(app),
    owner,
    createUser,
    createEvent,
    eventInput,
    startEvent,
    seatsLeft,
    bookingCount,
    truncate: () => owner.query('TRUNCATE bookings, events, auth.users CASCADE'),
    close: () => Promise.all([pool.end(), owner.end()]),
  };
}

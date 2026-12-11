import { events } from '../src/db/schema.js';
import { connectAsOwner } from './connect.js';
import { SAMPLE_DATA_NOTICE, seedEvents } from './seed-data.js';

if (process.env.NODE_ENV === 'production') throw new Error('Refusing to seed in production');

const { db, pool } = connectAsOwner();
const inserted = await db.insert(events).values(seedEvents()).onConflictDoNothing().returning();
await pool.end();
console.log(`Seeded ${inserted.length} sample events. ${SAMPLE_DATA_NOTICE}`);

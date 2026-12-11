import { and, count, desc, eq } from 'drizzle-orm';
import type { Executor, Transaction } from '../../db/client.js';
import { bookings, events, profiles, type BookingRow } from '../../db/schema.js';
import type { Pagination } from '../../shared/validation.js';

export async function findByIdempotencyKey(db: Executor, userId: string, key: string) {
  const [row] = await db
    .select()
    .from(bookings)
    .where(and(eq(bookings.userId, userId), eq(bookings.idempotencyKey, key)));
  return row;
}

export async function insert(tx: Transaction, values: typeof bookings.$inferInsert) {
  const [row] = await tx.insert(bookings).values(values).returning();
  return row!;
}

export async function findById(db: Executor, id: string): Promise<BookingRow | undefined> {
  const [row] = await db.select().from(bookings).where(eq(bookings.id, id));
  return row;
}

export async function lockById(tx: Transaction, id: string): Promise<BookingRow | undefined> {
  const [row] = await tx.select().from(bookings).where(eq(bookings.id, id)).for('update');
  return row;
}

export async function markCancelled(tx: Transaction, id: string, cancelledAt: Date) {
  const [row] = await tx
    .update(bookings)
    .set({ status: 'cancelled', cancelledAt })
    .where(eq(bookings.id, id))
    .returning();
  return row!;
}

export function listForUser(db: Executor, userId: string) {
  return db
    .select({ booking: bookings, event: events })
    .from(bookings)
    .innerJoin(events, eq(bookings.eventId, events.id))
    .where(eq(bookings.userId, userId))
    .orderBy(desc(bookings.bookedAt));
}

export async function listAll(db: Executor, { page, limit }: Pagination) {
  const [rows, [totals]] = await Promise.all([
    db
      .select({
        booking: bookings,
        event: events,
        customer: { name: profiles.name, email: profiles.email },
      })
      .from(bookings)
      .innerJoin(events, eq(bookings.eventId, events.id))
      .innerJoin(profiles, eq(bookings.userId, profiles.id))
      .orderBy(desc(bookings.bookedAt))
      .limit(limit)
      .offset((page - 1) * limit),
    db.select({ total: count() }).from(bookings),
  ]);
  return { rows, total: totals?.total ?? 0 };
}

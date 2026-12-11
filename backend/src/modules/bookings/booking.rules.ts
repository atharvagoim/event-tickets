/** Pure business rules, kept free of I/O so they can be tested in isolation. */
export const hasStarted = (eventDate: Date, now: Date): boolean =>
  eventDate.getTime() <= now.getTime();

export const isCancellable = (
  status: 'confirmed' | 'cancelled',
  eventDate: Date,
  now: Date,
): boolean => status === 'confirmed' && !hasStarted(eventDate, now);

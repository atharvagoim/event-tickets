import { hasStarted } from '../../lib/format';
import type { EventDetails } from '../../lib/types';

export function availability(event: EventDetails) {
  if (hasStarted(event.eventDate)) return { label: 'Started', tone: 'text-muted' };
  if (event.availableSeats === 0) return { label: 'Sold out', tone: 'text-flame-dark' };
  if (event.availableSeats <= Math.max(10, event.totalSeats * 0.1)) {
    return { label: `Only ${event.availableSeats} left`, tone: 'text-amber' };
  }
  return { label: `${event.availableSeats} seats left`, tone: 'text-moss' };
}

export function Availability({ event }: { event: EventDetails }) {
  const { label, tone } = availability(event);
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-semibold ${tone}`}>
      <span aria-hidden="true" className="size-2 rounded-full bg-current" />
      {label}
    </span>
  );
}

import { useState } from 'react';
import { Dialog } from '../../components/Dialog';
import type { EventDetails } from '../../lib/types';
import { BookingForm } from '../bookings/BookingForm';
import { EventCard } from './EventCard';

export function EventGrid({ events }: { events: EventDetails[] }) {
  const [selected, setSelected] = useState<EventDetails | null>(null);
  // Prefer the refetched copy so the dialog shows the latest seat count.
  const current = events.find((event) => event.id === selected?.id) ?? selected;

  return (
    <>
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {events.map((event) => (
          <li key={event.id} className="grid">
            <EventCard event={event} onBook={setSelected} />
          </li>
        ))}
      </ul>
      {current && (
        <Dialog title={current.name} onClose={() => setSelected(null)}>
          <BookingForm event={current} />
        </Dialog>
      )}
    </>
  );
}

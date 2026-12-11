import { Link } from 'react-router';
import { capitalise, dayAndMonth, formatMoney, hasStarted } from '../../lib/format';
import type { EventDetails } from '../../lib/types';
import { Availability } from './Availability';
import { EventArt } from './EventArt';

export function EventCard({
  event,
  onBook,
}: {
  event: EventDetails;
  onBook: (event: EventDetails) => void;
}) {
  const { day, month } = dayAndMonth(event.eventDate);
  const unavailable = event.availableSeats === 0 || hasStarted(event.eventDate);

  return (
    <article className="panel flex flex-col">
      <div className="relative">
        <EventArt
          seed={event.eventCode}
          category={event.category}
          className="h-40 w-full rounded-t-2xl"
        />
        <p className="bg-card font-display absolute top-3 left-3 rounded-lg px-3 py-1 text-center leading-tight">
          <span className="block text-2xl font-extrabold">{day}</span>
          <span className="block text-xs font-semibold uppercase">{month}</span>
        </p>
      </div>
      <div className="flex-1 px-5 pt-4 pb-5">
        <p className="text-muted text-xs font-bold tracking-widest uppercase">
          {capitalise(event.category)}
        </p>
        <h3 className="mt-1 text-xl leading-snug font-bold">
          <Link to={`/events/${event.id}`} className="hover:text-flame">
            {event.name}
          </Link>
        </h3>
        <p className="text-muted mt-1 text-sm">{event.venue}</p>
      </div>
      <div className="perforation flex items-center justify-between gap-3 px-5 py-4">
        <div>
          <p className="font-display text-lg font-bold">{formatMoney(event.ticketPrice)}</p>
          <Availability event={event} />
        </div>
        <button
          type="button"
          className="btn-primary"
          disabled={unavailable}
          onClick={() => onBook(event)}
          aria-label={`Book ${event.name}`}
        >
          Book
        </button>
      </div>
    </article>
  );
}

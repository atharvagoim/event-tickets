import { Link } from 'react-router';
import { capitalise, cityOf, formatMoney, hasStarted } from '../../lib/format';
import type { EventDetails } from '../../lib/types';
import { Availability } from './Availability';
import { DateBadge } from './DateBadge';
import { EventArt } from './EventArt';

export function EventCard({
  event,
  onBook,
}: {
  event: EventDetails;
  onBook: (event: EventDetails) => void;
}) {
  const unavailable = event.availableSeats === 0 || hasStarted(event.eventDate);

  return (
    <article className="panel flex flex-col overflow-hidden">
      <div className="relative">
        <EventArt seed={event.eventCode} category={event.category} className="h-44 w-full" />
        <DateBadge iso={event.eventDate} className="absolute top-3 right-3 bg-white" />
      </div>
      <div className="flex-1 px-5 pt-4 pb-4">
        <p className="flex flex-wrap gap-2">
          <span className="chip">{capitalise(event.category)}</span>
          <span className="chip">{cityOf(event.venue)}</span>
        </p>
        <h3 className="poster mt-3 text-3xl break-words">
          <Link to={`/events/${event.id}`} className="hover:underline">
            {event.name}
          </Link>
        </h3>
        <p className="text-muted mt-1 text-sm">{event.venue}</p>
      </div>
      <div className="border-line flex items-center justify-between gap-3 border-t px-5 py-4">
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

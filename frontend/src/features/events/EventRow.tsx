import { Link } from 'react-router';
import { capitalise, cityOf } from '../../lib/format';
import type { EventDetails } from '../../lib/types';
import { availability } from './Availability';
import { DateBadge } from './DateBadge';
import { EventArt } from './EventArt';

/** A poster, the title, a couple of tags and a ticket link: one entry of the upcoming list. */
export function EventRow({ event }: { event: EventDetails }) {
  const { label } = availability(event);
  const titleId = `row-${event.id}`;
  return (
    <article className="flex gap-4">
      <EventArt
        seed={event.eventCode}
        category={event.category}
        className="size-28 shrink-0 rounded-xl sm:size-36"
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <h3 id={titleId} className="poster text-2xl break-words sm:text-3xl">
          <Link to={`/events/${event.id}`} className="hover:underline">
            {event.name}
          </Link>
        </h3>
        <p className="text-muted mt-1 text-sm">{event.venue}</p>
        <p className="mt-2 flex flex-wrap gap-2">
          <span className="chip">{capitalise(event.category)}</span>
          <span className="chip">{cityOf(event.venue)}</span>
        </p>
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-3">
          <Link
            to={`/events/${event.id}`}
            aria-describedby={titleId}
            className="btn-secondary min-h-9 px-4 whitespace-nowrap"
          >
            Find tickets <span aria-hidden="true">→</span>
          </Link>
          <span className="text-muted text-xs font-semibold">{label}</span>
        </div>
      </div>
      <DateBadge iso={event.eventDate} />
    </article>
  );
}

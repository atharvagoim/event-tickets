import { Link } from 'react-router';
import { capitalise, cityOf } from '../../lib/format';
import type { EventDetails } from '../../lib/types';
import { DateBadge } from './DateBadge';

/** The dark side list: date, city, title and a ticket link for each event. */
export function EventsPanel({ title, events }: { title: string; events: EventDetails[] }) {
  if (events.length === 0) return null;
  return (
    <aside
      aria-label={title}
      className="dark-surface bg-ink h-fit rounded-3xl p-6 text-white lg:sticky lg:top-6"
    >
      <h2 className="text-5xl">{title}</h2>
      <ul className="mt-5 divide-y divide-white/15">
        {events.map((event) => {
          const titleId = `panel-${event.id}`;
          return (
            <li key={event.id} className="flex items-center gap-4 py-4">
              <DateBadge iso={event.eventDate} tone="dark" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold tracking-wide uppercase">{cityOf(event.venue)}</p>
                <h3 id={titleId} className="poster mt-0.5 text-xl break-words">
                  <Link to={`/events/${event.id}`} className="hover:underline">
                    {event.name}
                  </Link>
                </h3>
                <p className="mt-1.5 text-xs">
                  <span className="chip text-white/80">{capitalise(event.category)}</span>
                </p>
              </div>
              <Link
                to={`/events/${event.id}`}
                aria-describedby={titleId}
                className="btn-light min-h-9 shrink-0 px-3 text-xs whitespace-nowrap"
              >
                Find tickets <span aria-hidden="true">→</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}

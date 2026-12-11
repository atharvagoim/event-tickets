import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/endpoints';
import { Dialog } from '../components/Dialog';
import { EmptyState, ErrorState, Loading } from '../components/states';
import { useSession } from '../features/auth/useSession';
import { BookingForm } from '../features/bookings/BookingForm';
import { Availability } from '../features/events/Availability';
import { EventArt } from '../features/events/EventArt';
import { HeroSearch } from '../features/home/HeroSearch';
import { EventGrid } from '../features/events/EventGrid';
import { capitalise, formatDate, formatMoney, hasStarted } from '../lib/format';
import { CATEGORIES } from '../lib/types';

function Welcome() {
  return (
    <section className="grid items-center gap-10 py-6 md:grid-cols-2 md:py-16">
      <div>
        <h1 className="text-5xl leading-[1.05] font-extrabold md:text-6xl">
          Nights worth leaving home for.
        </h1>
        <p className="text-muted mt-5 max-w-md text-lg">
          Concerts, conferences, theatre and match days. Sign in to see what’s on and reserve your
          seats.
        </p>
        <HeroSearch className="mt-8" />
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/register" className="btn-primary">
            Create an account
          </Link>
          <Link to="/login" className="btn-secondary">
            Sign in
          </Link>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        {(['concert', 'theatre', 'sports', 'festival'] as const).map((category, i) => (
          <EventArt
            key={category}
            seed={`welcome-${category}`}
            category={category}
            className={`h-44 w-full rounded-2xl ${i % 2 ? 'mt-6' : ''}`}
          />
        ))}
      </div>
    </section>
  );
}

function Discover() {
  const upcoming = useQuery({
    queryKey: ['events', 'home'],
    queryFn: () => api.upcomingEvents(7),
  });
  const [booking, setBooking] = useState(false);

  if (upcoming.isPending) return <Loading label="Finding events" />;
  if (upcoming.isError) {
    return <ErrorState error={upcoming.error} onRetry={() => void upcoming.refetch()} />;
  }
  const [next, ...rest] = upcoming.data.data;
  if (!next) {
    return (
      <EmptyState title="Nothing on the calendar yet">
        <p>New events will show up here.</p>
      </EmptyState>
    );
  }

  return (
    <>
      <section className="bg-ink text-paper grid overflow-hidden rounded-3xl md:grid-cols-5">
        <div className="p-8 md:col-span-2 md:p-10">
          <p className="text-sm font-bold tracking-widest uppercase opacity-70">Next up</p>
          <h1 className="mt-3 text-4xl font-extrabold">{next.name}</h1>
          <p className="mt-3 opacity-80">
            {next.venue}
            <br />
            {formatDate(next.eventDate)}
          </p>
          <p className="font-display mt-4 text-2xl font-bold">{formatMoney(next.ticketPrice)}</p>
          <div className="bg-card mt-3 inline-block rounded-full px-3 py-1">
            <Availability event={next} />
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              className="btn-primary"
              disabled={next.availableSeats === 0 || hasStarted(next.eventDate)}
              aria-label={`Book ${next.name}`}
              onClick={() => setBooking(true)}
            >
              Book
            </button>
            <Link to={`/events/${next.id}`} className="btn-secondary text-ink">
              See details
            </Link>
          </div>
        </div>
        <EventArt
          seed={next.eventCode}
          category={next.category}
          className="h-52 w-full md:col-span-3 md:h-full"
        />
      </section>

      <HeroSearch className="panel mt-6 p-5" />
      <nav aria-label="Categories" className="my-8 flex gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((category) => (
          <Link key={category} to={`/events?category=${category}`} className="btn-secondary">
            {capitalise(category)}
          </Link>
        ))}
      </nav>

      <div className="mb-5 flex items-end justify-between gap-4">
        <h2 className="text-2xl font-bold">Coming soon</h2>
        <Link to="/events" className="text-flame font-semibold hover:underline">
          Browse all events
        </Link>
      </div>
      <EventGrid events={rest} />
      {booking && (
        <Dialog title={next.name} onClose={() => setBooking(false)}>
          <BookingForm key={next.id} event={next} />
        </Dialog>
      )}
    </>
  );
}

export function HomePage() {
  return useSession() ? <Discover /> : <Welcome />;
}

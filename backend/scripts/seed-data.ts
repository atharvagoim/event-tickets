import type { events } from '../src/db/schema.js';

type SeedEvent = Omit<typeof events.$inferInsert, 'availableSeats' | 'eventDate'> & {
  daysAhead: number;
};

const catalogue: SeedEvent[] = [
  {
    eventCode: 'CON-MONSOON',
    name: 'Monsoon Sessions Live',
    venue: 'Phoenix Arena, Pune',
    category: 'concert',
    daysAhead: 12,
    ticketPrice: '1499.00',
    totalSeats: 400,
    description:
      'An evening of indie and fusion sets from four bands, with an open-air second stage.',
  },
  {
    eventCode: 'CNF-CRAFT',
    name: 'Software Craft Summit',
    venue: 'Convention Centre, Bengaluru',
    category: 'conference',
    daysAhead: 26,
    ticketPrice: '2999.00',
    totalSeats: 9,
    description:
      'Two tracks on test-driven development, design and delivery, run by practitioners.',
  },
  {
    eventCode: 'SPT-DERBY',
    name: 'City Football Derby',
    venue: 'Balewadi Stadium, Pune',
    category: 'sports',
    daysAhead: 8,
    ticketPrice: '350.00',
    totalSeats: 5000,
    description: 'The season’s local rivalry under floodlights.',
  },
  {
    eventCode: 'THR-LANTERN',
    name: 'The Lantern Keeper',
    venue: 'Prithvi Theatre, Mumbai',
    category: 'theatre',
    daysAhead: 19,
    ticketPrice: '800.00',
    totalSeats: 2,
    description: 'A two-act play about a lighthouse family and the letters they never sent.',
  },
  {
    eventCode: 'COM-OPENMIC',
    name: 'Friday Night Stand-up',
    venue: 'The Habitat, Mumbai',
    category: 'comedy',
    daysAhead: 5,
    ticketPrice: '499.00',
    totalSeats: 120,
    description: 'Six comics, ten minutes each, one very patient host.',
  },
  {
    eventCode: 'FST-FOODLIGHT',
    name: 'Foodlight Street Festival',
    venue: 'Riverside Grounds, Ahmedabad',
    category: 'festival',
    daysAhead: 33,
    ticketPrice: '0.00',
    totalSeats: 3000,
    description: 'Free entry: regional food stalls, craft market and live percussion.',
  },
  {
    eventCode: 'WRK-CLAY',
    name: 'Wheel Throwing for Beginners',
    venue: 'Mitti Studio, Nashik',
    category: 'workshop',
    daysAhead: 15,
    ticketPrice: '1800.00',
    totalSeats: 14,
    description: 'A hands-on pottery morning. Clay, tools and firing included.',
  },
];

/** Development sample events, dated relative to now so they are always upcoming. */
export function seedEvents(now = new Date()): (typeof events.$inferInsert)[] {
  return catalogue.map(({ daysAhead, ...event }) => {
    const eventDate = new Date(now.getTime() + daysAhead * 86_400_000);
    eventDate.setUTCHours(13, 30, 0, 0);
    // Every seat starts unsold, so inventory always agrees with the booking records.
    return { ...event, eventDate, availableSeats: event.totalSeats };
  });
}

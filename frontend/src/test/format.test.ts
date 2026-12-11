import { describe, expect, it } from 'vitest';
import { cityOf, weekday } from '../lib/format';

describe('weekday', () => {
  it('gives the short weekday in the viewer’s time zone', () => {
    // Midday UTC is the same calendar day everywhere from UTC-11 to UTC+11.
    expect(weekday('2027-03-20T12:00:00.000Z')).toBe('Sat');
    expect(weekday('2027-03-21T12:00:00.000Z')).toBe('Sun');
  });
});

describe('cityOf', () => {
  it('takes the city from the end of "venue, city"', () => {
    expect(cityOf('Wankhede Stadium, Mumbai')).toBe('Mumbai');
  });

  it('uses the last part when the venue itself contains commas', () => {
    expect(cityOf('Hall A, Convention Centre, Bengaluru')).toBe('Bengaluru');
  });

  it('falls back to the whole text when there is no comma', () => {
    expect(cityOf('Online')).toBe('Online');
  });

  it('ignores stray spaces and trailing commas', () => {
    expect(cityOf('  Prithvi Theatre ,  Mumbai , ')).toBe('Mumbai');
  });
});

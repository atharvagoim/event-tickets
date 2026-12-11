import { z } from 'zod';
import type { EventPayload } from '../../api/endpoints';
import { CATEGORIES } from '../../lib/types';

/** Form-level checks for quick feedback; the API validates everything again. */
export const eventFormSchema = z.object({
  eventCode: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9-]{3,32}$/, 'Use 3-32 letters, digits or hyphens'),
  name: z.string().trim().min(3, 'Use at least 3 characters').max(150),
  venue: z.string().trim().min(2, 'Enter the venue').max(150),
  category: z.enum(CATEGORIES),
  description: z.string().max(2000),
  eventDate: z.string().min(1, 'Choose a date and time'),
  ticketPrice: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Enter an amount such as 499 or 499.50'),
  totalSeats: z.string(),
});
export type EventFormValues = z.infer<typeof eventFormSchema>;

export const createFormSchema = eventFormSchema.extend({
  totalSeats: z.string().regex(/^[1-9]\d*$/, 'Enter a whole number of at least 1'),
});

export function toPayload({
  totalSeats: _totalSeats,
  eventDate,
  ...values
}: EventFormValues): EventPayload {
  return { ...values, eventDate: new Date(eventDate).toISOString() };
}

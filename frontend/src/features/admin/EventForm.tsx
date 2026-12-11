import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { ApiError } from '../../api/client';
import { Field } from '../../components/Field';
import { Notice } from '../../components/states';
import { capitalise, toLocalInput } from '../../lib/format';
import { CATEGORIES, type EventDetails } from '../../lib/types';
import { createFormSchema, eventFormSchema, type EventFormValues } from './event-form.schema';

export function EventForm({
  event,
  onSubmit,
  error,
  saving,
}: {
  /** Present when editing. Seats are then managed from the dashboard. */
  event?: EventDetails;
  onSubmit: (values: EventFormValues) => void;
  error: Error | null;
  saving: boolean;
}) {
  const form = useForm<EventFormValues>({
    resolver: zodResolver(event ? eventFormSchema : createFormSchema),
    defaultValues: {
      eventCode: event?.eventCode ?? '',
      name: event?.name ?? '',
      venue: event?.venue ?? '',
      category: event?.category ?? 'concert',
      description: event?.description ?? '',
      eventDate: event ? toLocalInput(event.eventDate) : '',
      ticketPrice: event?.ticketPrice ?? '',
      totalSeats: event ? String(event.totalSeats) : '',
    },
  });
  const { errors } = form.formState;
  const serverErrors = error instanceof ApiError ? error.fieldErrors : [];

  return (
    <form noValidate className="panel grid gap-4 p-6" onSubmit={form.handleSubmit(onSubmit)}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Event name" error={errors.name?.message}>
          <input className="input" {...form.register('name')} />
        </Field>
        <Field label="Event code" error={errors.eventCode?.message}>
          <input className="input uppercase" {...form.register('eventCode')} />
        </Field>
        <Field label="Venue" error={errors.venue?.message}>
          <input className="input" {...form.register('venue')} />
        </Field>
        <Field label="Category" error={errors.category?.message}>
          <select className="input" {...form.register('category')}>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {capitalise(category)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Date and time" error={errors.eventDate?.message}>
          <input className="input" type="datetime-local" {...form.register('eventDate')} />
        </Field>
        <Field label="Ticket price (₹)" error={errors.ticketPrice?.message}>
          <input className="input" inputMode="decimal" {...form.register('ticketPrice')} />
        </Field>
        {!event && (
          <Field label="Total seats" error={errors.totalSeats?.message}>
            <input className="input" inputMode="numeric" {...form.register('totalSeats')} />
          </Field>
        )}
      </div>
      <Field label="Description" error={errors.description?.message}>
        <textarea className="input py-2.5" rows={4} {...form.register('description')} />
      </Field>
      {error && (
        <Notice tone="error">
          {serverErrors.length
            ? serverErrors.map((e) => `${e.field}: ${e.message}`).join('. ')
            : error.message}
        </Notice>
      )}
      <div className="flex justify-end gap-3">
        <Link to="/admin" className="btn-secondary">
          Back
        </Link>
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? 'Saving…' : event ? 'Save changes' : 'Create event'}
        </button>
      </div>
    </form>
  );
}

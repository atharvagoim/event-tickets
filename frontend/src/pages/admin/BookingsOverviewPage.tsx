import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../../api/endpoints';
import { Pagination } from '../../components/Pagination';
import { EmptyState, ErrorState, Loading } from '../../components/states';
import { formatDate, formatMoney } from '../../lib/format';
import { AdminNav } from './AdminNav';

export function BookingsOverviewPage() {
  const [page, setPage] = useState(1);
  const bookings = useQuery({
    queryKey: ['bookings', 'admin', page],
    queryFn: () => api.adminBookings(page),
  });

  return (
    <section>
      <h1 className="mb-4 text-3xl font-extrabold">Admin dashboard</h1>
      <AdminNav />
      {bookings.isPending ? (
        <Loading label="Loading bookings" />
      ) : bookings.isError ? (
        <ErrorState error={bookings.error} onRetry={() => void bookings.refetch()} />
      ) : bookings.data.data.length === 0 ? (
        <EmptyState title="No bookings yet" />
      ) : (
        <>
          <div className="panel overflow-x-auto">
            <table className="w-full min-w-[44rem] text-left text-sm">
              <thead className="text-muted border-line border-b">
                <tr>
                  {['Customer', 'Event', 'Tickets', 'Total', 'Booked', 'Status'].map((heading) => (
                    <th key={heading} scope="col" className="px-4 py-3 font-semibold">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-line divide-y">
                {bookings.data.data.map((booking) => (
                  <tr key={booking.id}>
                    <td className="px-4 py-3">
                      {booking.customer?.name}
                      <span className="text-muted block">{booking.customer?.email}</span>
                    </td>
                    <td className="px-4 py-3">{booking.event.name}</td>
                    <td className="px-4 py-3">{booking.tickets}</td>
                    <td className="px-4 py-3">{formatMoney(booking.totalPrice)}</td>
                    <td className="px-4 py-3">{formatDate(booking.bookedAt)}</td>
                    <td className="px-4 py-3 font-semibold capitalize">{booking.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination meta={bookings.data.meta} onChange={setPage} />
        </>
      )}
    </section>
  );
}

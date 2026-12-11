import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { api } from '../api/endpoints';
import { Pagination } from '../components/Pagination';
import { EmptyState, ErrorState, Loading } from '../components/states';
import { AskAi } from '../features/events/AskAi';
import { EventGrid } from '../features/events/EventGrid';
import { readFilters, toSearchParams, type Filters } from '../features/events/filters';
import { SearchFilters } from '../features/events/SearchFilters';

export function EventsPage() {
  const [params, setParams] = useSearchParams();
  const filters = readFilters(params);
  const page = Number(params.get('page')) || 1;
  const search = { ...toSearchParams(filters), page: String(page) };

  const events = useQuery({
    queryKey: ['events', search],
    queryFn: () => api.searchEvents(search),
    placeholderData: keepPreviousData,
  });

  const apply = (next: Filters) =>
    setParams(Object.fromEntries(Object.entries(next).filter(([, value]) => value)));

  return (
    <>
      <h1 className="mb-6 text-3xl font-extrabold">Upcoming events</h1>
      <AskAi onFilters={apply} />
      {/* Remount when the URL changes elsewhere (category links, back button). */}
      <SearchFilters key={JSON.stringify(filters)} value={filters} onApply={apply} />

      {events.isPending ? (
        <Loading label="Searching" />
      ) : events.isError ? (
        <ErrorState error={events.error} onRetry={() => void events.refetch()} />
      ) : events.data.data.length === 0 ? (
        <EmptyState title="No events match">
          <p>Try widening the dates or price range.</p>
        </EmptyState>
      ) : (
        <>
          <p className="text-muted mb-4 text-sm" aria-live="polite">
            {events.data.meta.total} event{events.data.meta.total === 1 ? '' : 's'}
          </p>
          <EventGrid events={events.data.data} />
          <Pagination
            meta={events.data.meta}
            onChange={(next) =>
              setParams((current) => {
                current.set('page', String(next));
                return current;
              })
            }
          />
        </>
      )}
    </>
  );
}

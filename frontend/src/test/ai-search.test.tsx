import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { anEvent, mockApi, page, renderApp, signIn } from './utils';

const interpret = 'POST /api/events/interpret-search';
const search = 'GET /api/events/search';

describe('asking for events in plain English', () => {
  it('turns the question into filters and runs the normal search', async () => {
    signIn();
    const calls = mockApi({
      [search]: page([anEvent({ name: 'Laugh Riot' })]),
      [interpret]: { body: { data: { filters: { category: 'comedy', maxPrice: '1000.00' } } } },
    });
    const user = renderApp('/events');
    await screen.findByText('Laugh Riot');

    await user.type(screen.getByLabelText('Ask in plain English'), 'cheap comedy under 1000');
    await user.click(screen.getByRole('button', { name: 'Ask AI' }));

    await screen.findByText(/understood your question/i);
    const asked = calls.find((c) => c.path.startsWith('/api/events/interpret-search'))!;
    expect(asked.body).toEqual({ query: 'cheap comedy under 1000' });
    await waitFor(() => expect(screen.getByLabelText('Category')).toHaveValue('comedy'));
    expect(screen.getByLabelText('Max price (₹)')).toHaveValue(1000);
    await waitFor(() => {
      const lastSearch = calls.filter((c) => c.path.startsWith('/api/events/search')).at(-1)!;
      expect(lastSearch.path).toContain('category=comedy');
      expect(lastSearch.path).toContain('maxPrice=1000.00');
    });
  });

  it('replaces filters that were set before', async () => {
    signIn();
    const calls = mockApi({
      [search]: page([anEvent()]),
      [interpret]: { body: { data: { filters: { venue: 'Blue Hall' } } } },
    });
    const user = renderApp('/events?category=sports&minPrice=50');
    await screen.findByText('Jazz Night');
    await user.type(screen.getByLabelText('Ask in plain English'), 'anything at Blue Hall');
    await user.click(screen.getByRole('button', { name: 'Ask AI' }));
    await screen.findByText(/understood your question/i);

    await waitFor(() => {
      const lastSearch = calls.filter((c) => c.path.startsWith('/api/events/search')).at(-1)!;
      expect(lastSearch.path).toContain('venue=Blue+Hall');
      expect(lastSearch.path).not.toContain('category');
      expect(lastSearch.path).not.toContain('minPrice');
    });
  });

  it('says so when it found nothing to filter on', async () => {
    signIn();
    mockApi({
      [search]: page([anEvent()]),
      [interpret]: { body: { data: { filters: {} } } },
    });
    const user = renderApp('/events');
    await screen.findByText('Jazz Night');
    await user.type(screen.getByLabelText('Ask in plain English'), 'surprise me');
    await user.click(screen.getByRole('button', { name: 'Ask AI' }));
    expect(await screen.findByText(/could not find anything to filter/i)).toBeInTheDocument();
  });

  it('does nothing for an empty question', async () => {
    signIn();
    const calls = mockApi({ [search]: page([anEvent()]) });
    const user = renderApp('/events');
    await screen.findByText('Jazz Night');
    const before = calls.length;
    await user.click(screen.getByRole('button', { name: 'Ask AI' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/type a question/i);
    expect(calls).toHaveLength(before);
  });

  it('shows the server message and keeps the current results when AI fails', async () => {
    signIn();
    mockApi({
      [search]: page([anEvent()]),
      [interpret]: {
        status: 503,
        body: { error: { code: 'AI_NOT_CONFIGURED', message: 'AI features are not set up' } },
      },
    });
    const user = renderApp('/events');
    await screen.findByText('Jazz Night');
    await user.type(screen.getByLabelText('Ask in plain English'), 'comedy');
    await user.click(screen.getByRole('button', { name: 'Ask AI' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('AI features are not set up');
    expect(screen.getByText('Jazz Night')).toBeInTheDocument();
  });
});

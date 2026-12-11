import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { anEvent, mockApi, page, renderApp, signIn } from './utils';

const home = {
  'GET /api/events': page([anEvent(), anEvent({ id: 'e2', name: 'Stand-up Night' })]),
};
const search = 'GET /api/events/search';

describe('home page search', () => {
  it('takes a signed-in visitor to the events page with their filters applied', async () => {
    signIn();
    const calls = mockApi({ ...home, [search]: page([anEvent()]) });
    const user = renderApp('/');
    const hero = within(await screen.findByRole('search', { name: 'Find events' }));

    await user.type(hero.getByLabelText('Event name'), 'jazz');
    await user.selectOptions(hero.getByLabelText('Category'), 'comedy');
    await user.click(hero.getByRole('button', { name: 'Search' }));

    expect(await screen.findByRole('heading', { name: 'Upcoming events' })).toBeInTheDocument();
    const request = calls.filter((c) => c.path.startsWith('/api/events/search')).at(-1)!;
    expect(request.path).toContain('name=jazz');
    expect(request.path).toContain('category=comedy');
    expect(screen.getByLabelText('Event name')).toHaveValue('jazz');
  });

  it('browses everything when the search is left empty', async () => {
    signIn();
    const calls = mockApi({ ...home, [search]: page([anEvent()]) });
    const user = renderApp('/');
    const hero = within(await screen.findByRole('search', { name: 'Find events' }));
    await user.click(hero.getByRole('button', { name: 'Search' }));

    expect(await screen.findByRole('heading', { name: 'Upcoming events' })).toBeInTheDocument();
    const request = calls.filter((c) => c.path.startsWith('/api/events/search')).at(-1)!;
    expect(request.path).not.toContain('name=');
    expect(request.path).not.toContain('category=');
  });

  it('trims the text and ignores blanks', async () => {
    signIn();
    const calls = mockApi({ ...home, [search]: page([anEvent()]) });
    const user = renderApp('/');
    const hero = within(await screen.findByRole('search', { name: 'Find events' }));
    await user.type(hero.getByLabelText('Event name'), '   ');
    await user.click(hero.getByRole('button', { name: 'Search' }));
    await screen.findByRole('heading', { name: 'Upcoming events' });
    expect(calls.filter((c) => c.path.startsWith('/api/events/search')).at(-1)!.path).not.toContain(
      'name=',
    );
  });

  it('is there for visitors who are signed out, and asks them to sign in first', async () => {
    const calls = mockApi({});
    const user = renderApp('/');
    const hero = within(screen.getByRole('search', { name: 'Find events' }));
    await user.type(hero.getByLabelText('Event name'), 'jazz');
    await user.click(hero.getByRole('button', { name: 'Search' }));

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });
});

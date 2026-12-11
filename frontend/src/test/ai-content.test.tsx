import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { mockApi, renderApp, signIn } from './utils';

const generated = {
  description: 'An evening of live jazz at Blue Hall.',
  highlights: ['Live quartet', 'Standing area'],
  faqs: [{ question: 'Is there seating?', answer: 'Standing only.' }],
  promo: 'Jazz after dark. Book now.',
};
const endpoint = 'POST /api/admin/ai/event-content';

async function fillBasics(user: ReturnType<typeof renderApp>) {
  const { findByLabelText } = screen;
  await user.type(await findByLabelText('Event name'), 'Midnight Jazz Night');
  await user.type(screen.getByLabelText('Venue'), 'Blue Hall');
  await user.type(screen.getByLabelText('Date and time'), '2031-05-01T19:30');
}

describe('AI draft in the event form', () => {
  it('fills the description and shows highlights, FAQs and the promo line', async () => {
    signIn('admin');
    const calls = mockApi({ [endpoint]: { body: { data: generated } } });
    const user = renderApp('/admin/events/new');
    await fillBasics(user);

    await user.click(screen.getByRole('button', { name: 'Draft with AI' }));

    expect(await screen.findByLabelText('Description')).toHaveValue(generated.description);
    expect(screen.getByText('Live quartet')).toBeInTheDocument();
    expect(screen.getByText('Is there seating?')).toBeInTheDocument();
    expect(screen.getByText('Standing only.')).toBeInTheDocument();
    expect(screen.getByText('Jazz after dark. Book now.')).toBeInTheDocument();
    expect(calls).toHaveLength(1);
    expect(calls[0]!.body).toMatchObject({
      name: 'Midnight Jazz Night',
      venue: 'Blue Hall',
      category: 'concert',
      eventDate: new Date('2031-05-01T19:30').toISOString(),
    });
  });

  it('does not save anything by itself', async () => {
    signIn('admin');
    const calls = mockApi({ [endpoint]: { body: { data: generated } } });
    const user = renderApp('/admin/events/new');
    await fillBasics(user);
    await user.click(screen.getByRole('button', { name: 'Draft with AI' }));
    await screen.findByText('Live quartet');
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([endpoint]);
  });

  it('asks for the basics first and makes no request', async () => {
    signIn('admin');
    const calls = mockApi({});
    const user = renderApp('/admin/events/new');
    await user.click(await screen.findByRole('button', { name: 'Draft with AI' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/name, venue and date/i);
    expect(calls).toHaveLength(0);
  });

  it('shows the server message and keeps the description when AI is unavailable', async () => {
    signIn('admin');
    mockApi({
      [endpoint]: {
        status: 503,
        body: { error: { code: 'AI_NOT_CONFIGURED', message: 'AI features are not set up' } },
      },
    });
    const user = renderApp('/admin/events/new');
    await fillBasics(user);
    await user.type(screen.getByLabelText('Description'), 'My own words');
    await user.click(screen.getByRole('button', { name: 'Draft with AI' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('AI features are not set up');
    expect(screen.getByLabelText('Description')).toHaveValue('My own words');
  });
});

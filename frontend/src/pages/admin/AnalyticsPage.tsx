import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, type AnalyticsAnswer } from '../../api/endpoints';
import { Field } from '../../components/Field';
import { Notice } from '../../components/states';
import { AdminNav } from './AdminNav';

/** Which period the report covered. Occupancy looks at upcoming events, so it has no range. */
function describePeriod({ intent, from, to }: AnalyticsAnswer['query']) {
  if (intent === 'occupancy_by_event') return 'upcoming events';
  if (from && to) return `${from} to ${to}`;
  if (from) return `from ${from} onwards`;
  if (to) return `up to ${to}`;
  return 'all time';
}

function Answer({ answer }: { answer: AnalyticsAnswer }) {
  return (
    <section aria-label="Answer" className="mt-6 space-y-3">
      <p className="text-muted text-sm">
        Report used: {answer.title}, {describePeriod(answer.query)}
      </p>
      {answer.rows.length === 0 ? (
        <Notice tone="success">No data for that question and period.</Notice>
      ) : (
        <div className="panel overflow-x-auto">
          <table aria-label={answer.title} className="w-full text-left text-sm">
            <thead className="text-muted border-line border-b">
              <tr>
                {answer.columns.map((column) => (
                  <th key={column.key} className="px-4 py-3 font-semibold">
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {answer.rows.map((row, index) => (
                <tr key={index} className="border-line border-b last:border-0">
                  {answer.columns.map((column) => (
                    <td key={column.key} className="px-4 py-3">
                      {String(row[column.key] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-muted text-xs">
        The AI chose the report; the figures come straight from the database.
      </p>
    </section>
  );
}

export function AnalyticsPage() {
  const [question, setQuestion] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const analytics = useMutation({ mutationFn: api.askAnalytics });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!question.trim()) {
      setProblem('Type a question first, for example “Which event earned the most this month?”.');
      return;
    }
    setProblem(null);
    analytics.mutate(question.trim());
  }

  return (
    <section>
      <h1 className="mb-4 text-3xl font-extrabold">Admin dashboard</h1>
      <AdminNav />
      <form onSubmit={submit} className="panel grid gap-4 p-6">
        <Field label="Ask about your business">
          <input
            className="input"
            maxLength={300}
            placeholder="e.g. Which event earned the most this month?"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />
        </Field>
        {(problem || analytics.isError) && (
          <Notice tone="error">{problem ?? analytics.error?.message}</Notice>
        )}
        <div className="flex justify-end">
          <button type="submit" className="btn-primary" disabled={analytics.isPending}>
            {analytics.isPending ? 'Working…' : 'Ask'}
          </button>
        </div>
      </form>
      {analytics.isSuccess && <Answer answer={analytics.data} />}
    </section>
  );
}

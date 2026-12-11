import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { api } from '../api/endpoints';
import { Field } from '../components/Field';
import { Notice } from '../components/states';

export function SupportPage() {
  const [question, setQuestion] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const support = useMutation({ mutationFn: api.askSupport });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!question.trim()) {
      setProblem('Type a question first, for example “Can I cancel my booking?”.');
      return;
    }
    setProblem(null);
    support.mutate(question.trim());
  }

  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="mb-2 text-3xl font-extrabold">Help</h1>
      <p className="text-muted mb-6">
        Ask about your bookings or our booking rules. Answers come from your own bookings and the
        published policies. This assistant cannot change or cancel anything: to cancel, use{' '}
        <Link to="/bookings" className="underline">
          My bookings
        </Link>
        .
      </p>

      <form onSubmit={submit} className="panel grid gap-4 p-6">
        <Field label="Your question">
          <textarea
            className="input py-2.5"
            rows={3}
            maxLength={500}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />
        </Field>
        {(problem || support.isError) && (
          <Notice tone="error">{problem ?? support.error?.message}</Notice>
        )}
        <div className="flex justify-end">
          <button type="submit" className="btn-primary" disabled={support.isPending}>
            {support.isPending ? 'Thinking…' : 'Ask'}
          </button>
        </div>
      </form>

      {support.isSuccess && (
        <section aria-label="Answer" className="panel mt-6 p-6">
          <p className="whitespace-pre-line">{support.data.answer}</p>
          <p className="text-muted mt-4 text-xs">
            AI-generated from your bookings and our policies. Check My bookings for the final word.
          </p>
        </section>
      )}
    </section>
  );
}

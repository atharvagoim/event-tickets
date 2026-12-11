import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api } from '../../api/endpoints';
import { Field } from '../../components/Field';
import { Notice } from '../../components/states';
import { FILTER_KEYS, type Filters } from './filters';

/**
 * Turns a plain-English question into the usual search filters. The AI only fills the filters;
 * the results come from the normal search, so they are always real, upcoming events.
 */
export function AskAi({ onFilters }: { onFilters: (filters: Filters) => void }) {
  const [question, setQuestion] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const interpret = useMutation({
    mutationFn: api.interpretSearch,
    onSuccess: ({ filters }) =>
      onFilters(Object.fromEntries(FILTER_KEYS.map((key) => [key, filters[key] ?? ''])) as Filters),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!question.trim()) {
      setProblem('Type a question first, for example “comedy this weekend under ₹1,000”.');
      return;
    }
    setProblem(null);
    interpret.mutate(question.trim());
  }

  const found = interpret.data ? Object.keys(interpret.data.filters).length : 0;

  return (
    <form onSubmit={submit} className="panel mb-4 grid gap-3 p-5">
      <Field label="Ask in plain English">
        <input
          className="input"
          maxLength={300}
          placeholder="e.g. comedy this weekend under ₹1,000"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
        />
      </Field>
      {(problem || interpret.isError) && (
        <Notice tone="error">{problem ?? interpret.error?.message}</Notice>
      )}
      {interpret.isSuccess && (
        <Notice tone="success">
          {found
            ? 'I understood your question and set the filters below. Adjust them if needed.'
            : 'I could not find anything to filter on. Try mentioning a category, date or price.'}
        </Notice>
      )}
      <div className="flex justify-end">
        <button type="submit" className="btn-secondary" disabled={interpret.isPending}>
          {interpret.isPending ? 'Thinking…' : 'Ask AI'}
        </button>
      </div>
    </form>
  );
}

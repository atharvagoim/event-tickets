import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { capitalise } from '../../lib/format';
import { CATEGORIES } from '../../lib/types';

/**
 * Sends the visitor to the events page with their filters in the URL. Visitors who are signed out
 * are asked to sign in first and come back to the same search.
 */
export function HeroSearch({ className = '' }: { className?: string }) {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');

  function submit(e: FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (name.trim()) params.set('name', name.trim());
    if (category) params.set('category', category);
    const query = params.toString();
    void navigate(query ? `/events?${query}` : '/events');
  }

  return (
    <form
      role="search"
      aria-label="Find events"
      onSubmit={submit}
      className={`grid gap-3 sm:grid-cols-[1fr_12rem_auto] sm:items-end ${className}`}
    >
      <div>
        <label htmlFor="hero-name" className="mb-1.5 block text-sm font-semibold">
          Event name
        </label>
        <input
          id="hero-name"
          className="input"
          placeholder="Search by event"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <div>
        <label htmlFor="hero-category" className="mb-1.5 block text-sm font-semibold">
          Category
        </label>
        <select
          id="hero-category"
          className="input"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">All categories</option>
          {CATEGORIES.map((value) => (
            <option key={value} value={value}>
              {capitalise(value)}
            </option>
          ))}
        </select>
      </div>
      <button type="submit" className="btn-primary">
        Search
      </button>
    </form>
  );
}

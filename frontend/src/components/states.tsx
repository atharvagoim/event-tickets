import type { ReactNode } from 'react';

export function Loading({ label = 'Loading' }: { label?: string }) {
  return (
    <div role="status" className="text-muted flex justify-center py-16">
      <span className="animate-pulse">{label}…</span>
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  return (
    <div role="alert" className="panel mx-auto max-w-md p-8 text-center">
      <h2 className="text-xl font-bold">Something went wrong</h2>
      <p className="text-muted mt-2">{error.message}</p>
      {onRetry && (
        <button type="button" className="btn-secondary mt-5" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="border-line rounded-2xl border-2 border-dashed px-6 py-14 text-center">
      <h2 className="text-xl font-bold">{title}</h2>
      <div className="text-muted mt-2 flex flex-col items-center gap-4">{children}</div>
    </div>
  );
}

export function Notice({ tone, children }: { tone: 'success' | 'error'; children: ReactNode }) {
  const styles =
    tone === 'success'
      ? 'border-moss/30 bg-moss/10 text-moss'
      : 'border-flame/30 bg-flame/10 text-flame-dark';
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={`rounded-xl border px-4 py-3 text-sm font-medium ${styles}`}
    >
      {children}
    </p>
  );
}

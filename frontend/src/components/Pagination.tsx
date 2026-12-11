export function Pagination({
  meta,
  onChange,
}: {
  meta: { page: number; limit: number; total: number };
  onChange: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(meta.total / meta.limit));
  if (pages === 1 && meta.page === 1) return null;
  return (
    <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-4">
      <button
        type="button"
        className="btn-secondary"
        disabled={meta.page <= 1}
        onClick={() => onChange(meta.page - 1)}
      >
        Previous
      </button>
      <span className="text-muted text-sm">
        Page {meta.page} of {pages}
      </span>
      <button
        type="button"
        className="btn-secondary"
        disabled={meta.page >= pages}
        onClick={() => onChange(meta.page + 1)}
      >
        Next
      </button>
    </nav>
  );
}

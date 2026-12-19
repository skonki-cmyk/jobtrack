export default function Pagination({ meta, onPage }) {
  if (meta.pages <= 1) {
    return <p className="pagination__summary">{meta.total} total</p>;
  }
  const first = (meta.page - 1) * meta.limit + 1;
  const last = Math.min(meta.page * meta.limit, meta.total);

  return (
    <nav className="pagination" aria-label="Pagination">
      <p className="pagination__summary">
        {first}-{last} of {meta.total}
      </p>
      <div className="pagination__buttons">
        <button
          type="button"
          className="btn btn--small"
          disabled={meta.page <= 1}
          onClick={() => onPage(meta.page - 1)}
        >
          Previous
        </button>
        <span className="pagination__page">
          Page {meta.page} of {meta.pages}
        </span>
        <button
          type="button"
          className="btn btn--small"
          disabled={meta.page >= meta.pages}
          onClick={() => onPage(meta.page + 1)}
        >
          Next
        </button>
      </div>
    </nav>
  );
}

import { PRIORITIES, SORT_OPTIONS, STATUSES, STATUS_LABELS } from '../constants.js';

export default function Filters({ filters, onChange, onReset, hasActiveFilters }) {
  return (
    <form className="filters" role="search" onSubmit={(e) => e.preventDefault()}>
      <label className="field field--grow">
        <span className="field__label">Search</span>
        <input
          type="search"
          placeholder="Company, role or location"
          value={filters.search}
          maxLength={100}
          onChange={(e) => onChange({ search: e.target.value })}
        />
      </label>

      <label className="field">
        <span className="field__label">Status</span>
        <select value={filters.status} onChange={(e) => onChange({ status: e.target.value })}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        <span className="field__label">Priority</span>
        <select value={filters.priority} onChange={(e) => onChange({ priority: e.target.value })}>
          <option value="">Any priority</option>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p[0].toUpperCase() + p.slice(1)}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        <span className="field__label">Sort by</span>
        <select value={filters.sort} onChange={(e) => onChange({ sort: e.target.value })}>
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>

      {hasActiveFilters && (
        <button type="button" className="btn btn--ghost" onClick={onReset}>
          Clear filters
        </button>
      )}
    </form>
  );
}

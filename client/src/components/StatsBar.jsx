import { STATUSES, STATUS_LABELS } from '../constants.js';

// Counter cards double as quick filters: click one to filter the list by that status.
export default function StatsBar({ stats, activeStatus, onSelect }) {
  return (
    <section className="stats" aria-label="Applications by status">
      <button
        type="button"
        className={`stat ${activeStatus === '' ? 'stat--active' : ''}`}
        onClick={() => onSelect('')}
        aria-pressed={activeStatus === ''}
      >
        <span className="stat__count">{stats.total}</span>
        <span className="stat__label">All</span>
      </button>
      {STATUSES.map((status) => (
        <button
          type="button"
          key={status}
          className={`stat stat--${status} ${activeStatus === status ? 'stat--active' : ''}`}
          onClick={() => onSelect(activeStatus === status ? '' : status)}
          aria-pressed={activeStatus === status}
        >
          <span className="stat__count">{stats.byStatus[status] ?? 0}</span>
          <span className="stat__label">{STATUS_LABELS[status]}</span>
        </button>
      ))}
    </section>
  );
}

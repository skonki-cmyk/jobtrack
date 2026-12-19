import { STATUSES, STATUS_LABELS } from '../constants.js';
import { formatDate } from '../utils/format.js';

export default function ApplicationList({ items, busyId, onStatusChange, onEdit, onDelete }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th scope="col">Company / Role</th>
            <th scope="col">Status</th>
            <th scope="col">Priority</th>
            <th scope="col">Applied</th>
            <th scope="col">Follow-up</th>
            <th scope="col" className="table__actions">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className={busyId === item.id ? 'is-busy' : ''}>
              <td data-label="Company / Role">
                <div className="cell-title">
                  {item.jobUrl ? (
                    <a href={item.jobUrl} target="_blank" rel="noopener noreferrer">
                      {item.company}
                    </a>
                  ) : (
                    item.company
                  )}
                </div>
                <div className="cell-sub">
                  {item.role}
                  {item.location && ` · ${item.location}`}
                </div>
                {item.notes && <div className="cell-notes">{item.notes}</div>}
              </td>
              <td data-label="Status">
                <select
                  className={`status-select status-select--${item.status}`}
                  value={item.status}
                  disabled={busyId === item.id}
                  aria-label={`Status for ${item.company}`}
                  onChange={(e) => onStatusChange(item, e.target.value)}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
              </td>
              <td data-label="Priority">
                <span className={`priority priority--${item.priority}`}>{item.priority}</span>
              </td>
              <td data-label="Applied">{formatDate(item.appliedDate)}</td>
              <td data-label="Follow-up">{formatDate(item.followUpDate)}</td>
              <td data-label="Actions" className="table__actions">
                <button type="button" className="btn btn--small" onClick={() => onEdit(item)}>
                  Edit
                </button>
                <button
                  type="button"
                  className="btn btn--small btn--danger"
                  onClick={() => onDelete(item)}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

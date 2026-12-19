import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api/client.js';
import useApplications from './hooks/useApplications.js';
import useDebouncedValue from './hooks/useDebouncedValue.js';
import StatsBar from './components/StatsBar.jsx';
import Filters from './components/Filters.jsx';
import ApplicationList from './components/ApplicationList.jsx';
import Pagination from './components/Pagination.jsx';
import ApplicationForm from './components/ApplicationForm.jsx';
import ConfirmDialog from './components/ConfirmDialog.jsx';

const DEFAULT_FILTERS = { search: '', status: '', priority: '', sort: 'createdAt:desc' };

export default function App() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [formTarget, setFormTarget] = useState(null); // null | 'new' | application
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [toast, setToast] = useState(null); // { type, text }
  const toastTimer = useRef();

  const debouncedSearch = useDebouncedValue(filters.search);
  const [sortBy, order] = filters.sort.split(':');

  const { items, meta, stats, loading, error, reload } = useApplications({
    search: debouncedSearch.trim(),
    status: filters.status,
    priority: filters.priority,
    sortBy,
    order,
    page,
    limit: 10,
  });

  const showToast = useCallback((text, type = 'success') => {
    clearTimeout(toastTimer.current);
    setToast({ text, type });
    toastTimer.current = setTimeout(() => setToast(null), 4000);
  }, []);
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  // Any filter change returns to page 1 so the user never lands on an empty page.
  const changeFilters = (patch) => {
    setFilters((f) => ({ ...f, ...patch }));
    setPage(1);
  };

  // If deletions leave the current page empty, step back one page.
  useEffect(() => {
    if (!loading && items.length === 0 && page > 1) setPage(page - 1);
  }, [loading, items.length, page]);

  async function handleSave(payload) {
    if (formTarget === 'new') {
      await api.create(payload);
      showToast('Application added');
    } else {
      await api.update(formTarget.id, payload);
      showToast('Application updated');
    }
    setFormTarget(null);
    reload();
  }

  async function handleStatusChange(item, status) {
    setBusyId(item.id);
    try {
      await api.update(item.id, { status });
      showToast(`${item.company} moved to ${status}`);
      reload();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete() {
    try {
      await api.remove(deleteTarget.id);
      showToast('Application deleted');
      reload();
    } catch (err) {
      showToast(err.message, 'error');
    }
    setDeleteTarget(null);
  }

  const hasActiveFilters = Boolean(filters.search || filters.status || filters.priority);
  const isEmpty = !loading && !error && items.length === 0;

  return (
    <div className="app">
      <header className="header">
        <div>
          <h1 className="header__title">JobTrack</h1>
          <p className="header__tagline">Every application, status and note in one place.</p>
        </div>
        <button type="button" className="btn btn--primary" onClick={() => setFormTarget('new')}>
          + Add application
        </button>
      </header>

      <main>
        <StatsBar
          stats={stats}
          activeStatus={filters.status}
          onSelect={(status) => changeFilters({ status })}
        />

        <Filters
          filters={filters}
          onChange={changeFilters}
          onReset={() => changeFilters(DEFAULT_FILTERS)}
          hasActiveFilters={hasActiveFilters}
        />

        {error && (
          <div className="banner banner--error" role="alert">
            <span>{error}</span>
            <button type="button" className="btn btn--small" onClick={reload}>
              Retry
            </button>
          </div>
        )}

        {loading && items.length === 0 && !error && <p className="state">Loading applications...</p>}

        {isEmpty && (
          <div className="state state--empty">
            {hasActiveFilters ? (
              <>
                <p>No applications match your filters.</p>
                <button type="button" className="btn" onClick={() => changeFilters(DEFAULT_FILTERS)}>
                  Clear filters
                </button>
              </>
            ) : (
              <>
                <p>You have not added any applications yet.</p>
                <button type="button" className="btn btn--primary" onClick={() => setFormTarget('new')}>
                  Add your first application
                </button>
              </>
            )}
          </div>
        )}

        {items.length > 0 && (
          <div className={loading ? 'is-refreshing' : ''} aria-busy={loading}>
            <ApplicationList
              items={items}
              busyId={busyId}
              onStatusChange={handleStatusChange}
              onEdit={setFormTarget}
              onDelete={setDeleteTarget}
            />
            <Pagination meta={meta} onPage={setPage} />
          </div>
        )}
      </main>

      {formTarget && (
        <ApplicationForm
          application={formTarget === 'new' ? null : formTarget}
          onSubmit={handleSave}
          onClose={() => setFormTarget(null)}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          application={deleteTarget}
          onConfirm={handleDelete}
          onClose={() => setDeleteTarget(null)}
        />
      )}

      {toast && (
        <div className={`toast toast--${toast.type}`} role="status" aria-live="polite">
          {toast.text}
        </div>
      )}
    </div>
  );
}

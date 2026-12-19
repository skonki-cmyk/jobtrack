import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client.js';

const EMPTY_STATS = { total: 0, byStatus: {} };

// Owns server state: the current page of applications, pagination meta and
// the status counters. Components only deal with props and callbacks.
export default function useApplications(params) {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, pages: 1, limit: 10 });
  const [stats, setStats] = useState(EMPTY_STATS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  // Serialising the params gives the effect a stable dependency.
  const paramsKey = JSON.stringify(params);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    Promise.all([api.list(JSON.parse(paramsKey), controller.signal), api.stats(controller.signal)])
      .then(([list, statsResponse]) => {
        setItems(list.data);
        setMeta(list.meta);
        setStats(statsResponse.data);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return; // a newer request replaced this one
        setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    // Cancelling stale requests prevents an older, slower response from
    // overwriting the results of a newer one (race condition).
    return () => controller.abort();
  }, [paramsKey, reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  return { items, meta, stats, loading, error, reload };
}

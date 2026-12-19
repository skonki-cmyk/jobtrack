export function formatDate(value) {
  if (!value) return '-';
  return new Date(value).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// <input type="date"> wants YYYY-MM-DD
export function toInputDate(value) {
  return value ? new Date(value).toISOString().slice(0, 10) : '';
}

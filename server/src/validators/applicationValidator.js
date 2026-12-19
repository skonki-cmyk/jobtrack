const { STATUSES, PRIORITIES, SORT_FIELDS, LIMITS, PAGINATION } = require('../constants');

// Pure functions: no Express, no Mongoose. That makes them trivial to unit test.
// Each returns { errors, value } where `errors` maps field -> message and
// `value` is a sanitised object containing only whitelisted, trimmed fields.

const LABELS = {
  company: 'Company',
  role: 'Role',
  location: 'Location',
  jobUrl: 'Job URL',
  notes: 'Notes',
  status: 'Status',
  priority: 'Priority',
  appliedDate: 'Applied date',
};

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const hasErrors = (errors) => Object.keys(errors).length > 0;
const isObjectId = (v) => typeof v === 'string' && /^[a-f\d]{24}$/i.test(v);
const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key) && obj[key] !== undefined;

function isHttpUrl(text) {
  try {
    const url = new URL(text);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

// `new Date('2024-02-31')` silently rolls over to March, so for date-only
// strings we check the value survives a round trip.
function parseDate(raw) {
  if (typeof raw !== 'string') return null;
  if (!/^\d{4}-\d{2}-\d{2}(T[\d:.]+(Z|[+-]\d{2}:\d{2})?)?$/.test(raw)) return null;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return null;
  if (raw.length === 10 && date.toISOString().slice(0, 10) !== raw) return null;
  const year = date.getUTCFullYear();
  if (year < 2000 || year > 2100) return null;
  return date;
}

/**
 * Validate the body of POST (full) and PATCH (partial) requests.
 * Unknown fields are ignored on purpose (mass-assignment protection).
 */
function validateApplicationInput(body, { partial = false } = {}) {
  const errors = {};
  const value = {};

  if (!isPlainObject(body)) {
    return { errors: { body: 'Request body must be a JSON object' }, value };
  }

  const text = (field, { required = false } = {}) => {
    if (!has(body, field)) {
      if (required && !partial) errors[field] = `${LABELS[field]} is required`;
      return;
    }
    const raw = body[field];
    if (raw === null && !required) {
      value[field] = '';
      return;
    }
    if (typeof raw !== 'string') {
      errors[field] = `${LABELS[field]} must be text`;
      return;
    }
    const trimmed = raw.trim();
    if (required && !trimmed) {
      errors[field] = `${LABELS[field]} is required`;
    } else if (trimmed.length > LIMITS[field]) {
      errors[field] = `${LABELS[field]} must be at most ${LIMITS[field]} characters`;
    } else {
      value[field] = trimmed;
    }
  };

  const choice = (field, allowed) => {
    if (!has(body, field)) return;
    const raw = body[field];
    if (typeof raw !== 'string' || !allowed.includes(raw)) {
      errors[field] = `${LABELS[field]} must be one of: ${allowed.join(', ')}`;
    } else {
      value[field] = raw;
    }
  };

  text('company', { required: true });
  text('role', { required: true });
  text('location');
  text('notes');
  text('jobUrl');
  if (value.jobUrl && !isHttpUrl(value.jobUrl)) {
    errors.jobUrl = 'Job URL must be a valid http(s) link';
    delete value.jobUrl;
  }
  choice('status', STATUSES);
  choice('priority', PRIORITIES);

  if (has(body, 'appliedDate')) {
    const raw = body.appliedDate;
    if (raw === null || raw === '') {
      value.appliedDate = null;
    } else {
      const date = parseDate(raw);
      if (date) value.appliedDate = date;
      else errors.appliedDate = 'Applied date must be a valid date (YYYY-MM-DD)';
    }
  }

    if (has(body, 'followUpDate')) {
    const raw = body.followUpDate;
    if (raw === null || raw === '') {
      value.followUpDate = null;
    } else {
      const date = parseDate(raw);
      if (date) value.followUpDate = date;
      else errors.followUpDate = 'Follow-up date must be a valid date (YYYY-MM-DD)';
    }
  }

  if (partial && !hasErrors(errors) && Object.keys(value).length === 0) {
    errors.body = 'Provide at least one valid field to update';
  }

  return { errors, value };
}

/**
 * Validate query-string parameters for GET /api/applications.
 * Every parameter must be a plain string: this blocks NoSQL operator
 * injection such as `?status[$ne]=applied` (qs parses that into an object).
 */
function validateListQuery(query = {}) {
  const errors = {};
  const value = {};

  const single = (name) => {
    const raw = query[name];
    if (raw === undefined) return undefined;
    if (typeof raw !== 'string') {
      errors[name] = `${name} must be a single text value`;
      return undefined;
    }
    return raw.trim();
  };

  const status = single('status');
  if (status) {
    if (STATUSES.includes(status)) value.status = status;
    else errors.status = `status must be one of: ${STATUSES.join(', ')}`;
  }

  const priority = single('priority');
  if (priority) {
    if (PRIORITIES.includes(priority)) value.priority = priority;
    else errors.priority = `priority must be one of: ${PRIORITIES.join(', ')}`;
  }

  const search = single('search');
  if (search) {
    if (search.length > LIMITS.search) {
      errors.search = `search must be at most ${LIMITS.search} characters`;
    } else {
      value.search = search;
    }
  }

  const sortBy = single('sortBy') || 'createdAt';
  if (SORT_FIELDS.includes(sortBy)) value.sortBy = sortBy;
  else errors.sortBy = `sortBy must be one of: ${SORT_FIELDS.join(', ')}`;

  const order = single('order') || 'desc';
  if (order === 'asc' || order === 'desc') value.order = order;
  else errors.order = 'order must be "asc" or "desc"';

  const integer = (name, fallback, min, max) => {
    const raw = single(name);
    if (raw === undefined || raw === '') return (value[name] = fallback);
    if (!/^\d+$/.test(raw) || Number(raw) < min || Number(raw) > max) {
      errors[name] = `${name} must be a whole number between ${min} and ${max}`;
      return undefined;
    }
    return (value[name] = Number(raw));
  };
  integer('page', 1, 1, 100000);
  integer('limit', PAGINATION.defaultLimit, 1, PAGINATION.maxLimit);

  return { errors, value };
}

module.exports = {
  validateApplicationInput,
  validateListQuery,
  isObjectId,
  hasErrors,
};

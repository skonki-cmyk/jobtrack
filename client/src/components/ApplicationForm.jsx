import { useState } from 'react';
import { PRIORITIES, STATUSES, STATUS_LABELS, LIMITS } from '../constants.js';
import { toInputDate } from '../utils/format.js';
import { validateForm } from '../utils/validate.js';
import { ApiError } from '../api/client.js';
import Modal from './Modal.jsx';

const EMPTY = {
  company: '',
  role: '',
  status: 'applied',
  priority: 'medium',
  location: '',
  jobUrl: '',
  appliedDate: '',
  notes: '',
  followUpDate: '',
};

const fromApplication = (a) => ({
  company: a.company,
  role: a.role,
  status: a.status,
  priority: a.priority,
  location: a.location || '',
  jobUrl: a.jobUrl || '',
  appliedDate: toInputDate(a.appliedDate),
  notes: a.notes || '',
  followUpDate: toInputDate(a.followUpDate),
});

// `onSubmit(payload)` must return a promise; it rejects with ApiError when the
// server refuses the data, and we map the per-field details back onto the form.
export default function ApplicationForm({ application, onSubmit, onClose }) {
  const editing = Boolean(application);
  const [values, setValues] = useState(editing ? fromApplication(application) : EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (field) => (e) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  async function handleSubmit(e) {
    e.preventDefault();
    const found = validateForm(values);
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      await onSubmit({
        ...values,
        company: values.company.trim(),
        role: values.role.trim(),
        // "" clears the date on the server; null is accepted there too
        appliedDate: values.appliedDate || null,
        followUpDate: values.followUpDate || null,
      });
    } catch (err) {
      if (err instanceof ApiError && err.details) setErrors(err.details);
      setFormError(err.message);
      setSaving(false);
    }
  }

  const field = (name, label, input, hint) => (
    <label className="field">
      <span className="field__label">{label}</span>
      {input}
      {hint && !errors[name] && <span className="field__hint">{hint}</span>}
      {errors[name] && (
        <span className="field__error" role="alert">
          {errors[name]}
        </span>
      )}
    </label>
  );

  return (
    <Modal title={editing ? 'Edit application' : 'Add application'} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="form">
        {formError && !Object.keys(errors).length && (
          <p className="banner banner--error" role="alert">
            {formError}
          </p>
        )}

        <div className="form__row">
          {field(
            'company',
            'Company *',
            <input value={values.company} onChange={set('company')} maxLength={LIMITS.company} autoFocus />
          )}
          {field(
            'role',
            'Role *',
            <input value={values.role} onChange={set('role')} maxLength={LIMITS.role} />
          )}
        </div>

        <div className="form__row">
          {field(
            'status',
            'Status',
            <select value={values.status} onChange={set('status')}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          )}
          {field(
            'priority',
            'Priority',
            <select value={values.priority} onChange={set('priority')}>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p[0].toUpperCase() + p.slice(1)}
                </option>
              ))}
            </select>
          )}
          {field(
            'appliedDate',
            'Applied on',
            <input type="date" value={values.appliedDate} onChange={set('appliedDate')} />
          )}
        </div>

        <div className="form__row">
          {field(
            'location',
            'Location',
            <input value={values.location} onChange={set('location')} maxLength={LIMITS.location} />
          )}
          {field(
            'jobUrl',
            'Job link',
            <input
              type="url"
              value={values.jobUrl}
              onChange={set('jobUrl')}
              placeholder="https://"
              maxLength={LIMITS.jobUrl}
            />
          )}
        </div>

        {field(
          'notes',
          'Notes',
          <textarea rows={3} value={values.notes} onChange={set('notes')} maxLength={LIMITS.notes} />,
          `${values.notes.length}/${LIMITS.notes}`
        )}

        <div className="form__row">
          {field(
            'followUpDate',
            'Follow-up date',
            <input type="date" value={values.followUpDate} onChange={set('followUpDate')} />
          )}
        </div>

        <div className="form__actions">
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? 'Saving...' : editing ? 'Save changes' : 'Add application'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

import { useState } from 'react';
import Modal from './Modal.jsx';

export default function ConfirmDialog({ application, onConfirm, onClose }) {
  const [working, setWorking] = useState(false);

  async function confirm() {
    setWorking(true);
    await onConfirm(); // parent closes the dialog and reports errors
    setWorking(false);
  }

  return (
    <Modal title="Delete application?" onClose={onClose}>
      <p>
        This permanently removes <strong>{application.role}</strong> at{' '}
        <strong>{application.company}</strong>. This cannot be undone.
      </p>
      <div className="form__actions">
        <button type="button" className="btn btn--ghost" onClick={onClose} disabled={working}>
          Cancel
        </button>
        <button type="button" className="btn btn--danger-solid" onClick={confirm} disabled={working}>
          {working ? 'Deleting...' : 'Delete'}
        </button>
      </div>
    </Modal>
  );
}

import { useEffect, useRef } from 'react';

// Minimal accessible dialog: Escape closes it, clicking the backdrop closes it,
// focus moves into the dialog on open and returns to the opener on close.
export default function Modal({ title, onClose, children }) {
  const dialogRef = useRef(null);

  // Keep the latest onClose in a ref so the effect below runs only once.
  // (Parents usually pass a new inline function on every render; depending on
  // it directly would re-run the effect and steal focus from the form inputs.)
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const opener = document.activeElement;
    const onKey = (e) => e.key === 'Escape' && onCloseRef.current();
    document.addEventListener('keydown', onKey);
    // Do not override an input that already grabbed focus via autoFocus.
    if (!dialogRef.current?.contains(document.activeElement)) dialogRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      opener?.focus?.();
    };
  }, []);

  return (
    <div className="backdrop" onMouseDown={(e) => e.target === e.currentTarget && onCloseRef.current()}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        tabIndex={-1}
        ref={dialogRef}
      >
        <h2 id="modal-title" className="modal__title">
          {title}
        </h2>
        {children}
      </div>
    </div>
  );
}

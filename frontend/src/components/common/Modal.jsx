import { useEffect } from 'react';

export default function Modal({
  open,
  onClose,
  title,
  headerClassName = 'bg-primary text-white',
  sizeClass = '',
  children,
  footer,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape' && onClose) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <>
      <div
        className="modal fade show d-block"
        tabIndex="-1"
        role="dialog"
        aria-modal="true"
        onClick={(e) => {
          if (e.target === e.currentTarget && onClose) onClose();
        }}
      >
        <div className={`modal-dialog modal-dialog-centered ${sizeClass}`}>
          <div className="modal-content rounded-4 border-0 shadow">
            {title !== undefined && (
              <div className={`modal-header ${headerClassName} rounded-top-4`}>
                <h5 className="modal-title fw-semibold mb-0">{title}</h5>
                {onClose && (
                  <button
                    type="button"
                    className={`btn-close ${headerClassName.includes('text-white') ? 'btn-close-white' : ''}`}
                    aria-label="Cerrar"
                    onClick={onClose}
                  />
                )}
              </div>
            )}
            <div className="modal-body">{children}</div>
            {footer && <div className="modal-footer">{footer}</div>}
          </div>
        </div>
      </div>
      <div className="modal-backdrop fade show" onClick={onClose} />
    </>
  );
}

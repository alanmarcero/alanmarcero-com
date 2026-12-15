import { useEffect, useRef } from 'react';

/**
 * Mobile-first slide-up bottom sheet that adapts into a centered dialog on desktop.
 * Uses native Escape / backdrop dismissal and locks background scroll while open.
 */
export default function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  headerActions,
  footer,
  className = '',
  children,
}) {
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="st-sheet-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className={`st-sheet ${className}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="st-sheet__handle" aria-hidden="true" />
        <header className="st-sheet__header">
          <div className="st-sheet__title-group">
            <h2 className="st-sheet__title">{title}</h2>
            {subtitle && <p className="st-sheet__subtitle">{subtitle}</p>}
          </div>
          <div className="st-sheet__actions">
            {headerActions}
            <button
              type="button"
              className="st-icon-btn"
              onClick={onClose}
              aria-label={`Close ${title}`}
            >
              ✕
            </button>
          </div>
        </header>
        <div className="st-sheet__body">{children}</div>
        {footer && <footer className="st-sheet__footer">{footer}</footer>}
      </div>
    </div>
  );
}

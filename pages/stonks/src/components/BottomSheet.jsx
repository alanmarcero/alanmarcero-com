import { useEffect, useRef, useState } from 'react';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

/**
 * Mobile-first slide-up bottom sheet that adapts into a centered dialog on desktop.
 * Supports Escape / backdrop dismissal, keyboard Tab focus trapping + focus restoration,
 * CSS overscroll containment (no body layout shift), and touch swipe-down-to-dismiss.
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
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const dragStartY = useRef(null);
  const [dragOffset, setDragOffset] = useState(0);

  useEffect(() => {
    if (!open) return undefined;
    const prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    // Move focus into the dialog once on open for keyboard & screen-reader users
    panelRef.current?.focus({ preventScroll: true });

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current?.();
        return;
      }
      if (e.key === 'Tab' && panelRef.current) {
        const focusables = [...panelRef.current.querySelectorAll(FOCUSABLE_SELECTOR)]
          .filter((el) => el.offsetParent !== null || el === document.activeElement);
        if (focusables.length === 0) {
          e.preventDefault();
          panelRef.current.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || document.activeElement === panelRef.current) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (prevFocus && document.contains(prevFocus)) {
        prevFocus.focus({ preventScroll: true });
      }
    };
  }, [open]);

  if (!open) return null;

  const handleTouchStart = (e) => {
    if (e.touches.length !== 1) return;
    dragStartY.current = e.touches[0].clientY;
    setDragOffset(0);
  };

  const handleTouchMove = (e) => {
    if (dragStartY.current === null) return;
    const delta = e.touches[0].clientY - dragStartY.current;
    if (delta > 0) setDragOffset(delta);
  };

  const handleTouchEnd = () => {
    if (dragStartY.current === null) return;
    const shouldClose = dragOffset >= 64;
    dragStartY.current = null;
    setDragOffset(0);
    if (shouldClose) onClose();
  };

  const dragStyle = dragOffset > 0
    ? {
      transform: `translateY(${dragOffset}px)`,
      opacity: Math.max(0.55, 1 - dragOffset / 320),
      transition: 'none',
    }
    : undefined;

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
        tabIndex={-1}
        className={`st-sheet ${className}`.trim()}
        style={dragStyle}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div
          className="st-sheet__drag-zone"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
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
        </div>
        <div className="st-sheet__body">{children}</div>
        {footer && <footer className="st-sheet__footer">{footer}</footer>}
      </div>
    </div>
  );
}

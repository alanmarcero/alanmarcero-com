import { useEffect, useRef, useState } from 'react';

/**
 * Mobile-first slide-up bottom sheet that adapts into a centered dialog on desktop.
 * Supports Escape / backdrop dismissal, focus management & restoration, and
 * touch swipe-down-to-dismiss on the drag handle / header.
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
    const prevOverflow = document.body.style.overflow;
    const prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = 'hidden';

    // Move focus into the dialog once on open for keyboard & screen-reader users
    panelRef.current?.focus({ preventScroll: true });

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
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
    ? { transform: `translateY(${dragOffset}px)`, transition: 'none' }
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

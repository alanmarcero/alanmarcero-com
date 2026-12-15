import { useEffect, useRef, useState } from 'react';
import BottomSheet from './BottomSheet';
import { ALL_SOURCE_IDS, SOURCE_GROUPS } from '../domain/universe';

const DOUBLE_TAP_WINDOW_MS = 220;

export default function SourcesSheet({
  open,
  onClose,
  activeSources,
  preSoloCount = 0,
  totalMatchedSymbols,
  onToggleSource,
  onSoloSource,
  onRestorePreSolo,
  onToggleGroup,
  onSelectAll,
  onClearAll,
  onResetDefault,
}) {
  const [soloTapMode, setSoloTapMode] = useState(false);
  const pendingTapRef = useRef({ id: null, timer: null });

  useEffect(() => () => {
    if (pendingTapRef.current.timer) {
      window.clearTimeout(pendingTapRef.current.timer);
    }
  }, []);

  const activeSet = new Set(activeSources);
  const allActive = activeSources.length === ALL_SOURCE_IDS.length;
  const noneActive = activeSources.length === 0;

  // Defer single-tap toggle briefly so a double-tap solos cleanly without mutating
  // the saved pre-solo selection (matching macOS Stonks Chip.handleTap).
  const handleSourceTap = (id) => {
    if (soloTapMode) {
      onSoloSource(id);
      return;
    }
    if (pendingTapRef.current.timer) {
      window.clearTimeout(pendingTapRef.current.timer);
      const prevId = pendingTapRef.current.id;
      pendingTapRef.current = { id: null, timer: null };
      if (prevId === id) {
        onSoloSource(id);
        return;
      }
      onToggleSource(prevId);
    }
    pendingTapRef.current = {
      id,
      timer: window.setTimeout(() => {
        pendingTapRef.current = { id: null, timer: null };
        onToggleSource(id);
      }, DOUBLE_TAP_WINDOW_MS),
    };
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Sources"
      subtitle={`${activeSources.length} of ${ALL_SOURCE_IDS.length} lists · ${totalMatchedSymbols} unique symbols`}
      footer={(
        <div className="st-sheet-footer-row">
          <button
            type="button"
            className={`st-chip st-chip--accent${soloTapMode ? ' st-chip--on' : ''}`}
            aria-pressed={soloTapMode}
            onClick={() => setSoloTapMode((v) => !v)}
            title="When enabled, a single tap solos that list"
          >
            Solo tap {soloTapMode ? 'ON' : 'OFF'}
          </button>
          <button type="button" className="st-btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      )}
    >
      <div className="st-bulk-bar">
        <button
          type="button"
          className={`st-chip${allActive ? ' st-chip--on' : ''}`}
          onClick={onSelectAll}
        >
          All
        </button>
        <button
          type="button"
          className={`st-chip${noneActive ? ' st-chip--on' : ''}`}
          onClick={onClearAll}
        >
          None
        </button>
        <button type="button" className="st-chip" onClick={onResetDefault}>
          Default
        </button>
        {preSoloCount > 0 && onRestorePreSolo && (
          <button
            type="button"
            className="st-chip st-chip--accent st-chip--on"
            onClick={onRestorePreSolo}
          >
            Restore ({preSoloCount})
          </button>
        )}
        <span className="st-bulk-bar__hint">
          {soloTapMode ? 'Tap any source to solo it' : 'Tap to toggle · double-tap to solo'}
        </span>
      </div>

      {SOURCE_GROUPS.map((group) => {
        const ids = group.sources.map((s) => s.id);
        const onCount = ids.filter((id) => activeSet.has(id)).length;
        const groupAllOn = onCount === ids.length;

        return (
          <div key={group.label} className="st-group-section">
            <div className="st-group-section__head">
              <h3>
                {group.label}{' '}
                <span className="st-group-section__count">
                  {onCount}/{ids.length}
                </span>
              </h3>
              <button
                type="button"
                className={`st-chip st-chip--sm${groupAllOn ? ' st-chip--on' : ''}`}
                onClick={() => onToggleGroup(ids)}
              >
                All
              </button>
            </div>
            <div className="st-chip-wrap">
              {group.sources.map((src) => {
                const isOn = activeSet.has(src.id);
                return (
                  <button
                    key={src.id}
                    type="button"
                    className={`st-chip${isOn ? ' st-chip--on' : ''}`}
                    aria-pressed={isOn}
                    onClick={() => handleSourceTap(src.id)}
                  >
                    {src.name}
                    <span className="st-chip__meta">{src.symbols.length}</span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </BottomSheet>
  );
}

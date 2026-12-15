import { useRef, useState } from 'react';
import BottomSheet from './BottomSheet';
import { ALL_SOURCE_IDS, SOURCE_GROUPS } from '../domain/universe';

export default function SourcesSheet({
  open,
  onClose,
  activeSources,
  totalMatchedSymbols,
  onToggleSource,
  onSoloSource,
  onToggleGroup,
  onSelectAll,
  onClearAll,
  onResetDefault,
}) {
  const [soloTapMode, setSoloTapMode] = useState(false);
  const lastTapRef = useRef({ id: null, time: 0 });
  const activeSet = new Set(activeSources);
  const allActive = activeSources.length === ALL_SOURCE_IDS.length;
  const noneActive = activeSources.length === 0;

  const handleSourceTap = (id) => {
    if (soloTapMode) {
      onSoloSource(id);
      return;
    }
    const now = Date.now();
    if (lastTapRef.current.id === id && now - lastTapRef.current.time < 280) {
      lastTapRef.current = { id: null, time: 0 };
      onSoloSource(id);
      return;
    }
    lastTapRef.current = { id, time: now };
    onToggleSource(id);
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

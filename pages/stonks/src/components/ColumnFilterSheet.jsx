import BottomSheet from './BottomSheet';
import { COLUMN_BY_ID } from '../domain/columns';
import { isColumnFilterActive } from '../domain/filterSort';

/**
 * Per-column filter sheet accessible from ANY of the 26 column headers (or from FiltersSheet).
 * Supports one-tap quick polarity/preset modes AND exact min/max numeric range (or text search).
 */
export default function ColumnFilterSheet({
  columnId,
  rule,
  sort,
  matchedCount,
  totalCount,
  onChangeRule,
  onClearRule,
  onSortColumn,
  onClose,
}) {
  const col = columnId ? COLUMN_BY_ID[columnId] : null;
  if (!col) return null;

  const currentRule = rule || {};
  const active = isColumnFilterActive(currentRule);
  const isSorted = sort?.columnId === col.id;

  const toggleQuickMode = (modeId) => {
    onChangeRule(col.id, (prev) => ({
      ...prev,
      mode: prev.mode === modeId ? undefined : modeId,
    }));
  };

  const setField = (field, value) => {
    onChangeRule(col.id, (prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  return (
    <BottomSheet
      open={Boolean(col)}
      onClose={onClose}
      title={`Filter: ${col.label}`}
      subtitle={`Showing ${matchedCount} of ${totalCount} symbols`}
      headerActions={active ? (
        <button
          type="button"
          className="st-btn-ghost st-btn-ghost--danger"
          onClick={() => onClearRule(col.id)}
        >
          Clear
        </button>
      ) : null}
      footer={(
        <div className="st-sheet-footer-row">
          <button
            type="button"
            className="st-btn-ghost"
            onClick={() => onSortColumn(col.id)}
          >
            Sort {col.label} {isSorted ? (sort.direction === 'asc' ? '▲ Asc' : '▼ Desc') : '⇅'}
          </button>
          <button type="button" className="st-btn-primary" onClick={onClose}>
            Done ({matchedCount})
          </button>
        </div>
      )}
    >
      {col.quickModes && col.quickModes.length > 0 && (
        <div className="st-form-block">
          <span className="st-field-label">Quick Filter</span>
          <div className="st-chip-wrap">
            {col.quickModes.map((m) => {
              const selected = currentRule.mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  className={`st-chip st-chip--${m.tone || 'accent'}${selected ? ' st-chip--on' : ''}`}
                  aria-pressed={selected}
                  onClick={() => toggleQuickMode(m.id)}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {col.type === 'text' ? (
        <div className="st-form-block">
          <label className="st-field-label" htmlFor="st-col-query">
            Ticker or Company Match (comma = exact)
          </label>
          <input
            id="st-col-query"
            type="text"
            className="st-input"
            value={currentRule.query || ''}
            onChange={(e) => setField('query', e.target.value)}
            placeholder="e.g. NVDA, MSFT, or semi"
            autoComplete="off"
            spellCheck={false}
          />
        </div>
      ) : (
        <div className="st-form-block">
          <span className="st-field-label">
            Custom Range {col.unit ? `(${col.unit})` : ''}
          </span>
          <div className="st-range-grid">
            <label className="st-range-field">
              <span>Min {col.unit ? `(${col.unit})` : ''}</span>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                className="st-input"
                value={currentRule.min ?? ''}
                onChange={(e) => setField('min', e.target.value)}
                placeholder="Any"
              />
            </label>
            <label className="st-range-field">
              <span>Max {col.unit ? `(${col.unit})` : ''}</span>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                className="st-input"
                value={currentRule.max ?? ''}
                onChange={(e) => setField('max', e.target.value)}
                placeholder="Any"
              />
            </label>
          </div>
          {col.type === 'cap' && (
            <p className="st-field-hint">Values in billions of dollars (e.g. 100 = $100B, 1000 = $1T).</p>
          )}
          {col.type === 'streak' && (
            <p className="st-field-hint">Signed periods since crossover: positive = above average, negative = below.</p>
          )}
        </div>
      )}
    </BottomSheet>
  );
}

import { useMemo } from 'react';
import BottomSheet from './BottomSheet';
import {
  COLUMN_BY_ID,
  MOVING_AVERAGE_CHIP_IDS,
  VS_SPY_CHIP_IDS,
} from '../domain/columns';
import { columnHasAnyFilter } from './TickerTable';

const CAP_MODE_TO_FLOOR = { cap100: 100, cap250: 250, cap500: 500 };
const PE_MODE_TO_BAND = { pe10to20: '10to20', pe10to30: '10to30', pe10plus: '10plus' };

function formatStatNumber(val, col) {
  if (val === null || val === undefined || !Number.isFinite(val)) return '--';
  if (col.type === 'cap') {
    return val >= 1000 ? `$${(val / 1000).toFixed(1)}T` : `$${Math.round(val)}B`;
  }
  if (col.type === 'days' || col.type === 'streak') return `${Math.round(val)}`;
  if (col.type === 'ratio' || col.type === 'rsi') return val.toFixed(1);
  return `${val >= 0 ? '+' : ''}${val.toFixed(1)}%`;
}

/**
 * Per-column filter sheet accessible from ANY of the 27 column headers (or from FiltersSheet).
 * Unified with quick preset filters (cap floor, P/E band, symbol type/pins, MA tri-state, vs SPY)
 * so preset chips and column headers stay 100% in sync.
 */
export default function ColumnFilterSheet({
  columnId,
  filters,
  sort,
  sourceSymbols = [],
  quotes = {},
  matchedCount,
  totalCount,
  onChangeRule,
  onClearColumnAll,
  onToggleType,
  onTogglePinnedOnly,
  onSetCapFloor,
  onSetPeBand,
  onSetMaState,
  onSetSpyState,
  onSortColumn,
  onClose,
}) {
  const col = columnId ? COLUMN_BY_ID[columnId] : null;

  const colStats = useMemo(() => {
    if (!col || col.type === 'text' || sourceSymbols.length === 0) return null;
    const vals = [];
    for (const sym of sourceSymbols) {
      const v = col.getValue(quotes[sym], sym);
      if (typeof v === 'number' && Number.isFinite(v)) vals.push(v);
    }
    if (vals.length === 0) return null;
    vals.sort((a, b) => a - b);
    const mid = Math.floor(vals.length / 2);
    const median = vals.length % 2 === 1 ? vals[mid] : (vals[mid - 1] + vals[mid]) / 2;
    return { min: vals[0], median, max: vals[vals.length - 1], count: vals.length };
  }, [col, sourceSymbols, quotes]);

  if (!col) return null;

  const currentRule = filters?.columns?.[col.id] || {};
  const active = columnHasAnyFilter(col.id, filters);
  const isSorted = sort?.columnId === col.id;

  const isMaCol = MOVING_AVERAGE_CHIP_IDS.includes(col.id);
  const isSpyCol = VS_SPY_CHIP_IDS.includes(col.id);

  const isModeSelected = (modeId) => {
    if (col.id === 'ticker') {
      if (modeId === 'pinned') return Boolean(filters?.pinnedOnly) || currentRule.mode === 'pinned';
      if (modeId === 'etf') return (filters?.types || []).includes('etf') || currentRule.mode === 'etf';
      if (modeId === 'asset') return (filters?.types || []).includes('asset') || currentRule.mode === 'asset';
    }
    if (col.id === 'marketCap' && modeId in CAP_MODE_TO_FLOOR) {
      return filters?.capFloor === CAP_MODE_TO_FLOOR[modeId] || currentRule.mode === modeId;
    }
    if (col.id === 'forwardPE' && modeId in PE_MODE_TO_BAND) {
      return filters?.peBand === PE_MODE_TO_BAND[modeId] || currentRule.mode === modeId;
    }
    if (isMaCol && (modeId === 'green' || modeId === 'red')) {
      return filters?.maStates?.[col.id] === modeId || currentRule.mode === modeId;
    }
    if (isSpyCol && (modeId === 'aboveSpy' || modeId === 'belowSpy')) {
      const want = modeId === 'aboveSpy' ? 'green' : 'red';
      return filters?.spyStates?.[col.id] === want || currentRule.mode === modeId;
    }
    return currentRule.mode === modeId;
  };

  const toggleQuickMode = (modeId) => {
    if (col.id === 'ticker') {
      if (modeId === 'pinned') { onTogglePinnedOnly?.(); return; }
      if (modeId === 'etf' || modeId === 'asset') { onToggleType?.(modeId); return; }
    }
    if (col.id === 'marketCap' && modeId in CAP_MODE_TO_FLOOR) {
      onSetCapFloor?.(CAP_MODE_TO_FLOOR[modeId]);
      if (currentRule.mode) onChangeRule(col.id, (prev) => ({ ...prev, mode: undefined }));
      return;
    }
    if (col.id === 'forwardPE' && modeId in PE_MODE_TO_BAND) {
      onSetPeBand?.(PE_MODE_TO_BAND[modeId]);
      if (currentRule.mode) onChangeRule(col.id, (prev) => ({ ...prev, mode: undefined }));
      return;
    }
    if (isMaCol && (modeId === 'green' || modeId === 'red')) {
      const next = filters?.maStates?.[col.id] === modeId ? null : modeId;
      onSetMaState?.(col.id, next);
      if (currentRule.mode === 'green' || currentRule.mode === 'red') {
        onChangeRule(col.id, (prev) => ({ ...prev, mode: undefined }));
      }
      return;
    }
    if (isSpyCol && (modeId === 'aboveSpy' || modeId === 'belowSpy')) {
      const want = modeId === 'aboveSpy' ? 'green' : 'red';
      const next = filters?.spyStates?.[col.id] === want ? null : want;
      onSetSpyState?.(col.id, next);
      if (currentRule.mode === 'aboveSpy' || currentRule.mode === 'belowSpy') {
        onChangeRule(col.id, (prev) => ({ ...prev, mode: undefined }));
      }
      return;
    }

    // Clear competing preset on marketCap/forwardPE if selecting a non-preset mode (e.g. $1T+ or <15)
    if (col.id === 'marketCap' && filters?.capFloor) onSetCapFloor?.(filters.capFloor);
    if (col.id === 'forwardPE' && filters?.peBand) onSetPeBand?.(filters.peBand);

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

  const minNum = currentRule.min !== '' && currentRule.min != null ? Number(currentRule.min) : null;
  const maxNum = currentRule.max !== '' && currentRule.max != null ? Number(currentRule.max) : null;
  const invertedRange = Number.isFinite(minNum) && Number.isFinite(maxNum) && minNum > maxNum;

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
          onClick={() => onClearColumnAll(col.id)}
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
              const selected = isModeSelected(m.id);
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
          {invertedRange && (
            <div className="st-error-row" role="alert">
              <p className="st-error-text">
                Min ({minNum}) is greater than Max ({maxNum}).
              </p>
              <button
                type="button"
                className="st-chip st-chip--sm"
                onClick={() => onChangeRule(col.id, (prev) => ({
                  ...prev,
                  min: prev.max,
                  max: prev.min,
                }))}
              >
                Swap
              </button>
            </div>
          )}
          {colStats && (
            <p className="st-field-hint st-mono">
              Active lists ({colStats.count}): {formatStatNumber(colStats.min, col)} to {formatStatNumber(colStats.max, col)} · Median {formatStatNumber(colStats.median, col)}
            </p>
          )}
          {col.type === 'cap' && (
            <p className="st-field-hint">Values in billions of dollars (e.g. 100 = $100B, 1000 = $1T).</p>
          )}
          {col.type === 'streak' && (
            <p className="st-field-hint">Signed periods since crossover: positive = above average, negative = below.</p>
          )}
          {col.type === 'rsi' && (
            <p className="st-field-hint">Filters by 14-day Daily RSI (0–100); displays Daily / Weekly RSI.</p>
          )}
        </div>
      )}
    </BottomSheet>
  );
}

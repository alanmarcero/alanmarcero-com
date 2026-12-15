import { useState } from 'react';
import BottomSheet from './BottomSheet';
import {
  ALL_COLUMNS,
  COLUMN_BY_ID,
  LEADING_COLUMNS,
  MOVING_AVERAGE_CHIP_IDS,
  MOVING_AVERAGE_COLUMNS,
  PERFORMANCE_COLUMNS,
  VS_SPY_CHIP_IDS,
} from '../domain/columns';
import { columnHasAnyFilter } from './TickerTable';

const QUICK_SCREENS = [
  { id: 'largeCapLeaders', label: '$100B+ Leaders', desc: 'Cap ≥ $100B · YTD ≥ SPY · >200D' },
  { id: 'allMaGreen', label: 'All MAs Green', desc: 'Above all 5 daily & weekly MAs' },
  { id: 'nearHigh', label: 'Near 52W High', desc: 'Within 5% of 52W closing high' },
  { id: 'bear', label: 'Bear ≤ -20%', desc: 'Down 20%+ from 52W high' },
  { id: 'freshCross', label: 'Fresh 200D Cross', desc: 'Just crossed 200-day SMA' },
  { id: 'pinned', label: 'Pinned ★', desc: 'Only your starred tickers' },
];

const CAP_OPTIONS = [
  { label: '$100B+', value: 100 },
  { label: '$250B+', value: 250 },
  { label: '$500B+', value: 500 },
];

const PE_OPTIONS = [
  { label: '10–20', value: '10to20' },
  { label: '10–30', value: '10to30' },
  { label: '10+', value: '10plus' },
];

export default function FiltersSheet({
  open,
  onClose,
  filters,
  activeChipCount,
  shownCount,
  onToggleType,
  onSetCapFloor,
  onSetPeBand,
  onTogglePinnedOnly,
  onCycleMa,
  onSetAllMa,
  onCycleSpy,
  onApplyQuickScreen,
  onOpenColumnFilter,
  onClearAll,
}) {
  const [tab, setTab] = useState('quick'); // 'quick' | 'columns'

  const allMaGreen = MOVING_AVERAGE_CHIP_IDS.every((id) => filters.maStates?.[id] === 'green');
  const allMaRed = MOVING_AVERAGE_CHIP_IDS.every((id) => filters.maStates?.[id] === 'red');

  const columnGroups = [
    { label: 'General Columns', columns: LEADING_COLUMNS },
    { label: 'Performance Columns', columns: PERFORMANCE_COLUMNS },
    { label: 'Moving Average Columns', columns: MOVING_AVERAGE_COLUMNS },
  ];

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Filters"
      subtitle={`${shownCount} symbols match`}
      headerActions={activeChipCount > 0 ? (
        <button
          type="button"
          className="st-btn-ghost st-btn-ghost--danger"
          onClick={onClearAll}
        >
          Clear all
        </button>
      ) : null}
      footer={(
        <div className="st-sheet-footer-row">
          <span className="st-footer-stat">{activeChipCount} active</span>
          <button type="button" className="st-btn-primary" onClick={onClose}>
            Show {shownCount} results
          </button>
        </div>
      )}
    >
      <div className="st-seg-tabs" role="tablist" aria-label="Filter views">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'quick'}
          className={`st-seg-tab${tab === 'quick' ? ' st-seg-tab--on' : ''}`}
          onClick={() => setTab('quick')}
        >
          Quick Presets
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'columns'}
          className={`st-seg-tab${tab === 'columns' ? ' st-seg-tab--on' : ''}`}
          onClick={() => setTab('columns')}
        >
          All Columns ({ALL_COLUMNS.length})
        </button>
      </div>

      {tab === 'quick' ? (
        <div className="st-filter-sections">
          {onApplyQuickScreen && (
            <div className="st-group-section">
              <div className="st-group-section__head">
                <h3>1-Tap Screens</h3>
              </div>
              <div className="st-chip-wrap">
                {QUICK_SCREENS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className="st-chip st-chip--sm"
                    title={s.desc}
                    onClick={() => onApplyQuickScreen(s.id)}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="st-group-section">
            <div className="st-group-section__head">
              <h3>Type &amp; Pins</h3>
            </div>
            <div className="st-chip-wrap">
              <button
                type="button"
                className={`st-chip${filters.types?.includes('etf') ? ' st-chip--on' : ''}`}
                aria-pressed={filters.types?.includes('etf')}
                onClick={() => onToggleType('etf')}
              >
                ETFs
              </button>
              <button
                type="button"
                className={`st-chip${filters.types?.includes('asset') ? ' st-chip--on' : ''}`}
                aria-pressed={filters.types?.includes('asset')}
                onClick={() => onToggleType('asset')}
              >
                Stocks
              </button>
              <button
                type="button"
                className={`st-chip${filters.pinnedOnly ? ' st-chip--on' : ''}`}
                aria-pressed={filters.pinnedOnly}
                onClick={onTogglePinnedOnly}
              >
                Pinned ★
              </button>
            </div>
          </div>

          <div className="st-group-section">
            <div className="st-group-section__head">
              <h3>Market Cap Floor</h3>
            </div>
            <div className="st-chip-wrap">
              {CAP_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`st-chip${filters.capFloor === opt.value ? ' st-chip--on' : ''}`}
                  aria-pressed={filters.capFloor === opt.value}
                  onClick={() => onSetCapFloor(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="st-group-section">
            <div className="st-group-section__head">
              <h3>Forward P/E</h3>
            </div>
            <div className="st-chip-wrap">
              {PE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`st-chip${filters.peBand === opt.value ? ' st-chip--on' : ''}`}
                  aria-pressed={filters.peBand === opt.value}
                  onClick={() => onSetPeBand(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="st-group-section">
            <div className="st-group-section__head">
              <h3>Moving Averages</h3>
              <div className="st-inline-actions">
                <button
                  type="button"
                  className={`st-chip st-chip--sm st-chip--green${allMaGreen ? ' st-chip--on' : ''}`}
                  onClick={() => onSetAllMa(allMaGreen ? null : 'green')}
                >
                  All Green
                </button>
                <button
                  type="button"
                  className={`st-chip st-chip--sm st-chip--red${allMaRed ? ' st-chip--on' : ''}`}
                  onClick={() => onSetAllMa(allMaRed ? null : 'red')}
                >
                  All Red
                </button>
              </div>
            </div>
            <p className="st-field-hint">Tap any chip to cycle: off → green (≥ 0%) → red (&lt; 0%)</p>
            <div className="st-chip-wrap">
              {MOVING_AVERAGE_CHIP_IDS.map((id) => {
                const col = COLUMN_BY_ID[id];
                const state = filters.maStates?.[id];
                return (
                  <button
                    key={id}
                    type="button"
                    className={`st-chip${state === 'green' ? ' st-chip--green st-chip--on' : ''}${state === 'red' ? ' st-chip--red st-chip--on' : ''}`}
                    aria-pressed={Boolean(state)}
                    onClick={() => onCycleMa(id)}
                  >
                    {col.label}
                    {state && <span className="st-chip__meta">{state === 'green' ? '≥0' : '<0'}</span>}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="st-group-section">
            <div className="st-group-section__head">
              <h3>vs SPY</h3>
            </div>
            <p className="st-field-hint">Tap any chip to cycle: off → ≥ SPY → &lt; SPY</p>
            <div className="st-chip-wrap">
              {VS_SPY_CHIP_IDS.map((id) => {
                const col = COLUMN_BY_ID[id];
                const state = filters.spyStates?.[id];
                return (
                  <button
                    key={id}
                    type="button"
                    className={`st-chip${state === 'green' ? ' st-chip--green st-chip--on' : ''}${state === 'red' ? ' st-chip--red st-chip--on' : ''}`}
                    aria-pressed={Boolean(state)}
                    onClick={() => onCycleSpy(id)}
                  >
                    {col.label}
                    {state && <span className="st-chip__meta">{state === 'green' ? '≥' : '<'}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="st-filter-sections">
          <p className="st-field-hint">
            Tap any column below (or tap the filter icon in any table column header) to filter by quick status or custom Min / Max range.
          </p>
          {columnGroups.map((group) => (
            <div key={group.label} className="st-group-section">
              <div className="st-group-section__head">
                <h3>{group.label}</h3>
              </div>
              <div className="st-col-filter-list">
                {group.columns.map((col) => {
                  const active = columnHasAnyFilter(col.id, filters);
                  return (
                    <button
                      key={col.id}
                      type="button"
                      className={`st-col-filter-item${active ? ' st-col-filter-item--on' : ''}`}
                      onClick={() => onOpenColumnFilter(col.id)}
                    >
                      <span className="st-col-filter-item__name">{col.label}</span>
                      <span className="st-col-filter-item__status">
                        {active ? 'Filtered ●' : 'Set filter ›'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </BottomSheet>
  );
}

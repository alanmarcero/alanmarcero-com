import { useEffect, useMemo, useRef, useState } from 'react';
import {
  buildStatTrendsTable,
  formatDayHeader,
  formatMarketStatValue,
  marketStatColorValue,
  priceChangeTone,
} from '../domain/metrics';
import { filterAndSortStatRows } from '../domain/filterSort';
import BottomSheet from './BottomSheet';

const CATEGORY_OPTIONS = [
  { id: 'all', label: 'All' },
  { id: 'since', label: 'Index Since' },
  { id: 'spread', label: 'Spreads' },
  { id: 'breadth', label: 'Breadth' },
  { id: 'risk', label: 'Risk' },
];

const TREND_OPTIONS = [
  { id: 'all', label: 'Any Trend' },
  { id: 'up', label: 'Up ↗' },
  { id: 'sideways', label: 'Flat →' },
  { id: 'down', label: 'Down ↘' },
];

const TONE_OPTIONS = [
  { id: 'all', label: 'Any Color' },
  { id: 'green', label: 'Green' },
  { id: 'red', label: 'Red' },
  { id: 'neutral', label: 'Neutral' },
];

const WINDOW_OPTIONS = [
  { days: 5, label: '5D' },
  { days: 15, label: '15D' },
  { days: null, label: 'All' },
];

function DetailChart({ points, tone }) {
  if (!points || points.length < 2) return null;
  const vals = points.map((p) => p.value);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const range = max - min;
  const w = 260;
  const h = 54;
  const padX = 4;
  const padY = 6;
  const innerW = w - padX * 2;
  const innerH = h - padY * 2;
  const stepX = innerW / (points.length - 1);

  const coords = points.map((p, i) => {
    const frac = range > 0 ? (p.value - min) / range : 0.5;
    const x = padX + i * stepX;
    const y = padY + (1 - frac) * innerH;
    return { x, y, ...p };
  });

  const linePts = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const areaPath = `M ${coords[0].x.toFixed(1)} ${h - 2} `
    + coords.map((c) => `L ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ')
    + ` L ${coords[coords.length - 1].x.toFixed(1)} ${h - 2} Z`;
  const last = coords[coords.length - 1];

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className={`st-detail-chart st-tone--${tone}`}
      role="img"
      aria-label={`Trend chart across ${points.length} sessions`}
    >
      <path d={areaPath} fill="currentColor" fillOpacity="0.12" />
      <polyline
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={linePts}
      />
      <circle cx={coords[0].x} cy={coords[0].y} r="2.5" fill="currentColor" opacity="0.65" />
      <circle cx={last.x} cy={last.y} r="3.4" fill="currentColor" />
    </svg>
  );
}

function Sparkline({ values, tone }) {
  if (!values || values.length < 2) return <span className="st-spark-empty">—</span>;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min;
  const w = 44;
  const h = 16;
  const stepX = w / (values.length - 1);

  const pts = values.map((v, i) => {
    const frac = range > 0 ? (v - min) / range : 0.5;
    const x = (i * stepX).toFixed(1);
    const y = (h - 2 - frac * (h - 4)).toFixed(1);
    return `${x},${y}`;
  }).join(' ');

  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      className={`st-sparkline st-tone--${tone}`}
      aria-hidden="true"
    >
      <polyline
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts}
      />
    </svg>
  );
}

function trendArrow(trend) {
  if (trend === 'up') return '↗';
  if (trend === 'down') return '↘';
  if (trend === 'sideways') return '→';
  return '·';
}

export default function StatTrendsView({
  marketStats,
  statHistory,
  statFilters,
  statSort,
  scrollRef: externalScrollRef,
  onSetStatFilter,
  onClearStatFilters,
  onSortStat,
  onClearStatSort,
}) {
  const [expandedId, setExpandedId] = useState(null);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [windowDays, setWindowDays] = useState(null); // null = All, 15 = 15D, 5 = 5D
  const internalScrollRef = useRef(null);
  const scrollRef = externalScrollRef || internalScrollRef;

  const allHistoryDays = useMemo(() => Object.keys(statHistory || {}).sort(), [statHistory]);

  const scopedHistory = useMemo(() => {
    if (!windowDays || allHistoryDays.length <= windowDays) return statHistory;
    const kept = allHistoryDays.slice(-windowDays);
    const out = {};
    for (const d of kept) out[d] = statHistory[d];
    return out;
  }, [statHistory, allHistoryDays, windowDays]);

  const table = useMemo(
    () => buildStatTrendsTable(marketStats, scopedHistory),
    [marketStats, scopedHistory],
  );

  const visibleRows = useMemo(
    () => filterAndSortStatRows(table.rows, statFilters, statSort),
    [table.rows, statFilters, statSort],
  );

  // Scroll horizontally to the trailing "Now" column on mount & when days change
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollLeft = el.scrollWidth;
  }, [table.days.length, scrollRef]);

  const activeStatChips = useMemo(() => {
    const chips = [];
    if (statFilters.query?.trim()) {
      chips.push({
        id: 'query',
        label: `Search: "${statFilters.query.trim()}"`,
        tone: 'accent',
        onRemove: () => onSetStatFilter({ query: '' }),
      });
    }
    if (statFilters.category && statFilters.category !== 'all') {
      const cat = CATEGORY_OPTIONS.find((c) => c.id === statFilters.category);
      chips.push({
        id: 'category',
        label: `Category: ${cat?.label || statFilters.category}`,
        tone: 'accent',
        onRemove: () => onSetStatFilter({ category: 'all' }),
      });
    }
    if (statFilters.trend && statFilters.trend !== 'all') {
      const tr = TREND_OPTIONS.find((t) => t.id === statFilters.trend);
      chips.push({
        id: 'trend',
        label: `Trend: ${tr?.label || statFilters.trend}`,
        tone: statFilters.trend === 'up' ? 'green' : statFilters.trend === 'down' ? 'red' : 'accent',
        onRemove: () => onSetStatFilter({ trend: 'all' }),
      });
    }
    if (statFilters.tone && statFilters.tone !== 'all') {
      const tn = TONE_OPTIONS.find((t) => t.id === statFilters.tone);
      chips.push({
        id: 'tone',
        label: `Now: ${tn?.label || statFilters.tone}`,
        tone: statFilters.tone === 'green' || statFilters.tone === 'red' ? statFilters.tone : 'accent',
        onRemove: () => onSetStatFilter({ tone: 'all' }),
      });
    }
    if (statFilters.nowMin !== '' || statFilters.nowMax !== '') {
      const parts = [];
      if (statFilters.nowMin !== '') parts.push(`≥ ${statFilters.nowMin}`);
      if (statFilters.nowMax !== '') parts.push(`≤ ${statFilters.nowMax}`);
      chips.push({
        id: 'nowRange',
        label: `Now ${parts.join(' & ')}`,
        tone: 'accent',
        onRemove: () => onSetStatFilter({ nowMin: '', nowMax: '' }),
      });
    }
    if (statFilters.startMin !== '' || statFilters.startMax !== '') {
      const parts = [];
      if (statFilters.startMin !== '') parts.push(`≥ ${statFilters.startMin}`);
      if (statFilters.startMax !== '') parts.push(`≤ ${statFilters.startMax}`);
      chips.push({
        id: 'startRange',
        label: `Start ${parts.join(' & ')}`,
        tone: 'accent',
        onRemove: () => onSetStatFilter({ startMin: '', startMax: '' }),
      });
    }
    if (statFilters.dayColumn && (statFilters.dayMin !== '' || statFilters.dayMax !== '')) {
      const parts = [];
      if (statFilters.dayMin !== '') parts.push(`≥ ${statFilters.dayMin}`);
      if (statFilters.dayMax !== '') parts.push(`≤ ${statFilters.dayMax}`);
      chips.push({
        id: 'dayRange',
        label: `${formatDayHeader(statFilters.dayColumn)} ${parts.join(' & ')}`,
        tone: 'accent',
        onRemove: () => onSetStatFilter({ dayColumn: '', dayMin: '', dayMax: '' }),
      });
    }
    return chips;
  }, [statFilters, onSetStatFilter]);

  const activeFilterCount = activeStatChips.length;

  const isRangeInverted = (minStr, maxStr) => {
    if (minStr === '' || maxStr === '' || minStr == null || maxStr == null) return false;
    const min = Number(minStr);
    const max = Number(maxStr);
    return Number.isFinite(min) && Number.isFinite(max) && min > max;
  };
  const nowInverted = isRangeInverted(statFilters.nowMin, statFilters.nowMax);
  const startInverted = isRangeInverted(statFilters.startMin, statFilters.startMax);
  const dayInverted = Boolean(statFilters.dayColumn) && isRangeInverted(statFilters.dayMin, statFilters.dayMax);

  const expandedStat = visibleRows.find((r) => r.id === expandedId)
    || table.rows.find((r) => r.id === expandedId)
    || null;

  const expandedSummary = useMemo(() => {
    if (!expandedStat) return null;
    const pts = [];
    for (const day of table.days) {
      const v = expandedStat.dayValues?.[day];
      if (typeof v === 'number' && Number.isFinite(v)) {
        pts.push({ day, value: v });
      }
    }
    if (expandedStat.nowValue != null && Number.isFinite(expandedStat.nowValue)) {
      const lastDay = pts[pts.length - 1];
      if (!lastDay || Math.abs(lastDay.value - expandedStat.nowValue) > 0.01) {
        pts.push({ day: 'Now', value: expandedStat.nowValue });
      }
    }
    if (pts.length === 0) return { pts: [], high: null, low: null, delta: null };
    let high = pts[0];
    let low = pts[0];
    for (const p of pts) {
      if (p.value > high.value) high = p;
      if (p.value < low.value) low = p;
    }
    const delta = expandedStat.nowValue != null && expandedStat.startValue != null
      ? expandedStat.nowValue - expandedStat.startValue
      : null;
    return { pts, high, low, delta };
  }, [expandedStat, table.days]);

  const renderSortHeader = (columnId, label, extraClass = '') => {
    const isSorted = statSort?.columnId === columnId;
    const ariaSort = isSorted
      ? (statSort.direction === 'asc' ? 'ascending' : 'descending')
      : undefined;
    return (
      <th
        key={columnId}
        scope="col"
        aria-sort={ariaSort}
        className={`st-th ${extraClass}${isSorted ? ' st-th--sorted' : ''}`}
      >
        <button
          type="button"
          className="st-th__sort-btn st-th__sort-btn--full"
          onClick={() => onSortStat(columnId)}
          aria-description="Sortable"
        >
          <span>{label}</span>
          <span className="st-th__arrow" aria-hidden="true">
            {isSorted ? (statSort.direction === 'asc' ? '▲' : '▼') : '⇅'}
          </span>
        </button>
      </th>
    );
  };

  return (
    <section className="st-stats-page" aria-label="Market Stat Trends">
      <div className="st-toolbar">
        <div className="st-search-row">
          <div className="st-search-box">
            <span className="st-search-box__icon" aria-hidden="true">⌕</span>
            <input
              type="search"
              className="st-search-box__input"
              value={statFilters.query || ''}
              onChange={(e) => onSetStatFilter({ query: e.target.value })}
              placeholder="Filter stats by name or description…"
              aria-label="Filter market stats"
            />
            {statFilters.query && (
              <button
                type="button"
                className="st-search-box__clear"
                onClick={() => onSetStatFilter({ query: '' })}
                aria-label="Clear stat filter"
              >
                ✕
              </button>
            )}
          </div>

          <button
            type="button"
            className={`st-pill-btn${activeFilterCount > 0 ? ' st-pill-btn--active' : ''}`}
            onClick={() => setFilterSheetOpen(true)}
          >
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="st-badge st-badge--on">{activeFilterCount}</span>
            )}
          </button>
        </div>

        <div className="st-stat-chips-row">
          {CATEGORY_OPTIONS.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`st-chip st-chip--sm${statFilters.category === c.id ? ' st-chip--on' : ''}`}
              aria-pressed={statFilters.category === c.id}
              onClick={() => onSetStatFilter({ category: c.id })}
            >
              {c.label}
            </button>
          ))}
          {allHistoryDays.length > 5 && (
            <div className="st-window-seg" role="group" aria-label="History window">
              {WINDOW_OPTIONS.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  className={`st-chip st-chip--sm${windowDays === opt.days ? ' st-chip--on' : ''}`}
                  aria-pressed={windowDays === opt.days}
                  onClick={() => setWindowDays(opt.days)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
          {statSort?.columnId && (
            <button type="button" className="st-chip st-chip--sm" onClick={onClearStatSort}>
              Default order ✕
            </button>
          )}
          <span className="st-count-pill">
            {visibleRows.length}/{table.rows.length} · {table.days.length}d
          </span>
        </div>

        {activeStatChips.length > 0 && (
          <div className="st-active-filters" role="region" aria-label="Active stat filters">
            {activeStatChips.map((chip) => (
              <button
                key={chip.id}
                type="button"
                className={`st-active-chip st-active-chip--${chip.tone}`}
                onClick={chip.onRemove}
                aria-label={`Remove stat filter ${chip.label}`}
              >
                <span>{chip.label}</span>
                <span aria-hidden="true">✕</span>
              </button>
            ))}
            <button
              type="button"
              className="st-active-chip st-active-chip--clear"
              onClick={onClearStatFilters}
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      <div
        ref={scrollRef}
        className={`st-table-scroll st-table-scroll--stats${visibleRows.length === 0 ? ' st-table-scroll--empty' : ''}`}
        role="region"
        aria-label="Stat trends history table"
        tabIndex={0}
      >
        <table className="st-table st-table--stats">
          <caption className="st-sr-only">
            Market breadth, spreads, and index statistics over logged trading days. Tap any column header to sort, or tap a stat row for its explanation.
          </caption>
          <thead>
            <tr>
              {renderSortHeader('stat', 'Stat', 'st-th--stat-sticky')}
              {renderSortHeader('trend', 'Trend', 'st-th--trend')}
              {table.days.map((day, i) => renderSortHeader(
                `day:${day}`,
                formatDayHeader(day),
                `st-th--num${i % 2 === 0 ? ' st-cell--banded' : ''}`,
              ))}
              {table.days.length > 0 && renderSortHeader(
                'start',
                'Start',
                `st-th--num${table.days.length % 2 === 0 ? ' st-cell--banded' : ''}`,
              )}
              {renderSortHeader('now', 'Now', 'st-th--num st-th--now')}
            </tr>
          </thead>

          {visibleRows.length > 0 && (
            <tbody>
              {visibleRows.map((row, idx) => {
                const isSelected = row.id === expandedId;
                const tTone = priceChangeTone(row.trendColorValue);
                const nowTone = priceChangeTone(row.nowColorValue);
                const startTone = priceChangeTone(marketStatColorValue(row.startValue, row.style));

                return (
                  <tr
                    key={row.id}
                    className={[
                      'st-row',
                      idx % 2 === 0 ? 'st-row--even' : '',
                      isSelected ? 'st-row--selected' : '',
                    ].filter(Boolean).join(' ')}
                    onClick={() => setExpandedId(isSelected ? null : row.id)}
                  >
                    <th scope="row" className="st-cell st-cell--stat-sticky">
                      <button
                        type="button"
                        className={`st-stat-label-btn${isSelected ? ' st-stat-label-btn--on' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setExpandedId(isSelected ? null : row.id);
                        }}
                      >
                        <span>{row.label}</span>
                        {row.trend && (
                          <span className={`st-stat-inline-trend st-tone--${tTone}`} aria-hidden="true">
                            {trendArrow(row.trend)}
                          </span>
                        )}
                      </button>
                    </th>

                    <td className="st-cell st-cell--trend">
                      <div className="st-trend-cell">
                        <span className={`st-trend-arrow st-tone--${tTone}`} aria-label={row.trend || 'no trend'}>
                          {trendArrow(row.trend)}
                        </span>
                        <Sparkline values={row.sparkline} tone={tTone} />
                      </div>
                    </td>

                    {table.days.map((day, dIdx) => {
                      const val = row.dayValues[day];
                      const tone = priceChangeTone(marketStatColorValue(val, row.style));
                      return (
                        <td
                          key={day}
                          className={`st-cell st-cell--num st-tone--${tone}${dIdx % 2 === 0 ? ' st-cell--banded' : ''}`}
                        >
                          {formatMarketStatValue(val, row.style)}
                        </td>
                      );
                    })}

                    {table.days.length > 0 && (
                      <td
                        className={`st-cell st-cell--num st-tone--${startTone}${table.days.length % 2 === 0 ? ' st-cell--banded' : ''}`}
                      >
                        {formatMarketStatValue(row.startValue, row.style)}
                      </td>
                    )}

                    <td className={`st-cell st-cell--num st-cell--now st-tone--${nowTone}`}>
                      {formatMarketStatValue(row.nowValue, row.style)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          )}
        </table>
      </div>

      {visibleRows.length === 0 && (
        <div className="st-empty-viewport">
          <div className="st-empty-box">
            <p className="st-empty-box__title">No stats match</p>
            <p className="st-empty-box__sub">Adjust your category, trend, or value filters.</p>
            <button type="button" className="st-btn-primary" onClick={onClearStatFilters}>
              Clear stat filters
            </button>
          </div>
        </div>
      )}

      {expandedStat && (
        <aside className="st-stat-explain" aria-label={`Explanation for ${expandedStat.label}`}>
          <div className="st-stat-explain__head">
            <strong className="st-mono">{expandedStat.label}</strong>
            <span className={`st-mono st-tone--${priceChangeTone(expandedStat.nowColorValue)}`}>
              {formatMarketStatValue(expandedStat.nowValue, expandedStat.style)}
            </span>
            {expandedSummary?.delta !== null && expandedSummary?.delta !== undefined && (
              <span className={`st-stat-explain__delta st-mono st-tone--${priceChangeTone(expandedStat.trendColorValue)}`}>
                {expandedSummary.delta >= 0 ? '+' : ''}{expandedSummary.delta.toFixed(1)} vs Start
              </span>
            )}
            <button
              type="button"
              className="st-icon-btn st-icon-btn--sm"
              onClick={() => setExpandedId(null)}
              aria-label="Close stat details"
            >
              ✕
            </button>
          </div>
          {expandedSummary && expandedSummary.pts.length >= 2 && (
            <div className="st-stat-explain__chart-row">
              <DetailChart
                points={expandedSummary.pts}
                tone={priceChangeTone(expandedStat.trendColorValue)}
              />
              <div className="st-stat-explain__stats st-mono">
                {expandedSummary.high && (
                  <span>
                    High <strong>{formatMarketStatValue(expandedSummary.high.value, expandedStat.style)}</strong>{' '}
                    ({expandedSummary.high.day === 'Now' ? 'Now' : formatDayHeader(expandedSummary.high.day)})
                  </span>
                )}
                {expandedSummary.low && (
                  <span>
                    Low <strong>{formatMarketStatValue(expandedSummary.low.value, expandedStat.style)}</strong>{' '}
                    ({expandedSummary.low.day === 'Now' ? 'Now' : formatDayHeader(expandedSummary.low.day)})
                  </span>
                )}
                <span>
                  Start <strong>{formatMarketStatValue(expandedStat.startValue, expandedStat.style)}</strong>
                </span>
              </div>
            </div>
          )}
          <p className="st-stat-explain__body">{expandedStat.help}</p>
          {expandedStat.symbol && (
            <a
              href={`https://finance.yahoo.com/quote/${encodeURIComponent(expandedStat.symbol)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="st-stat-explain__link"
            >
              View {expandedStat.symbol} on Yahoo ↗
            </a>
          )}
        </aside>
      )}

      {!expandedStat && (
        <p className="st-stats-footnote">
          Tap any stat for details · tap any header to sort · scroll left for older sessions ({table.days.length} trading days logged).
        </p>
      )}

      <BottomSheet
        open={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        title="Filter Stat Trends"
        subtitle={`${visibleRows.length} of ${table.rows.length} stats`}
        headerActions={activeFilterCount > 0 ? (
          <button
            type="button"
            className="st-btn-ghost st-btn-ghost--danger"
            onClick={onClearStatFilters}
          >
            Clear
          </button>
        ) : null}
        footer={(
          <div className="st-sheet-footer-row">
            <span className="st-footer-stat">{activeFilterCount} active</span>
            <button type="button" className="st-btn-primary" onClick={() => setFilterSheetOpen(false)}>
              Show {visibleRows.length} stats
            </button>
          </div>
        )}
      >
        <div className="st-group-section">
          <div className="st-group-section__head"><h3>Category</h3></div>
          <div className="st-chip-wrap">
            {CATEGORY_OPTIONS.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`st-chip${statFilters.category === c.id ? ' st-chip--on' : ''}`}
                onClick={() => onSetStatFilter({ category: c.id })}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="st-group-section">
          <div className="st-group-section__head"><h3>Trend Direction</h3></div>
          <div className="st-chip-wrap">
            {TREND_OPTIONS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`st-chip${statFilters.trend === t.id ? ' st-chip--on' : ''}`}
                onClick={() => onSetStatFilter({ trend: t.id })}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="st-group-section">
          <div className="st-group-section__head"><h3>Now Status</h3></div>
          <div className="st-chip-wrap">
            {TONE_OPTIONS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`st-chip${statFilters.tone === t.id ? ' st-chip--on' : ''}`}
                onClick={() => onSetStatFilter({ tone: t.id })}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="st-group-section">
          <div className="st-group-section__head"><h3>Now Value Range</h3></div>
          <div className="st-range-grid">
            <label className="st-range-field">
              <span>Now Min</span>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                className="st-input"
                value={statFilters.nowMin}
                onChange={(e) => onSetStatFilter({ nowMin: e.target.value })}
                placeholder="Any"
              />
            </label>
            <label className="st-range-field">
              <span>Now Max</span>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                className="st-input"
                value={statFilters.nowMax}
                onChange={(e) => onSetStatFilter({ nowMax: e.target.value })}
                placeholder="Any"
              />
            </label>
          </div>
          {nowInverted && (
            <p className="st-error-text" role="alert">
              Now Min ({statFilters.nowMin}) is greater than Now Max ({statFilters.nowMax}).
            </p>
          )}
        </div>

        <div className="st-group-section">
          <div className="st-group-section__head"><h3>Start Value Range</h3></div>
          <div className="st-range-grid">
            <label className="st-range-field">
              <span>Start Min</span>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                className="st-input"
                value={statFilters.startMin}
                onChange={(e) => onSetStatFilter({ startMin: e.target.value })}
                placeholder="Any"
              />
            </label>
            <label className="st-range-field">
              <span>Start Max</span>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                className="st-input"
                value={statFilters.startMax}
                onChange={(e) => onSetStatFilter({ startMax: e.target.value })}
                placeholder="Any"
              />
            </label>
          </div>
          {startInverted && (
            <p className="st-error-text" role="alert">
              Start Min ({statFilters.startMin}) is greater than Start Max ({statFilters.startMax}).
            </p>
          )}
        </div>

        {table.days.length > 0 && (
          <div className="st-group-section">
            <div className="st-group-section__head"><h3>Filter Specific Date Column</h3></div>
            <label className="st-range-field">
              <span>Trading Day</span>
              <select
                className="st-input"
                value={statFilters.dayColumn}
                onChange={(e) => onSetStatFilter({ dayColumn: e.target.value })}
              >
                <option value="">Any date</option>
                {[...table.days].reverse().map((d) => (
                  <option key={d} value={d}>{d} ({formatDayHeader(d)})</option>
                ))}
              </select>
            </label>
            {statFilters.dayColumn && (
              <>
                <div className="st-range-grid" style={{ marginTop: '0.5rem' }}>
                  <label className="st-range-field">
                    <span>Min</span>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="any"
                      className="st-input"
                      value={statFilters.dayMin}
                      onChange={(e) => onSetStatFilter({ dayMin: e.target.value })}
                      placeholder="Any"
                    />
                  </label>
                  <label className="st-range-field">
                    <span>Max</span>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="any"
                      className="st-input"
                      value={statFilters.dayMax}
                      onChange={(e) => onSetStatFilter({ dayMax: e.target.value })}
                      placeholder="Any"
                    />
                  </label>
                </div>
                {dayInverted && (
                  <p className="st-error-text" role="alert">
                    Min ({statFilters.dayMin}) is greater than Max ({statFilters.dayMax}).
                  </p>
                )}
              </>
            )}
          </div>
        )}
      </BottomSheet>
    </section>
  );
}

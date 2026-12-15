import { memo, useEffect, useRef, useState } from 'react';
import { BENCHMARK_SYMBOL } from '../domain/universe';
import { formatCurrency } from '../domain/metrics';
import { isColumnFilterActive } from '../domain/filterSort';
import EmptyWatchlistState from './EmptyWatchlistState';

function FilterIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M1.5 2.5h13l-5 5.6v4.6l-3 1.3V8.1l-5-5.6z" />
    </svg>
  );
}

export function columnHasAnyFilter(colId, filters) {
  if (!filters) return false;
  if (isColumnFilterActive(filters.columns?.[colId])) return true;
  if (colId === 'ticker' && (filters.pinnedOnly || (filters.types?.length || 0) > 0)) return true;
  if (colId === 'marketCap' && Boolean(filters.capFloor)) return true;
  if (colId === 'forwardPE' && Boolean(filters.peBand)) return true;
  if (filters.maStates?.[colId]) return true;
  if (filters.spyStates?.[colId]) return true;
  return false;
}

const TickerRow = memo(function TickerRow({
  symbol,
  quote,
  columns,
  sortColumnId,
  isPinned,
  isBenchmark,
  isFrozenBenchmark = false,
  isEven,
  companyName,
  onSelectSymbol,
}) {
  const rowClasses = [
    'st-row',
    isEven ? 'st-row--even' : '',
    isPinned ? 'st-row--pinned' : '',
    isBenchmark ? 'st-row--benchmark' : '',
    isFrozenBenchmark ? 'st-benchmark-row' : '',
  ].filter(Boolean).join(' ');

  return (
    <tr
      className={rowClasses}
      onClick={() => onSelectSymbol(symbol)}
      title={companyName || symbol}
      aria-label={isFrozenBenchmark ? `${symbol} benchmark row` : undefined}
    >
      {columns.map((col, idx) => {
        const isLeadingSymbol = col.id === 'ticker';
        const metricIndex = idx - 4; // 4 leading columns before metric columns
        const isBanded = metricIndex >= 0 && metricIndex % 2 === 0;
        const isSortedCol = col.id === sortColumnId;
        const tone = col.getTone(quote);

        if (isLeadingSymbol) {
          return (
            <th scope="row" key={col.id} className="st-cell st-cell--symbol">
              <button
                type="button"
                className="st-sym-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectSymbol(symbol);
                }}
                aria-label={`Inspect ${symbol}${companyName ? `, ${companyName}` : ''}`}
              >
                <span className={`st-sym-btn__ticker st-tone--${tone}`}>
                  {symbol}
                  {isPinned && (
                    <span className="st-pin-star" aria-label="Pinned">★</span>
                  )}
                </span>
                <span className="st-sym-btn__price">
                  <span>{quote ? formatCurrency(quote.price) : '--'}</span>
                  {quote?.extendedHoursLabel && (
                    <span className="st-ext-tag">{quote.extendedHoursLabel}</span>
                  )}
                  {companyName && (
                    <span className="st-sym-btn__name" aria-hidden="true">· {companyName}</span>
                  )}
                </span>
              </button>
            </th>
          );
        }

        const formatted = quote ? col.format(quote, symbol) : '';
        return (
          <td
            key={col.id}
            className={[
              'st-cell',
              'st-cell--num',
              `st-tone--${tone}`,
              isBanded ? 'st-cell--banded' : '',
              isSortedCol ? 'st-cell--sorted' : '',
            ].filter(Boolean).join(' ')}
            data-value={col.getValue(quote, symbol) ?? ''}
          >
            {formatted || <span className="st-empty-cell">--</span>}
          </td>
        );
      })}
    </tr>
  );
});

export default function TickerTable({
  pageLabel,
  columns,
  symbols,
  quotes,
  benchmarkQuote,
  pinnedSet,
  companyNames,
  sort,
  filters,
  isLoading,
  scrollRef,
  emptyStateProps,
  onSort,
  onOpenColumnFilter,
  onSelectSymbol,
  onClearAll,
}) {
  const internalScrollRef = useRef(null);
  const scrollerRef = scrollRef || internalScrollRef;
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return undefined;
    const onScroll = () => {
      setShowScrollTop(el.scrollTop > 320);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [scrollerRef]);

  const statusText = `Showing ${symbols.length} symbols in ${pageLabel}, sorted by ${
    columns.find((c) => c.id === sort?.columnId)?.label || 'Chg %'
  } ${sort?.direction === 'asc' ? 'ascending' : 'descending'}.`;

  const scrollToTop = () => {
    const el = scrollerRef.current;
    if (!el) return;
    if (typeof el.scrollTo === 'function') {
      el.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      el.scrollTop = 0;
    }
  };

  return (
    <div className="st-table-shell">
      <div className="st-sr-only" role="status" aria-live="polite">
        {statusText}
      </div>

      <div
        ref={scrollerRef}
        className="st-table-scroll"
        role="region"
        aria-labelledby="stonks-table-caption"
        tabIndex={0}
      >
        <table className="st-table">
          <caption id="stonks-table-caption" className="st-sr-only">
            {pageLabel} stock metrics table. Click any column header to sort or its filter icon to filter that column.
          </caption>

          <thead>
            <tr className="st-header-row">
              {columns.map((col, idx) => {
                const isSorted = sort?.columnId === col.id;
                const ariaSort = isSorted
                  ? (sort.direction === 'asc' ? 'ascending' : 'descending')
                  : undefined;
                const isFiltered = columnHasAnyFilter(col.id, filters);
                const metricIndex = idx - 4;
                const isBanded = metricIndex >= 0 && metricIndex % 2 === 0;
                const isSym = col.id === 'ticker';

                return (
                  <th
                    key={col.id}
                    scope="col"
                    data-col-id={col.id}
                    aria-sort={ariaSort}
                    className={[
                      'st-th',
                      isSym ? 'st-th--symbol' : 'st-th--num',
                      isBanded ? 'st-cell--banded' : '',
                      isSorted ? 'st-th--sorted' : '',
                      isFiltered ? 'st-th--filtered' : '',
                    ].filter(Boolean).join(' ')}
                  >
                    <div className="st-th__inner">
                      <button
                        type="button"
                        className="st-th__sort-btn"
                        onClick={() => onSort(col.id)}
                        aria-description="Sortable"
                      >
                        <span>{col.label}</span>
                        <span className="st-th__arrow" aria-hidden="true">
                          {isSorted ? (sort.direction === 'asc' ? '▲' : '▼') : '⇅'}
                        </span>
                      </button>
                      <button
                        type="button"
                        className={`st-th__filter-btn${isFiltered ? ' st-th__filter-btn--on' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenColumnFilter(col.id);
                        }}
                        aria-label={`Filter ${col.label}`}
                        title={`Filter ${col.label}`}
                      >
                        <FilterIcon />
                      </button>
                    </div>
                  </th>
                );
              })}
            </tr>

            {benchmarkQuote && (
              <TickerRow
                symbol={BENCHMARK_SYMBOL}
                quote={benchmarkQuote}
                columns={columns}
                sortColumnId={sort?.columnId}
                isPinned
                isBenchmark
                isFrozenBenchmark
                isEven={false}
                companyName={companyNames[BENCHMARK_SYMBOL] || benchmarkQuote.name}
                onSelectSymbol={onSelectSymbol}
              />
            )}
          </thead>

          <tbody>
            {symbols.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="st-empty-state">
                  <EmptyWatchlistState
                    isLoading={isLoading}
                    quotes={quotes}
                    companyNames={companyNames}
                    onSelectSymbol={onSelectSymbol}
                    onClearAll={onClearAll}
                    {...(emptyStateProps || {})}
                  />
                </td>
              </tr>
            ) : (
              symbols.map((symbol, index) => (
                <TickerRow
                  key={symbol}
                  symbol={symbol}
                  quote={quotes[symbol] || null}
                  columns={columns}
                  sortColumnId={sort?.columnId}
                  isPinned={pinnedSet.has(symbol)}
                  isBenchmark={symbol === BENCHMARK_SYMBOL}
                  isEven={index % 2 === 0}
                  companyName={companyNames[symbol] || quotes[symbol]?.name}
                  onSelectSymbol={onSelectSymbol}
                />
              ))
            )}
          </tbody>
        </table>
      </div>

      {showScrollTop && (
        <button
          type="button"
          className="st-scroll-top-btn"
          onClick={scrollToTop}
          aria-label="Scroll back to top"
          title="Back to top"
        >
          ↑ Top
        </button>
      )}
    </div>
  );
}

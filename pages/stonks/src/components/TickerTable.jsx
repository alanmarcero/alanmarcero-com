import { BENCHMARK_SYMBOL } from '../domain/universe';
import { formatCurrency } from '../domain/metrics';
import { isColumnFilterActive } from '../domain/filterSort';

function FilterIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M1.5 2.5h13l-5 5.6v4.6l-3 1.3V8.1l-5-5.6z" />
    </svg>
  );
}

function columnHasAnyFilter(colId, filters) {
  if (!filters) return false;
  if (isColumnFilterActive(filters.columns?.[colId])) return true;
  if (colId === 'ticker' && (filters.pinnedOnly || (filters.types?.length || 0) > 0)) return true;
  if (colId === 'marketCap' && Boolean(filters.capFloor)) return true;
  if (colId === 'forwardPE' && Boolean(filters.peBand)) return true;
  if (filters.maStates?.[colId]) return true;
  if (filters.spyStates?.[colId]) return true;
  return false;
}

function TickerRow({
  symbol,
  quote,
  columns,
  isPinned,
  isBenchmark,
  isEven,
  companyName,
  onSelectSymbol,
  interactive = true,
}) {
  const rowClasses = [
    'st-row',
    isEven ? 'st-row--even' : '',
    isPinned ? 'st-row--pinned' : '',
    isBenchmark ? 'st-row--benchmark' : '',
  ].filter(Boolean).join(' ');

  return (
    <tr
      className={rowClasses}
      onClick={interactive ? () => onSelectSymbol(symbol) : undefined}
      title={companyName || symbol}
    >
      {columns.map((col, idx) => {
        const isLeadingSymbol = col.id === 'ticker';
        const metricIndex = idx - 4; // 4 leading columns before metric columns
        const isBanded = metricIndex >= 0 && metricIndex % 2 === 0;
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
                  {quote ? formatCurrency(quote.price) : '--'}
                  {quote?.extendedHoursLabel && (
                    <span className="st-ext-tag">{quote.extendedHoursLabel}</span>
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
            className={`st-cell st-cell--num st-tone--${tone}${isBanded ? ' st-cell--banded' : ''}`}
            data-value={col.getValue(quote, symbol) ?? ''}
          >
            {formatted || <span className="st-empty-cell">--</span>}
          </td>
        );
      })}
    </tr>
  );
}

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
  onSort,
  onOpenColumnFilter,
  onSelectSymbol,
  onClearAll,
}) {
  const statusText = `Showing ${symbols.length} symbols in ${pageLabel}, sorted by ${
    columns.find((c) => c.id === sort?.columnId)?.label || 'Chg %'
  } ${sort?.direction === 'asc' ? 'ascending' : 'descending'}.`;

  return (
    <div className="st-table-shell">
      <div className="st-sr-only" role="status" aria-live="polite">
        {statusText}
      </div>

      <div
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
            <tr>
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
          </thead>

          {benchmarkQuote && (
            <tbody className="st-benchmark-body" aria-label="SPY benchmark row">
              <TickerRow
                symbol={BENCHMARK_SYMBOL}
                quote={benchmarkQuote}
                columns={columns}
                isPinned
                isBenchmark
                isEven={false}
                companyName={companyNames[BENCHMARK_SYMBOL] || benchmarkQuote.name}
                onSelectSymbol={onSelectSymbol}
              />
            </tbody>
          )}

          <tbody>
            {symbols.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="st-empty-state">
                  {isLoading ? (
                    <p>Loading live quotes and metrics…</p>
                  ) : (
                    <div className="st-empty-box">
                      <p className="st-empty-box__title">No symbols match</p>
                      <p className="st-empty-box__sub">Adjust your sources, filters, or search query.</p>
                      <button type="button" className="st-btn-primary" onClick={onClearAll}>
                        Clear filters &amp; search
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ) : (
              symbols.map((symbol, index) => (
                <TickerRow
                  key={symbol}
                  symbol={symbol}
                  quote={quotes[symbol] || null}
                  columns={columns}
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
    </div>
  );
}

import { BENCHMARK_SYMBOL } from '../domain/universe';
import { COLUMN_BY_ID } from '../domain/columns';
import {
  formatCurrency,
  formatForwardPE,
  formatMarketCap,
  formatSignedPercent,
  priceChangeTone,
} from '../domain/metrics';

export default function TickerCards({
  symbols,
  quotes,
  benchmarkQuote,
  metricColumns,
  pinnedSet,
  companyNames,
  sort,
  isLoading,
  onSelectSymbol,
  onOpenColumnFilter,
  onClearAll,
}) {
  const activeSortCol = COLUMN_BY_ID[sort?.columnId] || COLUMN_BY_ID.percent;
  const previewMetrics = metricColumns.slice(0, 6);

  if (symbols.length === 0) {
    return (
      <div className="st-cards-empty">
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
      </div>
    );
  }

  return (
    <div className="st-cards-wrap">
      {benchmarkQuote && (
        <div
          className="st-benchmark-card"
          role="button"
          tabIndex={0}
          onClick={() => onSelectSymbol(BENCHMARK_SYMBOL)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectSymbol(BENCHMARK_SYMBOL);
            }
          }}
        >
          <div className="st-benchmark-card__top">
            <span className="st-benchmark-card__tag">BENCHMARK</span>
            <strong>{BENCHMARK_SYMBOL}</strong>
            <span className="st-mono">{formatCurrency(benchmarkQuote.price)}</span>
            <span className={`st-mono st-tone--${priceChangeTone(benchmarkQuote.change)}`}>
              {formatSignedPercent(benchmarkQuote.changePercent)}
            </span>
            {activeSortCol.id !== 'ticker' && activeSortCol.id !== 'percent' && (
              <span className={`st-benchmark-card__metric st-mono st-tone--${activeSortCol.getTone(benchmarkQuote)}`}>
                {activeSortCol.label}: {activeSortCol.format(benchmarkQuote) || '--'}
              </span>
            )}
          </div>
        </div>
      )}

      <div className="st-cards-grid">
        {symbols.map((symbol) => {
          const q = quotes[symbol] || null;
          const isPinned = pinnedSet.has(symbol);
          const isBenchmark = symbol === BENCHMARK_SYMBOL;
          const chgTone = q ? priceChangeTone(q.change) : 'neutral';
          const name = companyNames[symbol] || q?.name || '';

          return (
            <article
              key={symbol}
              className={[
                'st-card',
                isPinned ? 'st-card--pinned' : '',
                isBenchmark ? 'st-card--benchmark' : '',
              ].filter(Boolean).join(' ')}
            >
              <button
                type="button"
                className="st-card__main"
                onClick={() => onSelectSymbol(symbol)}
              >
                <div className="st-card__head">
                  <div className="st-card__id">
                    <span className={`st-card__sym st-tone--${chgTone}`}>
                      {symbol}
                      {isPinned && <span className="st-pin-star" aria-label="Pinned">★</span>}
                    </span>
                    {name && <span className="st-card__name">{name}</span>}
                  </div>
                  <div className="st-card__price-col">
                    <span className="st-card__price st-mono">
                      {q ? formatCurrency(q.price) : '--'}
                    </span>
                    <span className={`st-card__chg st-mono st-tone--${chgTone}`}>
                      {q ? formatSignedPercent(q.changePercent) : '--'}
                    </span>
                  </div>
                </div>

                <div className="st-card__meta">
                  <span>Cap {q ? formatMarketCap(q.marketCap) : '--'}</span>
                  <span>P/E {q ? formatForwardPE(q.forwardPE) : '--'}</span>
                  {q?.extendedHoursLabel && (
                    <span className={`st-tone--${priceChangeTone(q.extendedHoursChangePercent)}`}>
                      {q.extendedHoursLabel} {formatSignedPercent(q.extendedHoursChangePercent)}
                    </span>
                  )}
                  {activeSortCol.id !== 'ticker' && activeSortCol.id !== 'percent' && (
                    <span className={`st-card__sort-pill st-tone--${activeSortCol.getTone(q)}`}>
                      {activeSortCol.label} {q ? (activeSortCol.format(q) || '--') : '--'}
                    </span>
                  )}
                </div>

                <div className="st-card__metrics">
                  {previewMetrics.map((col) => (
                    <div key={col.id} className="st-card__metric-cell">
                      <span className="st-card__metric-lbl">{col.label}</span>
                      <span className={`st-card__metric-val st-mono st-tone--${col.getTone(q)}`}>
                        {q ? (col.format(q) || '--') : '--'}
                      </span>
                    </div>
                  ))}
                </div>
              </button>
            </article>
          );
        })}
      </div>

      <div className="st-cards-hint">
        <button
          type="button"
          className="st-btn-ghost"
          onClick={() => onOpenColumnFilter(activeSortCol.id)}
        >
          Filter by {activeSortCol.label}…
        </button>
      </div>
    </div>
  );
}

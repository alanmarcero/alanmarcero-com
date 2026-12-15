import { useEffect, useMemo, useRef, useState } from 'react';
import { BENCHMARK_SYMBOL } from '../domain/universe';
import { COLUMN_BY_ID } from '../domain/columns';
import {
  formatCurrency,
  formatForwardPE,
  formatMarketCap,
  formatSignedPercent,
  priceChangeTone,
} from '../domain/metrics';
import EmptyWatchlistState from './EmptyWatchlistState';

const SMART_PREVIEW_IDS = {
  performance: ['ytd', 'perf1M', 'perf3M', 'perf1Y', 'high', 'perf5Y'],
  movingAverages: ['sma200', 'sma200Days', 'sma20w', 'sma200w', 'ema5d', 'ema5w'],
};

const PAGE_BATCH_SIZE = 60;

export default function TickerCards({
  pageId = 'performance',
  symbols,
  quotes,
  benchmarkQuote,
  metricColumns,
  pinnedSet,
  companyNames,
  sort,
  isLoading,
  emptyStateProps,
  onSelectSymbol,
  onTogglePin,
  onOpenColumnFilter,
  onClearAll,
}) {
  const [visibleCount, setVisibleCount] = useState(PAGE_BATCH_SIZE);
  const sentinelRef = useRef(null);

  // Reset batch count when symbol set changes materially
  useEffect(() => {
    setVisibleCount(PAGE_BATCH_SIZE);
  }, [symbols.length, pageId]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || visibleCount >= symbols.length || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisibleCount((prev) => Math.min(symbols.length, prev + PAGE_BATCH_SIZE));
        }
      },
      { rootMargin: '240px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [visibleCount, symbols.length]);

  const activeSortCol = COLUMN_BY_ID[sort?.columnId] || COLUMN_BY_ID.percent;

  const previewMetrics = useMemo(() => {
    const preferredIds = SMART_PREVIEW_IDS[pageId];
    const baseCols = preferredIds
      ? preferredIds.map((id) => COLUMN_BY_ID[id]).filter(Boolean)
      : metricColumns.slice(0, 6);

    const isMetricSort = metricColumns.some((c) => c.id === activeSortCol.id);
    if (isMetricSort && !baseCols.some((c) => c.id === activeSortCol.id)) {
      return [activeSortCol, ...baseCols.slice(0, 5)];
    }
    return baseCols;
  }, [pageId, metricColumns, activeSortCol]);

  if (symbols.length === 0) {
    return (
      <div className="st-cards-empty">
        <EmptyWatchlistState
          isLoading={isLoading}
          quotes={quotes}
          companyNames={companyNames}
          onSelectSymbol={onSelectSymbol}
          onClearAll={onClearAll}
          {...(emptyStateProps || {})}
        />
      </div>
    );
  }

  const visibleSymbols = symbols.slice(0, visibleCount);
  const remaining = symbols.length - visibleSymbols.length;

  return (
    <div className="st-cards-wrap">
      {benchmarkQuote && (
        <div
          className="st-benchmark-card st-benchmark-card--sticky"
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
            <span className="st-benchmark-card__tag">SPY</span>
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
        {visibleSymbols.map((symbol) => {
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
              <div className="st-card__top">
                <button
                  type="button"
                  className="st-card__main"
                  onClick={() => onSelectSymbol(symbol)}
                >
                  <div className="st-card__head">
                    <div className="st-card__id">
                      <span className={`st-card__sym st-tone--${chgTone}`}>
                        {symbol}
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
                    {activeSortCol.id !== 'ticker' && activeSortCol.id !== 'percent'
                      && !previewMetrics.some((m) => m.id === activeSortCol.id) && (
                      <span className={`st-card__sort-pill st-tone--${activeSortCol.getTone(q)}`}>
                        {activeSortCol.label} {q ? (activeSortCol.format(q) || '--') : '--'}
                      </span>
                    )}
                  </div>

                  <div className="st-card__metrics">
                    {previewMetrics.map((col) => {
                      const isSortedMetric = col.id === activeSortCol.id;
                      return (
                        <div
                          key={col.id}
                          className={`st-card__metric-cell${isSortedMetric ? ' st-card__metric-cell--sorted' : ''}`}
                        >
                          <span className="st-card__metric-lbl">{col.label}</span>
                          <span className={`st-card__metric-val st-mono st-tone--${col.getTone(q)}`}>
                            {q ? (col.format(q) || '--') : '--'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </button>

                {onTogglePin && (
                  <button
                    type="button"
                    className={`st-card__pin-btn${isPinned ? ' st-card__pin-btn--on' : ''}`}
                    onClick={() => onTogglePin(symbol)}
                    aria-label={isPinned ? `Unpin ${symbol}` : `Pin ${symbol}`}
                    aria-pressed={isPinned}
                    title={isPinned ? `Unpin ${symbol}` : `Pin ${symbol}`}
                  >
                    {isPinned ? '★' : '☆'}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {remaining > 0 && (
        <div ref={sentinelRef} className="st-cards-hint">
          <button
            type="button"
            className="st-btn-ghost"
            onClick={() => setVisibleCount(symbols.length)}
          >
            Show all {symbols.length} cards ({remaining} more)
          </button>
        </div>
      )}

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

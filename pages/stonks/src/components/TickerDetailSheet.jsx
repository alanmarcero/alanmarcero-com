import { useEffect, useState } from 'react';
import BottomSheet from './BottomSheet';
import {
  COLUMN_BY_ID,
  MOVING_AVERAGE_CHIP_IDS,
  MOVING_AVERAGE_COLUMNS,
  PERFORMANCE_COLUMNS,
} from '../domain/columns';
import {
  SOURCE_GROUPS,
  listsContainingSymbol,
} from '../domain/universe';
import {
  formatCurrency,
  formatForwardPE,
  formatMarketCap,
  formatSignedPercent,
  priceChangeTone,
} from '../domain/metrics';

function compute52WeekRange(quote) {
  if (!quote || quote.price == null) return null;
  const lowChg = quote.lowestCloseChangePercent;
  const highChg = quote.highestCloseChangePercent;
  if (lowChg == null || highChg == null) return null;
  const lowDenom = 1 + lowChg / 100;
  const highDenom = 1 + highChg / 100;
  if (lowDenom <= 0 || highDenom <= 0) return null;
  const lowPrice = Math.min(quote.price, quote.price / lowDenom);
  const highPrice = Math.max(quote.price, quote.price / highDenom);
  const span = highPrice - lowPrice;
  const pct = span > 0 ? Math.max(0, Math.min(100, ((quote.price - lowPrice) / span) * 100)) : 50;
  return { lowPrice, highPrice, pct };
}

function computeMaScore(quote) {
  if (!quote) return null;
  let total = 0;
  let green = 0;
  for (const id of MOVING_AVERAGE_CHIP_IDS) {
    const col = COLUMN_BY_ID[id];
    const val = col?.getValue(quote);
    if (val === null || val === undefined) continue;
    total += 1;
    if (val >= 0) green += 1;
  }
  return total > 0 ? { green, total } : null;
}

export default function TickerDetailSheet({
  symbol,
  orderedSymbols = [],
  quote,
  benchmarkQuote,
  companyName,
  isPinned,
  membership,
  onTogglePin,
  onShowOnly,
  onToggleList,
  onLookupSymbol,
  onSelectSymbol,
  onFilterMetric,
  onClose,
}) {
  const [copied, setCopied] = useState(false);
  const [listsExpanded, setListsExpanded] = useState(false);
  const [lookupMsg, setLookupMsg] = useState(null);
  const [busySource, setBusySource] = useState(null);

  useEffect(() => {
    setCopied(false);
    setListsExpanded(false);
    setLookupMsg(null);
    setBusySource(null);
  }, [symbol]);

  const currentIndex = symbol ? orderedSymbols.indexOf(symbol) : -1;
  const hasStepper = currentIndex >= 0 && orderedSymbols.length > 1;
  const prevSym = hasStepper
    ? orderedSymbols[(currentIndex - 1 + orderedSymbols.length) % orderedSymbols.length]
    : null;
  const nextSym = hasStepper
    ? orderedSymbols[(currentIndex + 1) % orderedSymbols.length]
    : null;

  useEffect(() => {
    if (!symbol || !hasStepper || !onSelectSymbol) return undefined;
    const onKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowLeft' && prevSym) {
        e.preventDefault();
        onSelectSymbol(prevSym);
      } else if (e.key === 'ArrowRight' && nextSym) {
        e.preventDefault();
        onSelectSymbol(nextSym);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [symbol, hasStepper, prevSym, nextSym, onSelectSymbol]);

  if (!symbol) return null;

  const memberLists = new Set(listsContainingSymbol(symbol, membership));
  const chgTone = quote ? priceChangeTone(quote.change) : 'neutral';
  const yahooUrl = `https://finance.yahoo.com/quote/${encodeURIComponent(symbol)}`;
  const range52w = compute52WeekRange(quote);
  const maScore = computeMaScore(quote);
  const maTone = maScore
    ? (maScore.green >= 4 ? 'green' : maScore.green <= 1 ? 'red' : 'neutral')
    : 'neutral';

  const handleCopy = async () => {
    try {
      await navigator.clipboard?.writeText(symbol);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleListToggle = async (sourceId) => {
    const isCurrentlyIn = memberLists.has(sourceId);
    if (!isCurrentlyIn && !quote) {
      setBusySource(sourceId);
      setLookupMsg(null);
      const res = await onLookupSymbol(symbol);
      setBusySource(null);
      if (!res?.ok) {
        setLookupMsg(res?.error || `${symbol} isn't a valid symbol`);
        return;
      }
      setListsExpanded(true);
    }
    onToggleList(symbol, sourceId);
  };

  return (
    <BottomSheet
      open={Boolean(symbol)}
      onClose={onClose}
      title={symbol}
      subtitle={companyName || quote?.name || (quote ? (quote.isETF ? 'ETF' : 'Equity') : 'Custom ticker lookup')}
      footer={hasStepper ? (
        <div className="st-sheet-footer-row">
          <button
            type="button"
            className="st-btn-ghost"
            onClick={() => onSelectSymbol?.(prevSym)}
            aria-label={`Previous ticker ${prevSym}`}
          >
            ‹ {prevSym}
          </button>
          <span className="st-footer-stat">
            {currentIndex + 1} / {orderedSymbols.length}
          </span>
          <button
            type="button"
            className="st-btn-ghost"
            onClick={() => onSelectSymbol?.(nextSym)}
            aria-label={`Next ticker ${nextSym}`}
          >
            {nextSym} ›
          </button>
        </div>
      ) : null}
    >
      {quote ? (
        <>
          <div className="st-detail-hero">
            <div className="st-detail-hero__price-row">
              <span className="st-detail-hero__price st-mono">{formatCurrency(quote.price)}</span>
              <span className={`st-detail-hero__chg st-mono st-tone--${chgTone}`}>
                {formatSignedPercent(quote.changePercent)}
              </span>
              {quote.extendedHoursLabel && (
                <span className={`st-detail-hero__ext st-mono st-tone--${priceChangeTone(quote.extendedHoursChangePercent)}`}>
                  {quote.extendedHoursLabel} {formatSignedPercent(quote.extendedHoursChangePercent)}
                </span>
              )}
            </div>
            <div className="st-detail-hero__meta">
              <span>Mkt Cap <strong>{formatMarketCap(quote.marketCap)}</strong></span>
              <span>Fwd P/E <strong>{formatForwardPE(quote.forwardPE)}</strong></span>
              <span>{quote.isETF ? 'ETF / Fund' : 'Equity'}</span>
              {maScore && (
                <span className={`st-detail-ma-pill st-tone--${maTone}`}>
                  {maScore.green}/{maScore.total} MAs green
                </span>
              )}
            </div>

            {range52w && (
              <div className="st-range-bar" aria-label={`52-week range position: ${Math.round(range52w.pct)} percent`}>
                <div className="st-range-bar__labels st-mono">
                  <span>52W Low {formatCurrency(range52w.lowPrice)}</span>
                  <span className="st-range-bar__pct">{Math.round(range52w.pct)}%</span>
                  <span>High {formatCurrency(range52w.highPrice)}</span>
                </div>
                <div className="st-range-bar__track">
                  <div className="st-range-bar__fill" style={{ width: `${range52w.pct}%` }} />
                  <div className="st-range-bar__dot" style={{ left: `${range52w.pct}%` }} />
                </div>
              </div>
            )}
          </div>

          <div className="st-detail-actions">
            <button
              type="button"
              className={`st-chip${isPinned ? ' st-chip--on' : ''}`}
              onClick={() => onTogglePin(symbol)}
            >
              {isPinned ? '★ Pinned' : '☆ Pin'}
            </button>
            <button type="button" className="st-chip" onClick={handleCopy}>
              {copied ? 'Copied!' : `Copy ${symbol}`}
            </button>
            <button
              type="button"
              className="st-chip"
              onClick={() => {
                onShowOnly(symbol);
                onClose();
              }}
            >
              Show Only
            </button>
            <a
              href={yahooUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="st-chip st-chip--link"
            >
              Yahoo ↗
            </a>
          </div>

          <div className="st-group-section">
            <div className="st-group-section__head">
              <h3>Performance</h3>
              <span className="st-hint-inline">
                {benchmarkQuote ? 'vs SPY shown · tap metric to filter' : 'Tap any metric to filter'}
              </span>
            </div>
            <div className="st-detail-grid">
              {PERFORMANCE_COLUMNS.map((col) => {
                const val = col.getValue(quote, symbol);
                const refVal = col.supportsVsSpy && benchmarkQuote ? col.getValue(benchmarkQuote) : null;
                const delta = val !== null && refVal !== null ? val - refVal : null;
                return (
                  <button
                    key={col.id}
                    type="button"
                    className="st-detail-metric st-detail-metric--btn"
                    onClick={() => onFilterMetric?.(col.id)}
                    title={`Filter table by ${col.label}`}
                  >
                    <span className="st-detail-metric__lbl">{col.label}</span>
                    <span className={`st-detail-metric__val st-mono st-tone--${col.getTone(quote)}`}>
                      {col.format(quote) || '--'}
                    </span>
                    {delta !== null && (
                      <span className={`st-detail-metric__sub st-mono st-tone--${delta >= 0 ? 'green' : 'red'}`}>
                        {delta >= 0 ? '+' : ''}{delta.toFixed(1)} vs SPY
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="st-group-section">
            <div className="st-group-section__head">
              <h3>Moving Averages</h3>
              <span className="st-hint-inline">Tap any metric to filter</span>
            </div>
            <div className="st-detail-grid">
              {MOVING_AVERAGE_COLUMNS.map((col) => (
                <button
                  key={col.id}
                  type="button"
                  className="st-detail-metric st-detail-metric--btn"
                  onClick={() => onFilterMetric?.(col.id)}
                  title={`Filter table by ${col.label}`}
                >
                  <span className="st-detail-metric__lbl">{col.label}</span>
                  <span className={`st-detail-metric__val st-mono st-tone--${col.getTone(quote)}`}>
                    {col.format(quote) || '--'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </>
      ) : (
        <div className="st-detail-lookup">
          <p>
            <strong>{symbol}</strong> is not loaded yet. Pick a list below to validate via live Yahoo Finance quote and add it to your watchlist.
          </p>
          {lookupMsg && <p className="st-error-text">{lookupMsg}</p>}
        </div>
      )}

      <div className="st-group-section">
        <div className="st-group-section__head">
          <h3>Lists ({memberLists.size})</h3>
          <button
            type="button"
            className="st-btn-ghost"
            onClick={() => setListsExpanded((v) => !v)}
          >
            {listsExpanded || !quote ? 'Hide lists' : 'Edit lists'}
          </button>
        </div>

        {(listsExpanded || !quote) ? (
          <div className="st-lists-editor">
            {SOURCE_GROUPS.map((group) => (
              <div key={group.label} className="st-lists-editor__group">
                <span className="st-field-label">{group.label}</span>
                <div className="st-chip-wrap">
                  {group.sources.map((src) => {
                    const checked = memberLists.has(src.id);
                    const isBusy = busySource === src.id;
                    return (
                      <button
                        key={src.id}
                        type="button"
                        className={`st-chip st-chip--sm${checked ? ' st-chip--on' : ''}`}
                        aria-pressed={checked}
                        disabled={Boolean(busySource)}
                        onClick={() => handleListToggle(src.id)}
                      >
                        {checked ? '✓ ' : '+ '}
                        {isBusy ? 'Checking…' : src.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="st-chip-wrap">
            {memberLists.size === 0 ? (
              <span className="st-hint-inline">Not in any active list</span>
            ) : (
              [...memberLists].map((id) => (
                <span key={id} className="st-chip st-chip--sm st-chip--readonly">
                  {SOURCE_GROUPS.flatMap((g) => g.sources).find((s) => s.id === id)?.name || id}
                </span>
              ))
            )}
          </div>
        )}
      </div>
    </BottomSheet>
  );
}

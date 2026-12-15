import { useEffect, useState } from 'react';
import BottomSheet from './BottomSheet';
import { MOVING_AVERAGE_COLUMNS, PERFORMANCE_COLUMNS } from '../domain/columns';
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

export default function TickerDetailSheet({
  symbol,
  quote,
  benchmarkQuote,
  companyName,
  isPinned,
  membership,
  onTogglePin,
  onShowOnly,
  onToggleList,
  onLookupSymbol,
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

  if (!symbol) return null;

  const memberLists = new Set(listsContainingSymbol(symbol, membership));
  const chgTone = quote ? priceChangeTone(quote.change) : 'neutral';
  const yahooUrl = `https://finance.yahoo.com/quote/${encodeURIComponent(symbol)}`;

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
            </div>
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
              {benchmarkQuote && <span className="st-hint-inline">vs SPY delta shown below</span>}
            </div>
            <div className="st-detail-grid">
              {PERFORMANCE_COLUMNS.map((col) => {
                const val = col.getValue(quote, symbol);
                const refVal = col.supportsVsSpy && benchmarkQuote ? col.getValue(benchmarkQuote) : null;
                const delta = val !== null && refVal !== null ? val - refVal : null;
                return (
                  <div key={col.id} className="st-detail-metric">
                    <span className="st-detail-metric__lbl">{col.label}</span>
                    <span className={`st-detail-metric__val st-mono st-tone--${col.getTone(quote)}`}>
                      {col.format(quote) || '--'}
                    </span>
                    {delta !== null && (
                      <span className={`st-detail-metric__sub st-mono st-tone--${delta >= 0 ? 'green' : 'red'}`}>
                        {delta >= 0 ? '+' : ''}{delta.toFixed(1)} vs SPY
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="st-group-section">
            <div className="st-group-section__head">
              <h3>Moving Averages</h3>
            </div>
            <div className="st-detail-grid">
              {MOVING_AVERAGE_COLUMNS.map((col) => (
                <div key={col.id} className="st-detail-metric">
                  <span className="st-detail-metric__lbl">{col.label}</span>
                  <span className={`st-detail-metric__val st-mono st-tone--${col.getTone(quote)}`}>
                    {col.format(quote) || '--'}
                  </span>
                </div>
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

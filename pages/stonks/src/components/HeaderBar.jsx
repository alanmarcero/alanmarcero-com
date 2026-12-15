import { useEffect, useRef, useState } from 'react';
import {
  DEFAULT_ALWAYS_OPEN_MARKETS,
  DEFAULT_INDEX_SYMBOLS,
} from '../domain/universe';
import {
  MARKET_STATE,
  getDaySchedule,
  nextTransitionText,
  resolveMarketState,
} from '../domain/schedule';
import {
  formatCurrency,
  formatSignedPercent,
  priceChangeTone,
} from '../domain/metrics';

function stateClass(state) {
  if (state === MARKET_STATE.OPEN) return 'open';
  if (state === MARKET_STATE.PRE_MARKET) return 'pre';
  if (state === MARKET_STATE.AFTER_HOURS) return 'after';
  return 'closed';
}

function formatTime(date) {
  if (!date) return null;
  try {
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  } catch {
    return null;
  }
}

function MarqueeTrack({ items, quotes, onSelectSymbol, isDuplicate = false }) {
  return (
    <div className="st-marquee__track">
      {items.map((item) => {
        const q = quotes[item.symbol];
        const tone = q ? priceChangeTone(q.change) : 'neutral';
        return (
          <button
            key={item.symbol}
            type="button"
            tabIndex={isDuplicate ? -1 : 0}
            className={`st-marquee__item st-tone--${tone}`}
            onClick={() => onSelectSymbol?.(item.symbol)}
            aria-label={isDuplicate ? undefined : `Inspect ${item.displayName}`}
            title={`Inspect ${item.displayName} (${item.symbol})`}
          >
            <strong className="st-marquee__sym">{item.displayName}</strong>
            <span className="st-marquee__val">
              {q ? formatCurrency(q.price) : '--'}
            </span>
            <span className="st-marquee__chg">
              {q ? (formatSignedPercent(q.changePercent) ?? '--') : ''}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default function HeaderBar({
  quotes,
  yahooMarketState,
  now,
  isLive,
  isRefreshing,
  lastUpdatedAt,
  metricsGeneratedAt,
  error,
  onRefresh,
  onResetView,
  onSelectSymbol,
  onBuildShareUrl,
}) {
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const headerRef = useRef(null);

  useEffect(() => {
    if (!scheduleOpen) return undefined;
    const onPointerDown = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setScheduleOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setScheduleOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [scheduleOpen]);

  const handleCopyShareUrl = async () => {
    if (!onBuildShareUrl) return;
    try {
      const url = onBuildShareUrl();
      await navigator.clipboard?.writeText(url);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const day = getDaySchedule(now);
  const resolvedState = resolveMarketState(day.state, yahooMarketState);
  const countdown = nextTransitionText(now);
  const isRegularOpen = resolvedState === MARKET_STATE.OPEN;
  const marqueeItems = isRegularOpen ? DEFAULT_INDEX_SYMBOLS : DEFAULT_ALWAYS_OPEN_MARKETS;

  const updatedLabel = formatTime(lastUpdatedAt);
  const metricsLabel = metricsGeneratedAt
    ? metricsGeneratedAt.toLocaleDateString([], { month: 'short', day: 'numeric' })
    : null;

  return (
    <header ref={headerRef} className="st-header">
      <div className="st-topbar">
        <div className="st-topbar__left">
          <a href="/" className="st-brand" aria-label="Alan Marcero home">
            <span className="st-brand__mark" aria-hidden="true">//</span>
            <span className="st-brand__name">STONKS</span>
          </a>

          <button
            type="button"
            className={`st-status-pill st-status-pill--${stateClass(resolvedState)}`}
            onClick={() => setScheduleOpen((v) => !v)}
            aria-expanded={scheduleOpen}
            title="Market schedule, share link & shortcuts"
          >
            <span
              className={`st-status-dot${resolvedState === MARKET_STATE.OPEN ? ' st-status-dot--pulse' : ''}`}
              aria-hidden="true"
            />
            <span className="st-status-pill__state">{resolvedState}</span>
            {countdown && (
              <span className="st-status-pill__countdown">· {countdown}</span>
            )}
          </button>
        </div>

        <div className="st-topbar__right">
          {updatedLabel && (
            <span
              className={`st-freshness${isLive ? ' st-freshness--live' : ''}`}
              title={isLive ? 'Live Yahoo Finance quotes' : 'Snapshot quotes'}
            >
              {isLive ? 'LIVE' : 'SNAP'} {updatedLabel}
            </span>
          )}
          <button
            type="button"
            className={`st-icon-btn${isRefreshing ? ' st-spin' : ''}`}
            onClick={onRefresh}
            disabled={isRefreshing}
            aria-label="Refresh quotes"
            title="Refresh live quotes (R)"
          >
            ↻
          </button>
        </div>
      </div>

      {scheduleOpen && (
        <div className="st-schedule-popover" role="region" aria-label="Market schedule details">
          <div className="st-schedule-popover__row">
            <span className="st-schedule-popover__label">NYSE Session</span>
            <span>
              {day.schedule}
              {day.holidayName ? ` (${day.holidayName})` : ''}
            </span>
          </div>
          {countdown && (
            <div className="st-schedule-popover__row">
              <span className="st-schedule-popover__label">Next boundary</span>
              <span>{countdown}</span>
            </div>
          )}
          <div className="st-schedule-popover__row">
            <span className="st-schedule-popover__label">Quotes</span>
            <span>{updatedLabel ? `${isLive ? 'Live' : 'Snapshot'} · ${updatedLabel}` : 'Loading…'}</span>
          </div>
          {metricsLabel && (
            <div className="st-schedule-popover__row">
              <span className="st-schedule-popover__label">Daily/Weekly metrics</span>
              <span>Updated {metricsLabel}</span>
            </div>
          )}
          <div className="st-schedule-popover__keys">
            <span className="st-schedule-popover__label">Keys</span>
            <span className="st-mono">1-3 tabs · / search · S sources · F filters · O sort · V view · R refresh</span>
          </div>
          <div className="st-schedule-popover__actions">
            {onBuildShareUrl && (
              <button
                type="button"
                className="st-btn-ghost"
                onClick={handleCopyShareUrl}
              >
                {copiedLink ? 'Link Copied!' : 'Copy Share Link'}
              </button>
            )}
            <button
              type="button"
              className="st-btn-ghost"
              onClick={() => {
                onResetView();
                setScheduleOpen(false);
              }}
            >
              Reset View
            </button>
            <button
              type="button"
              className="st-btn-ghost"
              onClick={() => setScheduleOpen(false)}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="st-banner st-banner--warn" role="status">
          <span>{error}</span>
          <button type="button" className="st-banner__btn" onClick={onRefresh}>
            Retry
          </button>
        </div>
      )}

      <div
        className="st-marquee"
        role="region"
        aria-label={isRegularOpen ? 'Market indices' : '24/7 crypto markets'}
      >
        <div className="st-marquee__rail">
          <MarqueeTrack items={marqueeItems} quotes={quotes} onSelectSymbol={onSelectSymbol} />
          <div aria-hidden="true" className="st-marquee__dup">
            <MarqueeTrack items={marqueeItems} quotes={quotes} onSelectSymbol={onSelectSymbol} isDuplicate />
          </div>
        </div>
      </div>
    </header>
  );
}
